import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';
import { isMaterialLowStock } from '../utils/formatters';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user, isAdmin } = useAuth();

  const [rawMaterials, setRawMaterials] = useState([]);
  const [formulas, setFormulas] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [clients, setClients] = useState([]);
  const [macerationBatches, setMacerationBatches] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);
  const [cashSessions, setCashSessions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [syncErrors, setSyncErrors] = useState({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  const retrySync = useCallback(() => {
    setSyncErrors({});
    setSyncVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  // Shared UI / POS state across routes
  const [ticket, setTicket] = useState([]);
  const [selectedPosFormulaId, setSelectedPosFormulaId] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [receiptModal, setReceiptModal] = useState({
    open: false,
    items: [],
    subtotal: 0,
    discount: 0,
    total: 0,
    paymentMethod: 'Efectivo',
    clientName: '',
    clientPhone: '',
    timestamp: null,
    seller: null,
    id: null,
    fallbackCode: 'SC-0000',
  });

  useEffect(() => {
    if (!user) return undefined;

    const unsubRM = onSnapshot(
      collection(db, 'rawMaterials'),
      (snap) => {
        setRawMaterials(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
        setLoadingData(false);
      },
      (err) => {
        console.error('Error syncing rawMaterials:', err);
        setLoadingData(false);
      }
    );

    const unsubForm = onSnapshot(
      collection(db, 'formulas'),
      (snap) => {
        setFormulas(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => console.error('Error syncing formulas:', err)
    );

    // Full sales stream (no limit(100) bottleneck on dashboard analytics)
    const qHistory = query(collection(db, 'sales'), orderBy('timestamp', 'desc'));
    const unsubSales = onSnapshot(
      qHistory,
      (snap) => {
        setSalesHistory(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => console.error('Error syncing sales:', err)
    );

    const clearErr = (key) =>
      setSyncErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

    const recordErr = (key, err) => {
      console.warn(`Sync ${key}:`, err.message);
      setSyncErrors((prev) => ({ ...prev, [key]: err.message || 'Sin permisos' }));
    };

    const unsubClients = onSnapshot(
      collection(db, 'clients'),
      (snap) => {
        clearErr('clients');
        const list = snap.docs.map((d) => ({ fbId: d.id, ...d.data() }));
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setClients(list);
      },
      (err) => recordErr('clients', err)
    );

    const unsubMaceration = onSnapshot(
      query(collection(db, 'macerationBatches'), orderBy('createdAt', 'desc')),
      (snap) => {
        clearErr('macerationBatches');
        setMacerationBatches(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => recordErr('macerationBatches', err)
    );

    const unsubMovements = onSnapshot(
      query(collection(db, 'stockMovements'), orderBy('timestamp', 'desc'), limit(200)),
      (snap) => {
        clearErr('stockMovements');
        setStockMovements(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => recordErr('stockMovements', err)
    );

    const unsubCash = onSnapshot(
      query(collection(db, 'cashSessions'), orderBy('openedAt', 'desc'), limit(50)),
      (snap) => {
        clearErr('cashSessions');
        setCashSessions(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => recordErr('cashSessions', err)
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), orderBy('timestamp', 'desc'), limit(200)),
      (snap) => {
        clearErr('expenses');
        setExpenses(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
      },
      (err) => recordErr('expenses', err)
    );

    let unsubUsers = () => {};
    if (isAdmin) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setUsersList(snap.docs.map((d) => ({ fbId: d.id, ...d.data() })));
        },
        (err) => console.warn('Sync users:', err.message)
      );
    }

    return () => {
      unsubRM();
      unsubForm();
      unsubSales();
      unsubClients();
      unsubMaceration();
      unsubMovements();
      unsubCash();
      unsubExpenses();
      unsubUsers();
    };
  }, [user, isAdmin, syncVersion]);

  const activeRawMaterials = useMemo(() => (user ? rawMaterials : []), [user, rawMaterials]);
  const activeFormulas = useMemo(() => (user ? formulas : []), [user, formulas]);
  const activeSalesHistory = useMemo(() => (user ? salesHistory : []), [user, salesHistory]);
  const activeClients = useMemo(() => (user ? clients : []), [user, clients]);
  const activeMaceration = useMemo(
    () => (user ? macerationBatches : []),
    [user, macerationBatches]
  );
  const activeMovements = useMemo(() => (user ? stockMovements : []), [user, stockMovements]);
  const activeCashSessions = useMemo(() => (user ? cashSessions : []), [user, cashSessions]);
  const activeExpenses = useMemo(() => (user ? expenses : []), [user, expenses]);
  const activeUsers = useMemo(() => (user && isAdmin ? usersList : []), [user, isAdmin, usersList]);

  const activeCashSession = useMemo(
    () => activeCashSessions.find((s) => s.status === 'open') || null,
    [activeCashSessions]
  );

  const lowStockItems = useMemo(
    () => activeRawMaterials.filter(isMaterialLowStock),
    [activeRawMaterials]
  );

  // Helper to log inventory movements gracefully
  const safeAddMovement = useCallback(
    async (movement) => {
      try {
        await addDoc(collection(db, 'stockMovements'), {
          ...movement,
          userEmail: user?.email || 'Sistema',
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('Could not write stockMovement:', err.message);
      }
    },
    [user]
  );

  // Raw Materials CRUD
  const saveMaterial = useCallback(
    async (data, idVal = null) => {
      if (idVal) {
        await setDoc(doc(db, 'rawMaterials', idVal), data, { merge: true });
        return 'updated';
      }
      const ref = await addDoc(collection(db, 'rawMaterials'), data);
      await safeAddMovement({
        materialId: ref.id,
        materialName: data.name,
        unit: data.unit,
        delta: Number(data.stock || 0),
        type: 'entrada',
        reason: data.lotCode ? `Lote inicial ${data.lotCode}` : 'Ingreso inicial de lote',
      });
      return 'created';
    },
    [safeAddMovement]
  );

  const deleteMaterial = useCallback(async (fbId) => {
    await deleteDoc(doc(db, 'rawMaterials', fbId));
  }, []);

  const restockMaterial = useCallback(
    async (fbId, amountVal, costVal, lotCode = '') => {
      const item = activeRawMaterials.find((x) => x.fbId === fbId);
      if (!item || amountVal <= 0) return;

      const currentStock = parseFloat(item.stock || 0);
      const currentCost = parseFloat(item.cost || 0);
      const newTotalStock = currentStock + amountVal;
      const newAverageCost =
        newTotalStock > 0
          ? (currentStock * currentCost + costVal) / newTotalStock
          : currentCost;

      const updates = {
        stock: increment(amountVal),
        cost: newAverageCost,
      };
      if (lotCode) updates.lotCode = lotCode;

      await updateDoc(doc(db, 'rawMaterials', fbId), updates);
      await safeAddMovement({
        materialId: fbId,
        materialName: item.name,
        unit: item.unit,
        delta: amountVal,
        costTotal: costVal,
        type: 'entrada',
        reason: lotCode ? `Reabastecimiento Lote ${lotCode}` : 'Reabastecimiento rápido',
      });
    },
    [activeRawMaterials, safeAddMovement]
  );

  const adjustMaterialStock = useCallback(
    async (fbId, deltaQty, movementType, reason) => {
      const item = activeRawMaterials.find((x) => x.fbId === fbId);
      if (!item || !deltaQty) return;
      const currentStock = Number(item.stock || 0);
      const safeDelta =
        deltaQty < 0 && currentStock + deltaQty < 0 ? -currentStock : deltaQty;

      await updateDoc(doc(db, 'rawMaterials', fbId), {
        stock: increment(safeDelta),
      });
      await safeAddMovement({
        materialId: fbId,
        materialName: item.name,
        unit: item.unit,
        delta: safeDelta,
        type: movementType,
        reason: reason || movementType,
      });
    },
    [activeRawMaterials, safeAddMovement]
  );

  // Formulas CRUD
  const saveFormula = useCallback(async (data, idVal = null) => {
    if (idVal) {
      await setDoc(doc(db, 'formulas', idVal), data, { merge: true });
      return 'updated';
    }
    await addDoc(collection(db, 'formulas'), data);
    return 'created';
  }, []);

  const deleteFormula = useCallback(async (fbId) => {
    await deleteDoc(doc(db, 'formulas', fbId));
  }, []);

  // Clients CRM CRUD
  const saveClient = useCallback(
    async (data, idVal = null) => {
      if (idVal) {
        await setDoc(doc(db, 'clients', idVal), data, { merge: true });
        setClients((prev) =>
          prev
            .map((c) => (c.fbId === idVal ? { ...c, ...data } : c))
            .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
        );
        return idVal;
      }

      const newClientPayload = {
        ...data,
        totalSpent: 0,
        ordersCount: 0,
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, 'clients'), newClientPayload);
      setClients((prev) => {
        const withoutDup = prev.filter((c) => c.fbId !== ref.id);
        return [...withoutDup, { fbId: ref.id, ...newClientPayload }].sort((a, b) =>
          (a.name || '').localeCompare(b.name || '')
        );
      });
      if (syncErrors.clients) {
        retrySync();
      }
      return ref.id;
    },
    [syncErrors.clients, retrySync]
  );

  const deleteClient = useCallback(async (fbId) => {
    await deleteDoc(doc(db, 'clients', fbId));
    setClients((prev) => prev.filter((c) => c.fbId !== fbId));
  }, []);

  // Maceration Batches
  const createMacerationBatch = useCallback(
    async ({
      formula,
      totalMl,
      concentration,
      additivePct,
      deductions,
      costTotal,
      macerationDays,
      batchCode,
      notes,
    }) => {
      const batch = writeBatch(db);
      for (const ded of deductions) {
        if (!ded.fbId || !ded.qty) continue;
        batch.update(doc(db, 'rawMaterials', ded.fbId), {
          stock: increment(-Number(ded.qty)),
        });
      }

      const start = new Date();
      const ready = new Date(start.getTime() + macerationDays * 24 * 60 * 60 * 1000);
      const batchRef = doc(collection(db, 'macerationBatches'));
      const batchDoc = {
        batchCode,
        formulaId: formula.fbId,
        formulaName: formula.name,
        gender: formula.gender || 'Unisex',
        concentration,
        additivePct,
        totalMl,
        remainingMl: totalMl,
        costTotal,
        costPerMl: totalMl > 0 ? costTotal / totalMl : 0,
        macerationDays,
        startDate: start.toISOString(),
        readyDate: ready.toISOString(),
        createdAt: start.toISOString(),
        createdBy: user?.email || 'Sistema',
        notes: notes || '',
        status: 'active',
      };
      batch.set(batchRef, batchDoc);

      await batch.commit();
      setMacerationBatches((prev) => [
        { fbId: batchRef.id, ...batchDoc },
        ...prev.filter((b) => b.fbId !== batchRef.id),
      ]);
      if (syncErrors.macerationBatches) retrySync();

      for (const ded of deductions) {
        if (!ded.fbId || !ded.qty) continue;
        const mat = activeRawMaterials.find((r) => r.fbId === ded.fbId);
        await safeAddMovement({
          materialId: ded.fbId,
          materialName: mat?.name || 'Insumo',
          unit: mat?.unit || 'ml',
          delta: -Number(ded.qty),
          type: 'maceracion',
          reason: `Preparación Lote ${batchCode} (${formula.name})`,
        });
      }
      return batchRef.id;
    },
    [activeRawMaterials, safeAddMovement, user, syncErrors.macerationBatches, retrySync]
  );

  const deleteMacerationBatch = useCallback(async (fbId) => {
    await deleteDoc(doc(db, 'macerationBatches', fbId));
    setMacerationBatches((prev) => prev.filter((b) => b.fbId !== fbId));
  }, []);

  // Cash Sessions & Expenses
  const openCashSession = useCallback(
    async (openingBase, notes = '') => {
      const payload = {
        status: 'open',
        openingBase: Number(openingBase) || 0,
        openedAt: new Date().toISOString(),
        openedBy: user?.email || 'Usuario',
        notes: notes || '',
      };
      const ref = await addDoc(collection(db, 'cashSessions'), payload);
      setCashSessions((prev) => [
        { fbId: ref.id, ...payload },
        ...prev.filter((s) => s.fbId !== ref.id),
      ]);
      if (syncErrors.cashSessions) retrySync();
      return ref.id;
    },
    [user, syncErrors.cashSessions, retrySync]
  );

  const closeCashSession = useCallback(
    async (sessionId, summaryPayload) => {
      const closedPatch = {
        status: 'closed',
        closedAt: new Date().toISOString(),
        closedBy: user?.email || 'Usuario',
        ...summaryPayload,
      };
      await updateDoc(doc(db, 'cashSessions', sessionId), closedPatch);
      setCashSessions((prev) =>
        prev.map((s) => (s.fbId === sessionId ? { ...s, ...closedPatch } : s))
      );
    },
    [user]
  );

  const addExpense = useCallback(
    async ({ concept, category, amount, paymentMethod }) => {
      const payload = {
        concept,
        category,
        amount: Number(amount) || 0,
        paymentMethod: paymentMethod || 'Efectivo',
        cashSessionId: activeCashSession?.fbId || null,
        timestamp: new Date().toISOString(),
        userEmail: user?.email || 'Usuario',
      };
      const ref = await addDoc(collection(db, 'expenses'), payload);
      setExpenses((prev) => [
        { fbId: ref.id, ...payload },
        ...prev.filter((ex) => ex.fbId !== ref.id),
      ]);
      if (syncErrors.expenses) retrySync();
    },
    [activeCashSession, user, syncErrors.expenses, retrySync]
  );

  const deleteExpense = useCallback(async (fbId) => {
    await deleteDoc(doc(db, 'expenses', fbId));
    setExpenses((prev) => prev.filter((ex) => ex.fbId !== fbId));
  }, []);

  // Admin User Role Management
  const updateUserRole = useCallback(async (userId, nextRole) => {
    await updateDoc(doc(db, 'users', userId), { role: nextRole });
  }, []);

  // Sales & POS Processing (Atomic Batch)
  const processSale = useCallback(
    async ({
      ticketItems,
      sellerEmail,
      paymentMethod = 'Efectivo',
      payments = null,
      discount = 0,
      client = null,
    }) => {
      if (!ticketItems.length) return null;

      let subtotal = 0;
      const totalDeductionsByMaterial = {};
      const totalDeductionsByBatch = {};

      for (const item of ticketItems) {
        subtotal += Number(item.price || 0);
        for (const ded of item.deductions || []) {
          if (!ded.fbId) continue;
          totalDeductionsByMaterial[ded.fbId] =
            (totalDeductionsByMaterial[ded.fbId] || 0) + Number(ded.qty || 0);
        }
        if (item.macerationBatchId && item.macerationMlUsed > 0) {
          totalDeductionsByBatch[item.macerationBatchId] =
            (totalDeductionsByBatch[item.macerationBatchId] || 0) +
            Number(item.macerationMlUsed || 0);
        }
      }

      const safeDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
      const totalSum = Math.max(0, subtotal - safeDiscount);

      const batch = writeBatch(db);

      for (const [fbId, totalQty] of Object.entries(totalDeductionsByMaterial)) {
        if (!totalQty) continue;
        batch.update(doc(db, 'rawMaterials', fbId), {
          stock: increment(-totalQty),
        });
      }

      for (const [batchId, mlUsed] of Object.entries(totalDeductionsByBatch)) {
        if (!mlUsed) continue;
        const currentBatch = activeMaceration.find((b) => b.fbId === batchId);
        const nextRemaining = Math.max(0, Number(currentBatch?.remainingMl || 0) - mlUsed);
        batch.update(doc(db, 'macerationBatches', batchId), {
          remainingMl: increment(-mlUsed),
          status: nextRemaining <= 0 ? 'finished' : 'active',
        });
      }

      const timestamp = new Date().toISOString();
      const seller = sellerEmail || 'Unknown';
      const ticketCopy = ticketItems.map((it) => ({ ...it }));
      const saleRef = doc(collection(db, 'sales'));

      batch.set(saleRef, {
        ticketInfo: ticketCopy,
        subtotal,
        discount: safeDiscount,
        total: totalSum,
        paymentMethod,
        payments: payments || { [paymentMethod]: totalSum },
        clientId: client?.fbId || null,
        clientName: client?.name || 'Cliente Mostrador',
        clientPhone: client?.phone || '',
        cashSessionId: activeCashSession?.fbId || null,
        timestamp,
        seller,
      });

      if (client?.fbId) {
        batch.update(doc(db, 'clients', client.fbId), {
          totalSpent: increment(totalSum),
          ordersCount: increment(1),
          lastPurchaseAt: timestamp,
        });
      }

      await batch.commit();

      // Log stock movements asynchronously (non-blocking)
      for (const [fbId, totalQty] of Object.entries(totalDeductionsByMaterial)) {
        if (!totalQty) continue;
        const mat = activeRawMaterials.find((r) => r.fbId === fbId);
        safeAddMovement({
          materialId: fbId,
          materialName: mat?.name || 'Insumo',
          unit: mat?.unit || 'ml',
          delta: -totalQty,
          type: 'venta',
          reason: `Venta #SC-${saleRef.id.substring(0, 6).toUpperCase()}`,
        });
      }

      setTicket([]);
      setReceiptModal({
        open: true,
        items: ticketCopy,
        subtotal,
        discount: safeDiscount,
        total: totalSum,
        paymentMethod,
        clientName: client?.name || 'Cliente Mostrador',
        clientPhone: client?.phone || '',
        timestamp,
        seller,
        id: saleRef.id,
        fallbackCode: `SC-${saleRef.id.substring(0, 6).toUpperCase()}`,
      });

      return saleRef.id;
    },
    [activeMaceration, activeCashSession, activeRawMaterials, safeAddMovement]
  );

  const deleteSale = useCallback(
    async (sale, restoreStock = false) => {
      const fbId = typeof sale === 'string' ? sale : sale.fbId;
      const saleObj =
        typeof sale === 'object' ? sale : activeSalesHistory.find((s) => s.fbId === fbId);

      const batch = writeBatch(db);
      batch.delete(doc(db, 'sales', fbId));

      const restoredMap = {};
      if (restoreStock && saleObj?.ticketInfo) {
        for (const item of saleObj.ticketInfo) {
          for (const ded of item.deductions || []) {
            if (!ded.fbId || !ded.qty) continue;
            restoredMap[ded.fbId] = (restoredMap[ded.fbId] || 0) + Number(ded.qty || 0);
          }
          if (item.macerationBatchId && item.macerationMlUsed > 0) {
            batch.update(doc(db, 'macerationBatches', item.macerationBatchId), {
              remainingMl: increment(Number(item.macerationMlUsed)),
              status: 'active',
            });
          }
        }
        for (const [matId, qty] of Object.entries(restoredMap)) {
          batch.update(doc(db, 'rawMaterials', matId), {
            stock: increment(qty),
          });
        }
      }

      if (saleObj?.clientId) {
        batch.update(doc(db, 'clients', saleObj.clientId), {
          totalSpent: increment(-Number(saleObj.total || 0)),
          ordersCount: increment(-1),
        });
      }

      await batch.commit();

      if (restoreStock) {
        for (const [matId, qty] of Object.entries(restoredMap)) {
          const mat = activeRawMaterials.find((r) => r.fbId === matId);
          safeAddMovement({
            materialId: matId,
            materialName: mat?.name || 'Insumo',
            unit: mat?.unit || 'ml',
            delta: qty,
            type: 'anulacion',
            reason: `Reintegro por anulación #SC-${fbId.substring(0, 6).toUpperCase()}`,
          });
        }
      }
    },
    [activeSalesHistory, activeRawMaterials, safeAddMovement]
  );

  const openReceipt = useCallback((saleOrPayload) => {
    if (saleOrPayload?.ticketInfo !== undefined) {
      setReceiptModal({
        open: true,
        items: saleOrPayload.ticketInfo || [],
        subtotal: saleOrPayload.subtotal ?? saleOrPayload.total ?? 0,
        discount: saleOrPayload.discount || 0,
        total: saleOrPayload.total || 0,
        paymentMethod: saleOrPayload.paymentMethod || 'Efectivo',
        clientName: saleOrPayload.clientName || 'Cliente Mostrador',
        clientPhone: saleOrPayload.clientPhone || '',
        timestamp: saleOrPayload.timestamp,
        seller: saleOrPayload.seller,
        id: saleOrPayload.fbId,
        fallbackCode: saleOrPayload.fbId
          ? `SC-${saleOrPayload.fbId.substring(0, 6).toUpperCase()}`
          : 'SC-0000',
      });
      return;
    }

    setReceiptModal({
      open: true,
      items: saleOrPayload?.items || [],
      subtotal: saleOrPayload?.subtotal ?? saleOrPayload?.total ?? 0,
      discount: saleOrPayload?.discount || 0,
      total: saleOrPayload?.total || 0,
      paymentMethod: saleOrPayload?.paymentMethod || 'Efectivo',
      clientName: saleOrPayload?.clientName || 'Cliente Mostrador',
      clientPhone: saleOrPayload?.clientPhone || '',
      timestamp: saleOrPayload?.timestamp || null,
      seller: saleOrPayload?.seller || null,
      id: saleOrPayload?.id || null,
      fallbackCode: saleOrPayload?.id
        ? `SC-${saleOrPayload.id.substring(0, 6).toUpperCase()}`
        : `SC-${Math.floor(1000 + Math.random() * 9000)}`,
    });
  }, []);

  const closeReceipt = useCallback(() => {
    setReceiptModal((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <DataContext.Provider
      value={{
        rawMaterials: activeRawMaterials,
        formulas: activeFormulas,
        salesHistory: activeSalesHistory,
        clients: activeClients,
        macerationBatches: activeMaceration,
        stockMovements: activeMovements,
        cashSessions: activeCashSessions,
        activeCashSession,
        expenses: activeExpenses,
        usersList: activeUsers,
        lowStockItems,
        nowMs,
        loadingData,
        syncErrors,
        retrySync,
        ticket,
        setTicket,
        selectedPosFormulaId,
        setSelectedPosFormulaId,
        globalSearch,
        setGlobalSearch,
        receiptModal,
        openReceipt,
        closeReceipt,
        saveMaterial,
        deleteMaterial,
        restockMaterial,
        adjustMaterialStock,
        saveFormula,
        deleteFormula,
        saveClient,
        deleteClient,
        createMacerationBatch,
        deleteMacerationBatch,
        openCashSession,
        closeCashSession,
        addExpense,
        deleteExpense,
        updateUserRole,
        processSale,
        deleteSale,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within a DataProvider');
  return ctx;
}
