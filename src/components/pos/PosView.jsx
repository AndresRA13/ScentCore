import React, { useState, useMemo, useRef } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { formatCOP, getFormulaEssences } from '../../utils/formatters';
import ClientModal from '../modals/ClientModal';

const CONCENTRATION_OPTIONS = [
  { value: '70', label: '70% (Premium ScentCore - Extra Concentrado)' },
  { value: '40', label: '40% (Extrait de Parfum - Muy Intenso)' },
  { value: '30', label: '30% (Eau de Parfum - Estándar Comercial)' },
  { value: '20', label: '20% (Eau de Toilette - Fresco/Ligero)' },
];

const ADDITIVE_OPTIONS = [
  { value: '2', label: 'Fijador + Feromonas + Musk Tahara' },
  { value: '1', label: 'Solo Fijador (Estándar)' },
  { value: '0', label: 'Sin Aditivos (Puro)' },
];

const PAYMENT_METHODS = [
  { id: 'Efectivo', icon: 'fa-money-bill-wave' },
  { id: 'Nequi / Daviplata', icon: 'fa-mobile-screen-button' },
  { id: 'Transferencia', icon: 'fa-building-columns' },
  { id: 'Tarjeta', icon: 'fa-credit-card' },
];

export default function PosView() {
  const {
    rawMaterials,
    formulas,
    clients,
    macerationBatches,
    activeCashSession,
    ticket,
    setTicket,
    selectedPosFormulaId,
    setSelectedPosFormulaId,
    processSale,
    globalSearch,
    setGlobalSearch,
  } = useData();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { settings } = useSettings();
  const { showAlert } = useConfirm();
  const { showToast } = useToast();

  const concentrationOptions = useMemo(
    () => [
      {
        value: '70',
        label: settings.premiumConcLabel || CONCENTRATION_OPTIONS[0].label,
      },
      ...CONCENTRATION_OPTIONS.slice(1),
    ],
    [settings.premiumConcLabel]
  );

  // Formula & Formulation State
  const [posSearch, setPosSearch] = useState('');
  const [bottleMode, setBottleMode] = useState('bodega'); // 'bodega' | 'refill'
  const [refillSizeMl, setRefillSizeMl] = useState('50');
  const [sourceMode, setSourceMode] = useState('bodega'); // 'bodega' | 'maceration'
  const [macerationBatchId, setMacerationBatchId] = useState('');

  const [frascoId, setFrascoId] = useState('');
  const [tapaId, setTapaId] = useState('');
  const [empaqueId, setEmpaqueId] = useState('');
  const [alcoholId, setAlcoholId] = useState('');
  const [fijadorId, setFijadorId] = useState('');
  const [conc, setConc] = useState('70');
  const [fij, setFij] = useState('2');
  const [itemQty, setItemQty] = useState('1');
  const [customPrice, setCustomPrice] = useState(null);

  // Checkout State
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [discountType, setDiscountType] = useState('cop'); // 'cop' | 'pct'
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [processing, setProcessing] = useState(false);

  const builderRef = useRef(null);
  const effectiveSearch = posSearch || globalSearch;

  const currentPosFormula = useMemo(
    () => formulas.find((f) => f.fbId === selectedPosFormulaId) || null,
    [formulas, selectedPosFormulaId]
  );

  const filteredFormulas = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    return formulas.filter(
      (f) =>
        (f.name || 'Formula').toLowerCase().includes(q) ||
        (f.sku || '').toLowerCase().includes(q) ||
        (f.inspiration || '').toLowerCase().includes(q)
    );
  }, [formulas, effectiveSearch]);

  // Stock reserved by items already in the active ticket
  const { reservedStockByMaterial, reservedMlByBatch } = useMemo(() => {
    const matMap = {};
    const batchMap = {};
    ticket.forEach((item) => {
      (item.deductions || []).forEach((ded) => {
        if (!ded.fbId) return;
        matMap[ded.fbId] = (matMap[ded.fbId] || 0) + Number(ded.qty || 0);
      });
      if (item.macerationBatchId && item.macerationMlUsed) {
        batchMap[item.macerationBatchId] =
          (batchMap[item.macerationBatchId] || 0) + Number(item.macerationMlUsed || 0);
      }
    });
    return { reservedStockByMaterial: matMap, reservedMlByBatch: batchMap };
  }, [ticket]);

  const availableFrascos = useMemo(
    () =>
      rawMaterials.filter(
        (r) =>
          r.type === 'frasco' &&
          Number(r.stock || 0) - (reservedStockByMaterial[r.fbId] || 0) > 0
      ),
    [rawMaterials, reservedStockByMaterial]
  );

  const selectedFrasco = useMemo(
    () => rawMaterials.find((r) => r.fbId === frascoId) || null,
    [rawMaterials, frascoId]
  );

  const availableTapas = useMemo(() => {
    if (bottleMode === 'refill' || !selectedFrasco) return [];
    const capSelected = selectedFrasco.capacity || 50;
    return rawMaterials.filter((r) => {
      const remaining = Number(r.stock || 0) - (reservedStockByMaterial[r.fbId] || 0);
      if (remaining <= 0) return false;
      if (r.type === 'tapa') {
        return !r.capacity || Number(r.capacity) === Number(capSelected);
      }
      return false;
    });
  }, [rawMaterials, selectedFrasco, bottleMode, reservedStockByMaterial]);

  const availableEmpaques = useMemo(
    () =>
      rawMaterials.filter(
        (r) =>
          r.type === 'empaque' &&
          Number(r.stock || 0) - (reservedStockByMaterial[r.fbId] || 0) > 0
      ),
    [rawMaterials, reservedStockByMaterial]
  );

  const availableAlcohols = useMemo(
    () => rawMaterials.filter((r) => r.type === 'alcohol'),
    [rawMaterials]
  );

  const availableFijadores = useMemo(
    () => rawMaterials.filter((r) => r.type === 'fijador'),
    [rawMaterials]
  );

  const matchingBatches = useMemo(() => {
    if (!currentPosFormula) return [];
    return macerationBatches.filter((b) => {
      const rem = Number(b.remainingMl || 0) - (reservedMlByBatch[b.fbId] || 0);
      return b.formulaId === currentPosFormula.fbId && b.status !== 'finished' && rem > 0;
    });
  }, [macerationBatches, currentPosFormula, reservedMlByBatch]);

  const activeAlcohol =
    availableAlcohols.find((a) => a.fbId === alcoholId) || availableAlcohols[0] || null;
  const activeFijador =
    availableFijadores.find((f) => f.fbId === fijadorId) || availableFijadores[0] || null;
  const activeEmpaque = empaqueId
    ? rawMaterials.find((r) => r.fbId === empaqueId) || null
    : null;
  const activeBatch =
    sourceMode === 'maceration'
      ? matchingBatches.find((b) => b.fbId === macerationBatchId) || matchingBatches[0] || null
      : null;

  const qtyCount = Math.max(1, parseInt(itemQty, 10) || 1);

  // Calculate recipe breakdown
  const recipe = useMemo(() => {
    if (!currentPosFormula) return null;
    if (bottleMode === 'bodega' && !selectedFrasco) return null;

    const totalSizeMl =
      bottleMode === 'refill'
        ? Math.max(5, parseInt(refillSizeMl, 10) || 50)
        : parseInt(selectedFrasco?.capacity || 50, 10) || 50;

    const tapaObj =
      bottleMode === 'bodega' && tapaId
        ? rawMaterials.find((r) => r.fbId === tapaId) || null
        : null;

    const rows = [];
    const deductions = [];
    let unitCostSum = 0;
    let isPossible = true;

    const pushMaterialRow = (label, perUnitQty, matchedObj, icon) => {
      const reqTotal = perUnitQty * qtyCount;
      if (reqTotal === 0) return;
      if (!matchedObj) {
        isPossible = false;
        rows.push({ key: label, label, icon, missingObj: true, hasStock: false });
        return;
      }
      const available =
        Number(matchedObj.stock || 0) - (reservedStockByMaterial[matchedObj.fbId] || 0);
      const hasStock = available >= reqTotal;
      if (!hasStock) isPossible = false;

      const lineCost = Number(matchedObj.cost || 0) * perUnitQty;
      unitCostSum += lineCost;

      rows.push({
        key: `${label}-${matchedObj.fbId}`,
        label,
        name: matchedObj.name || label,
        unit: matchedObj.unit || '',
        requiredVol: reqTotal,
        unitCost: lineCost * qtyCount,
        hasStock,
        missingObj: false,
        icon,
      });
      deductions.push({ fbId: matchedObj.fbId, qty: reqTotal });
    };

    if (bottleMode === 'bodega') {
      pushMaterialRow('Envase', 1, selectedFrasco, 'fa-solid fa-flask');
      if (tapaObj) pushMaterialRow('Tapa/Válvula', 1, tapaObj, 'fa-solid fa-gears');
    }
    if (activeEmpaque) {
      pushMaterialRow('Empaque', 1, activeEmpaque, 'fa-solid fa-box-open');
    }

    let macerationMlUsed = 0;

    if (sourceMode === 'maceration' && activeBatch) {
      const reqTotalMl = totalSizeMl * qtyCount;
      const availableMl =
        Number(activeBatch.remainingMl || 0) - (reservedMlByBatch[activeBatch.fbId] || 0);
      const hasBatchStock = availableMl >= reqTotalMl;
      if (!hasBatchStock) isPossible = false;

      const batchLineCost = Number(activeBatch.costPerMl || 0) * totalSizeMl;
      unitCostSum += batchLineCost;
      macerationMlUsed = reqTotalMl;

      rows.push({
        key: `batch-${activeBatch.fbId}`,
        label: 'Lote Macerado',
        name: `Lote ${activeBatch.batchCode} (${activeBatch.concentration})`,
        unit: 'ml',
        requiredVol: reqTotalMl,
        unitCost: batchLineCost * qtyCount,
        hasStock: hasBatchStock,
        missingObj: false,
        icon: 'fa-solid fa-hourglass-half',
      });
    } else {
      const pctEsencia = parseFloat(conc) / 100;
      const pctFijador = parseFloat(fij) / 100;
      const pctAlcohol = Math.max(0, 1.0 - (pctEsencia + pctFijador));

      const volEsenciaTotal = totalSizeMl * pctEsencia;
      const volFijador = totalSizeMl * pctFijador;
      const volAlcohol = totalSizeMl * pctAlcohol;

      const formulaEssences = getFormulaEssences(currentPosFormula);
      if (formulaEssences.length === 0) {
        isPossible = false;
        rows.push({
          key: 'missing-essence',
          label: 'Esencia Concentrada',
          icon: 'fa-solid fa-droplet',
          missingObj: true,
          hasStock: false,
        });
      } else {
        formulaEssences.forEach((fe, idx) => {
          const esObj = rawMaterials.find((r) => r.fbId === fe.essenceId) || null;
          const esVol = volEsenciaTotal * (Number(fe.pct) / 100);
          pushMaterialRow(
            formulaEssences.length > 1 ? `Esencia ${idx + 1} (${fe.pct}%)` : 'Esencia Concentrada',
            esVol,
            esObj,
            'fa-solid fa-droplet'
          );
        });
      }

      pushMaterialRow('Alcohol Portador', volAlcohol, activeAlcohol, 'fa-solid fa-wine-bottle');
      if (volFijador > 0) {
        pushMaterialRow('Fijador Activo', volFijador, activeFijador, 'fa-solid fa-microscope');
      }
    }

    return {
      totalSizeMl,
      unitCostSum,
      totalCostSum: unitCostSum * qtyCount,
      frascoObj: bottleMode === 'bodega' ? selectedFrasco : null,
      deductions,
      macerationBatchId: sourceMode === 'maceration' && activeBatch ? activeBatch.fbId : null,
      macerationMlUsed,
      rows,
      isPossible,
    };
  }, [
    currentPosFormula,
    bottleMode,
    refillSizeMl,
    selectedFrasco,
    tapaId,
    activeEmpaque,
    sourceMode,
    activeBatch,
    conc,
    fij,
    qtyCount,
    rawMaterials,
    activeAlcohol,
    activeFijador,
    reservedStockByMaterial,
    reservedMlByBatch,
  ]);

  const suggestedPrice = useMemo(() => {
    if (!recipe || !recipe.isPossible) return '';
    let base;
    if (bottleMode === 'bodega' && recipe.frascoObj && recipe.frascoObj.retailPrice) {
      base = Number(recipe.frascoObj.retailPrice);
    } else if (recipe.totalSizeMl <= 30) {
      base = 15000;
    } else if (recipe.totalSizeMl <= 60) {
      base = 25000;
    } else if (recipe.totalSizeMl <= 100) {
      base = 35000;
    } else {
      base = (recipe.totalSizeMl / 30) * 15000;
    }

    // Refill slight saving when client brings bottle
    if (bottleMode === 'refill') {
      const pct = Math.max(0, Math.min(90, Number(settings.refillDiscountPct) || 0));
      if (pct > 0) {
        base = Math.max(5000, Math.round(base * (1 - pct / 100)));
      }
    }
    return String(Math.round(base));
  }, [recipe, bottleMode, settings.refillDiscountPct]);

  const unitPriceInput = customPrice !== null ? customPrice : suggestedPrice;

  const handleSelectFormula = (fbId) => {
    setSelectedPosFormulaId(fbId);
    setSourceMode('bodega');
    setMacerationBatchId('');
    setCustomPrice(null);
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleSelectFrasco = (nextFrascoId) => {
    setFrascoId(nextFrascoId);
    setTapaId('');
    setCustomPrice(null);
  };

  const handleAddToTicket = () => {
    const unitPrice = parseFloat(unitPriceInput);
    if (!recipe || !recipe.isPossible || Number.isNaN(unitPrice) || !currentPosFormula) return;

    const refillTag = bottleMode === 'refill' ? ' · Refill' : '';
    const desc = `${currentPosFormula.name} (${recipe.totalSizeMl}ml${refillTag})`;
    const concName =
      sourceMode === 'maceration' && activeBatch
        ? `${activeBatch.concentration} · Lote ${activeBatch.batchCode}`
        : concentrationOptions.find((o) => o.value === conc)?.label || `${conc}%`;

    setTicket((prev) => [
      ...prev,
      {
        formulaId: currentPosFormula.fbId,
        desc,
        conc: concName,
        qty: qtyCount,
        unitPrice,
        cost: recipe.totalCostSum,
        price: unitPrice * qtyCount,
        gender: currentPosFormula.gender || 'Unisex',
        deductions: recipe.deductions,
        macerationBatchId: recipe.macerationBatchId,
        macerationMlUsed: recipe.macerationMlUsed,
      },
    ]);

    showToast(`${qtyCount > 1 ? `${qtyCount}x ` : ''}${desc} añadido al ticket`, 'success');
    setSelectedPosFormulaId(null);
    setFrascoId('');
    setTapaId('');
    setEmpaqueId('');
    setItemQty('1');
    setCustomPrice(null);
  };

  const ticketTotals = useMemo(() => {
    const raw = ticket.reduce(
      (acc, it) => ({
        subtotal: acc.subtotal + Number(it.price || 0),
        cost: acc.cost + Number(it.cost || 0),
      }),
      { subtotal: 0, cost: 0 }
    );
    const dVal = parseFloat(discountValue) || 0;
    const discountAmount =
      discountType === 'pct'
        ? Math.round((raw.subtotal * Math.min(100, Math.max(0, dVal))) / 100)
        : Math.min(raw.subtotal, Math.max(0, dVal));
    return {
      ...raw,
      discountAmount,
      finalTotal: Math.max(0, raw.subtotal - discountAmount),
    };
  }, [ticket, discountType, discountValue]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.fbId === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const handleProcessTicket = async () => {
    if (!ticket.length) return;
    setProcessing(true);
    try {
      await processSale({
        ticketItems: ticket,
        sellerEmail: user?.email,
        paymentMethod,
        discount: ticketTotals.discountAmount,
        client: selectedClient,
      });
      setDiscountValue('');
      setSelectedClientId('');
      showToast('Venta procesada y stock descontado', 'success');
    } catch (err) {
      console.error(err);
      await showAlert({
        icon: 'error',
        title: 'Error',
        text: 'Error al comunicarse con la Nube. Verifica tu conexión o permisos.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const activeStep = currentPosFormula ? 2 : ticket.length > 0 ? 3 : 1;

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header + Shift Pill */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-flask-vial text-[#0066ff]" aria-hidden="true" /> Mesa de
            Laboratorio & POS
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Dosificación química, modo refill, lotes macerados y descuento atómico de bodega.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold self-start sm:self-auto border ${
            activeCashSession
              ? 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]'
              : 'bg-amber-500/15 text-amber-600 border-amber-500/30'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              activeCashSession ? 'bg-[#0f9d58]' : 'bg-amber-500'
            }`}
          />
          {activeCashSession ? 'Turno de Caja Abierto' : 'Sin turno de caja abierto'}
        </span>
      </div>

      {/* 3-Step Workflow Banner */}
      <div className="sc-card p-3 sm:px-4 flex flex-col md:flex-row items-stretch md:items-center gap-2.5 sm:gap-3">
        {[
          { num: 1, title: 'Selección Olfativa', sub: 'Elige perfume del catálogo' },
          { num: 2, title: 'Formulación Química', sub: 'Envase / Refill & aditivos' },
          { num: 3, title: 'Cobro & Salida', sub: 'Cliente, método de pago y etiqueta' },
        ].map((step, idx) => {
          const isActive = activeStep === step.num;
          return (
            <React.Fragment key={step.num}>
              <div
                aria-current={isActive ? 'step' : undefined}
                className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all ${
                  isActive ? 'bg-[#0066ff] border-[#0066ff] text-white' : 'border-transparent'
                }`}
                style={!isActive ? { background: 'var(--input-bg)' } : undefined}
              >
                <div
                  className={`w-[30px] h-[30px] rounded-full font-extrabold text-[13px] flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-white text-[#0066ff]' : 'bg-[#d8dade] text-[#0a0a0a]'
                  }`}
                >
                  {step.num}
                </div>
                <div className="min-w-0 flex flex-col">
                  <span
                    className="text-[13px] font-extrabold truncate"
                    style={{ color: isActive ? '#ffffff' : 'var(--text-main)' }}
                  >
                    {step.title}
                  </span>
                  <span
                    className="text-[11px] truncate"
                    style={{ color: isActive ? 'rgba(255,255,255,0.9)' : 'var(--text-muted)' }}
                  >
                    {step.sub}
                  </span>
                </div>
              </div>
              {idx < 2 && (
                <div className="hidden md:flex text-gray-400 text-xs px-0.5" aria-hidden="true">
                  <i className="fa-solid fa-chevron-right" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Main Two-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Column 1: Formula Catalog */}
        <div className="lg:col-span-5 sc-card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex justify-between items-center gap-2">
            <h3 className="m-0 flex items-center gap-2.5 text-base font-extrabold">
              <span className="w-6 h-6 rounded-full bg-[#0066ff] text-white inline-flex items-center justify-center text-xs font-extrabold">
                1
              </span>
              Catálogo de Fragancias
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {filteredFormulas.length} disponibles
            </span>
          </div>

          <div
            className="flex items-center rounded-xl px-3.5 border focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <i
              className="fa-solid fa-search text-sm"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={effectiveSearch}
              onChange={(e) => {
                setPosSearch(e.target.value);
                if (globalSearch) setGlobalSearch('');
              }}
              aria-label="Buscar fragancia o SKU en POS"
              placeholder="Buscar por nombre, SKU o inspiración..."
              className="w-full h-10 bg-transparent border-none outline-none ml-2 text-sm"
              style={{ color: 'var(--text-main)' }}
            />
            {effectiveSearch && (
              <button
                type="button"
                onClick={() => {
                  setPosSearch('');
                  setGlobalSearch('');
                }}
                aria-label="Limpiar búsqueda"
                className="p-1.5 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <i className="fa-solid fa-xmark text-xs" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[380px] lg:max-h-[560px] overflow-y-auto pr-1">
            {filteredFormulas.length === 0 ? (
              <div
                className="col-span-full text-center py-8 text-sm"
                style={{ color: 'var(--text-muted)' }}
              >
                Sin fragancias que coincidan.
              </div>
            ) : (
              filteredFormulas.map((f) => {
                const isSelected = currentPosFormula?.fbId === f.fbId;
                const genderClass =
                  f.gender === 'Dama'
                    ? 'bg-white text-[#0a0a0a] border border-gray-200'
                    : f.gender === 'Caballero'
                    ? 'bg-[#0066ff] text-white'
                    : 'bg-[#0a0a0a] text-white';

                return (
                  <button
                    key={f.fbId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectFormula(f.fbId)}
                    className={`rounded-[14px] p-3.5 cursor-pointer text-center transition-all flex flex-col items-center justify-between min-h-[110px] border ${
                      isSelected
                        ? 'border-2 border-[#0066ff] bg-[#0066ff]/10 shadow-sm'
                        : 'hover:border-[#0066ff] hover:-translate-y-0.5'
                    }`}
                    style={
                      !isSelected
                        ? {
                            background: 'var(--input-bg)',
                            borderColor: 'var(--border-glass)',
                          }
                        : undefined
                    }
                  >
                    <i
                      className="fa-solid fa-flask text-2xl text-[#0066ff] mb-1.5"
                      aria-hidden="true"
                    />
                    <div
                      className="text-[13px] font-bold leading-snug line-clamp-2 w-full"
                      style={{ color: 'var(--text-main)' }}
                      title={f.name || 'Formula'}
                    >
                      {f.name || 'Formula'}
                    </div>
                    <span
                      className={`mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${genderClass}`}
                    >
                      {f.gender || 'Unisex'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Builder Panel */}
        <div
          id="pos-builder-panel"
          ref={builderRef}
          className={`lg:col-span-7 sc-card p-5 sm:p-6 relative flex flex-col scroll-mt-20 ${
            !currentPosFormula ? 'min-h-[260px] lg:min-h-[480px]' : ''
          }`}
        >
          {!currentPosFormula ? (
            <div className="flex-1 flex flex-col justify-center items-center py-6 px-4 text-center">
              <div className="w-[72px] h-[72px] rounded-full bg-[#0066ff]/10 border border-[#0066ff]/25 flex items-center justify-center mb-3">
                <i
                  className="fa-solid fa-vial-circle-check text-3xl text-[#0066ff]"
                  aria-hidden="true"
                />
              </div>
              <h4 className="mt-2 mb-1.5 text-lg font-extrabold">
                Paso 1: Selecciona una Fragancia
              </h4>
              <p
                className="text-[13px] leading-relaxed max-w-[340px] m-0"
                style={{ color: 'var(--text-muted)' }}
              >
                Elige un perfume a la izquierda para dosificar desde bodega, usar un lote en
                maceración o preparar un Refill.
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full space-y-4">
              {/* Builder Header */}
              <div
                className="border-b pb-3.5 flex justify-between items-center gap-2 flex-wrap"
                style={{ borderColor: 'var(--border-glass)' }}
              >
                <h3 className="m-0 flex items-center gap-2.5 text-[17px] font-extrabold">
                  <span className="w-6 h-6 rounded-full bg-[#0066ff] text-white inline-flex items-center justify-center text-xs font-extrabold">
                    2
                  </span>
                  <span>
                    Mezclando: <span className="text-[#0066ff]">{currentPosFormula.name}</span>
                  </span>
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPosFormulaId(null)}
                    className="lg:hidden px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--border-glass)', color: 'var(--text-main)' }}
                  >
                    Cambiar
                  </button>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20">
                    <i className="fa-solid fa-microscope" aria-hidden="true" /> Laboratorio
                  </span>
                </div>
              </div>

              {/* Mode Toggles: Envase Bodega vs Refill + Source Mode */}
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <div
                  className="inline-flex p-1 rounded-xl border gap-1"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBottleMode('bodega');
                      setCustomPrice(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      bottleMode === 'bodega'
                        ? 'bg-[#0066ff] text-white shadow-xs'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <i className="fa-solid fa-bottle-droplet mr-1" /> Frasco Bodega
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBottleMode('refill');
                      setCustomPrice(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      bottleMode === 'refill'
                        ? 'bg-[#0a0a0a] text-white shadow-xs'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <i className="fa-solid fa-recycle mr-1" /> Refill (Cliente)
                  </button>
                </div>

                {matchingBatches.length > 0 && (
                  <div
                    className="inline-flex p-1 rounded-xl border gap-1"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setSourceMode('bodega')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        sourceMode === 'bodega'
                          ? 'bg-[#0a0a0a] text-white'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Mezcla Fresca
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceMode('maceration')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        sourceMode === 'maceration'
                          ? 'bg-[#0f9d58] text-white'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <i className="fa-solid fa-hourglass-half mr-1" /> Lote Macerado (
                      {matchingBatches.length})
                    </button>
                  </div>
                )}
              </div>

              {/* Bottle & Cap OR Refill Volume */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {bottleMode === 'bodega' ? (
                  <>
                    <div
                      className="p-3 rounded-[14px] border"
                      style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                    >
                      <label
                        htmlFor="builder-frasco"
                        className="block font-bold text-[11px] uppercase mb-1.5"
                      >
                        <i className="fa-solid fa-bottle-droplet text-[#0066ff] mr-1" /> Frasco /
                        Envase Base
                      </label>
                      <div className="relative">
                        <select
                          id="builder-frasco"
                          value={frascoId}
                          onChange={(e) => handleSelectFrasco(e.target.value)}
                          className="sc-select appearance-none text-[13px] py-2!"
                        >
                          <option value="" disabled>
                            -- Selecciona Envase --
                          </option>
                          {availableFrascos.map((b) => (
                            <option key={b.fbId} value={b.fbId}>
                              {b.name} ({b.capacity || 50}ml) |{' '}
                              {b.retailPrice ? `PVP: ${formatCOP(b.retailPrice)}` : 'Sin PVP'}
                            </option>
                          ))}
                        </select>
                        <i
                          aria-hidden="true"
                          className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </div>
                    </div>

                    <div
                      className="p-3 rounded-[14px] border"
                      style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                    >
                      <label
                        htmlFor="builder-tapa"
                        className="block font-bold text-[11px] uppercase mb-1.5"
                      >
                        <i
                          className="fa-solid fa-gears mr-1"
                          style={{ color: 'var(--cobalt-adaptive)' }}
                        />{' '}
                        Válvula / Atomizador
                      </label>
                      <div className="relative">
                        <select
                          id="builder-tapa"
                          value={tapaId}
                          onChange={(e) => {
                            setTapaId(e.target.value);
                            setCustomPrice(null);
                          }}
                          className="sc-select appearance-none text-[13px] py-2!"
                        >
                          <option value="">
                            {selectedFrasco
                              ? '-- Uso sin Tapa/Válvula --'
                              : '-- Selecciona primero un envase --'}
                          </option>
                          {availableTapas.map((b) => (
                            <option key={b.fbId} value={b.fbId}>
                              {b.capacity ? `[${b.capacity}ml] ` : ''}
                              {b.name} | {formatCOP(b.cost)}
                            </option>
                          ))}
                        </select>
                        <i
                          aria-hidden="true"
                          className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    className="sm:col-span-2 p-3 rounded-[14px] border"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                  >
                    <label
                      htmlFor="builder-refill-ml"
                      className="block font-bold text-[11px] uppercase mb-2"
                    >
                      <i className="fa-solid fa-recycle text-[#0f9d58] mr-1" /> Capacidad del
                      Frasco del Cliente (ml)
                    </label>
                    <div className="flex flex-wrap gap-2 items-center">
                      {['30', '50', '60', '100'].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            setRefillSizeMl(sz);
                            setCustomPrice(null);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            refillSizeMl === sz
                              ? 'bg-[#0066ff] text-white border-[#0066ff]'
                              : 'border-[var(--border-control)]'
                          }`}
                        >
                          {sz} ml
                        </button>
                      ))}
                      <input
                        id="builder-refill-ml"
                        type="number"
                        min="5"
                        value={refillSizeMl}
                        onChange={(e) => {
                          setRefillSizeMl(e.target.value);
                          setCustomPrice(null);
                        }}
                        className="sc-input w-24! text-sm font-bold"
                        placeholder="Otro ml"
                      />
                    </div>
                  </div>
                )}

                {/* Concentration OR Maceration Batch */}
                {sourceMode === 'maceration' && matchingBatches.length > 0 ? (
                  <div
                    className="sm:col-span-2 p-3 rounded-[14px] border border-emerald-500/35 bg-emerald-500/5"
                  >
                    <label
                      htmlFor="builder-batch"
                      className="block font-bold text-[11px] uppercase mb-1.5 text-[#0f9d58]"
                    >
                      <i className="fa-solid fa-hourglass-half mr-1" /> Tanque / Lote Macerado
                    </label>
                    <div className="relative">
                      <select
                        id="builder-batch"
                        value={activeBatch?.fbId || ''}
                        onChange={(e) => setMacerationBatchId(e.target.value)}
                        className="sc-select appearance-none text-[13px] py-2!"
                      >
                        {matchingBatches.map((b) => {
                          const rem =
                            Number(b.remainingMl || 0) - (reservedMlByBatch[b.fbId] || 0);
                          return (
                            <option key={b.fbId} value={b.fbId}>
                              Lote {b.batchCode} ({b.concentration}) — Disp: {Math.round(rem)} ml
                            </option>
                          );
                        })}
                      </select>
                      <i
                        aria-hidden="true"
                        className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      className="p-3 rounded-[14px] border"
                      style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                    >
                      <label
                        htmlFor="builder-conc"
                        className="block font-bold text-[11px] uppercase mb-1.5"
                      >
                        <i className="fa-solid fa-percent text-[#0066ff] mr-1" /> Concentración
                        Esencia
                      </label>
                      <div className="relative">
                        <select
                          id="builder-conc"
                          value={conc}
                          onChange={(e) => {
                            setConc(e.target.value);
                            setCustomPrice(null);
                          }}
                          className="sc-select appearance-none text-[13px] py-2!"
                        >
                          {concentrationOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <i
                          aria-hidden="true"
                          className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </div>
                    </div>

                    <div
                      className="p-3 rounded-[14px] border"
                      style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                    >
                      <label
                        htmlFor="builder-fij"
                        className="block font-bold text-[11px] uppercase mb-1.5"
                      >
                        <i
                          className="fa-solid fa-vial mr-1"
                          style={{ color: 'var(--success-adaptive)' }}
                        />{' '}
                        Aditivos Específicos
                      </label>
                      <div className="relative">
                        <select
                          id="builder-fij"
                          value={fij}
                          onChange={(e) => {
                            setFij(e.target.value);
                            setCustomPrice(null);
                          }}
                          className="sc-select appearance-none text-[13px] py-2!"
                        >
                          {ADDITIVE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <i
                          aria-hidden="true"
                          className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Packaging + Quantity */}
                <div
                  className="p-3 rounded-[14px] border"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <label
                    htmlFor="builder-empaque"
                    className="block font-bold text-[11px] uppercase mb-1.5"
                  >
                    <i className="fa-solid fa-box-open text-[#0066ff] mr-1" /> Caja / Bolsa /
                    Empaque
                  </label>
                  <div className="relative">
                    <select
                      id="builder-empaque"
                      value={empaqueId}
                      onChange={(e) => setEmpaqueId(e.target.value)}
                      className="sc-select appearance-none text-[13px] py-2!"
                    >
                      <option value="">-- Sin empaque adicional --</option>
                      {availableEmpaques.map((em) => (
                        <option key={em.fbId} value={em.fbId}>
                          {em.name} | {formatCOP(em.cost)}
                        </option>
                      ))}
                    </select>
                    <i
                      aria-hidden="true"
                      className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </div>
                </div>

                <div
                  className="p-3 rounded-[14px] border"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <label
                    htmlFor="builder-qty"
                    className="block font-bold text-[11px] uppercase mb-1.5"
                  >
                    <i className="fa-solid fa-cubes text-[#0066ff] mr-1" /> Cantidad de Perfumes
                  </label>
                  <input
                    id="builder-qty"
                    type="number"
                    min="1"
                    max="50"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="sc-input text-sm font-bold py-2!"
                  />
                </div>

                {/* Optional Alcohol / Fijador selector if > 1 available */}
                {sourceMode === 'bodega' &&
                  (availableAlcohols.length > 1 || availableFijadores.length > 1) && (
                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {availableAlcohols.length > 1 && (
                        <div
                          className="p-3 rounded-[14px] border"
                          style={{
                            background: 'var(--input-bg)',
                            borderColor: 'var(--border-glass)',
                          }}
                        >
                          <label className="block font-bold text-[11px] uppercase mb-1.5">
                            Alcohol Portador
                          </label>
                          <select
                            value={activeAlcohol?.fbId || ''}
                            onChange={(e) => setAlcoholId(e.target.value)}
                            className="sc-select text-[13px] py-2!"
                          >
                            {availableAlcohols.map((a) => (
                              <option key={a.fbId} value={a.fbId}>
                                {a.name} ({Math.round(a.stock || 0)}ml)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      {availableFijadores.length > 1 && (
                        <div
                          className="p-3 rounded-[14px] border"
                          style={{
                            background: 'var(--input-bg)',
                            borderColor: 'var(--border-glass)',
                          }}
                        >
                          <label className="block font-bold text-[11px] uppercase mb-1.5">
                            Fijador Seleccionado
                          </label>
                          <select
                            value={activeFijador?.fbId || ''}
                            onChange={(e) => setFijadorId(e.target.value)}
                            className="sc-select text-[13px] py-2!"
                          >
                            {availableFijadores.map((fj) => (
                              <option key={fj.fbId} value={fj.fbId}>
                                {fj.name} ({Math.round(fj.stock || 0)}ml)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
              </div>

              {/* Recipe Breakdown Card */}
              <div
                className="rounded-2xl p-4 border flex-1"
                style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <div
                  className="flex justify-between items-center border-b border-dashed pb-2.5 mb-3 gap-2 flex-wrap"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <span className="text-[13px] font-bold flex items-center gap-1.5">
                    <i className="fa-solid fa-clipboard-check text-[#0066ff]" /> Receta &
                    Dosificación Exacta {qtyCount > 1 ? `(x${qtyCount})` : ''}
                  </span>
                  <span className="bg-[#0a0a0a] text-white font-bold text-xs px-3 py-1 rounded-full">
                    {recipe ? (
                      <>
                        Costo Insumos:{' '}
                        <b className="text-[#60a5fa]">{formatCOP(recipe.totalCostSum)}</b>
                      </>
                    ) : (
                      'Costo M.P: $0'
                    )}
                  </span>
                </div>

                {!recipe ? (
                  <div className="text-center py-5 text-sm" style={{ color: 'var(--text-muted)' }}>
                    <i className="fa-solid fa-vial-circle-check text-2xl block mb-2" />
                    Selecciona envase y parámetros arriba para ver la formulación exacta.
                  </div>
                ) : (
                  <div className="space-y-1.5 text-[13px]">
                    {recipe.rows.map((row) =>
                      row.missingObj ? (
                        <div
                          key={row.key}
                          className="flex justify-between items-center px-3 py-2 rounded-[10px] border border-red-500/40 bg-red-500/6 flex-wrap gap-2"
                        >
                          <span>
                            <i
                              className={`${row.icon} mr-2`}
                              style={{ color: 'var(--alert-adaptive)' }}
                            />
                            <b>{row.label}:</b>
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dc2626] text-white">
                            Sin Insumo Base en Inventario
                          </span>
                        </div>
                      ) : (
                        <div
                          key={row.key}
                          className={`flex justify-between items-center px-3 py-2 rounded-[10px] border flex-wrap gap-2 ${
                            row.hasStock ? '' : 'border-red-500/40 bg-red-500/6'
                          }`}
                          style={
                            row.hasStock
                              ? {
                                  background: 'var(--bg-panel)',
                                  borderColor: 'var(--border-glass)',
                                }
                              : undefined
                          }
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <i className={`${row.icon} text-[#0066ff] w-4 text-center`} />
                            <span className="font-semibold truncate max-w-[180px] sm:max-w-[240px]">
                              {row.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span
                              className="font-mono px-2 py-0.5 rounded-md font-bold text-xs"
                              style={{ background: 'var(--hover-bg)' }}
                            >
                              -{row.requiredVol.toFixed(1)} {row.unit}
                            </span>
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {formatCOP(row.unitCost)}
                            </span>
                            {row.hasStock ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dcfce7] text-[#166534] border border-[#bbf7d0] inline-flex items-center gap-1">
                                <i className="fa-solid fa-check" /> Stock OK
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dc2626] text-white">
                                Agotado
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Unit Price & Add to Ticket */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end p-4 rounded-2xl"
                style={{ background: isDark ? '#1f2430' : 'var(--bg-kpi-gray)' }}
              >
                <div>
                  <label
                    htmlFor="builder-price"
                    className="font-bold text-[11px] uppercase flex items-center gap-1.5 mb-1.5"
                  >
                    <i className="fa-solid fa-tag text-[#0066ff]" /> P.V.P Unitario{' '}
                    {qtyCount > 1 ? `(Total: ${formatCOP((parseFloat(unitPriceInput) || 0) * qtyCount)})` : ''}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#0066ff]">
                      $
                    </span>
                    <input
                      id="builder-price"
                      type="number"
                      step="1"
                      min="0"
                      value={unitPriceInput}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      placeholder="0"
                      className="sc-input text-lg font-extrabold pl-8! h-11"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!recipe || !recipe.isPossible || !unitPriceInput}
                  onClick={handleAddToTicket}
                  className="sc-btn-primary w-full h-11 text-sm"
                >
                  <i className="fa-solid fa-cart-plus" /> Añadir al Ticket
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ticket & Checkout Section */}
      <div className="sc-card p-5 sm:p-6 space-y-5">
        <div
          className="flex justify-between items-center border-b pb-3.5 gap-3 flex-wrap"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <h3 className="m-0 flex items-center gap-2.5 text-lg font-extrabold">
            <span className="w-6 h-6 rounded-full bg-[#0066ff] text-white inline-flex items-center justify-center text-xs font-extrabold">
              3
            </span>
            Ticket de Mostrador, Cliente & Cobro
          </h3>

          <button
            type="button"
            disabled={ticket.length === 0}
            onClick={() => {
              setTicket([]);
              showToast('Ticket vaciado', 'info');
            }}
            className="px-3.5 py-2 min-h-[38px] rounded-[10px] text-xs font-bold bg-[#dc2626]/10 hover:bg-[#dc2626]/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            style={{ color: 'var(--alert-adaptive)' }}
          >
            <i className="fa-solid fa-trash" /> Vaciar Ticket
          </button>
        </div>

        {/* Desktop Ticket Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr
                className="text-left text-[11px] font-bold uppercase tracking-wider"
                style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                  color: isDark ? '#a1a7b3' : '#4b5563',
                }}
              >
                <th className="py-3 px-4 rounded-l-[10px] border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Perfumes Entregados
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Costo Insumos
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Subtotal (P.V.P)
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Margen Bruto
                </th>
                <th className="py-3 px-4 text-right rounded-r-[10px] border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {ticket.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
                    <i className="fa-solid fa-receipt text-2xl block mb-2" />
                    El ticket está vacío. Prepara fórmulas arriba para añadirlas.
                  </td>
                </tr>
              ) : (
                ticket.map((item, idx) => {
                  const margin = item.price - item.cost;
                  const marginPct = item.price > 0 ? (margin / item.price) * 100 : 0;
                  return (
                    <tr key={idx} className="hover:bg-[var(--hover-bg)] transition-colors">
                      <td className="py-3.5 px-4 border-b font-bold text-[15px]" style={{ borderColor: 'var(--border-glass)' }}>
                        <i className="fa-solid fa-spray-can text-[#0066ff] mr-2" />
                        {(item.qty || 1) > 1 ? `${item.qty}x ` : ''}
                        {item.desc}
                        <span className="text-xs block font-normal mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {item.conc}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 border-b font-mono text-xs" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-glass)' }}>
                        {formatCOP(item.cost)}
                      </td>
                      <td className="py-3.5 px-4 border-b font-bold text-[15px] text-[#0066ff]" style={{ borderColor: 'var(--border-glass)' }}>
                        {formatCOP(item.price)}
                      </td>
                      <td className="py-3.5 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                        <span
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0066ff]/10 border border-[#0066ff]/25"
                          style={{ color: 'var(--cobalt-adaptive)' }}
                        >
                          + {formatCOP(margin)} ({marginPct.toFixed(0)}%)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 border-b text-right" style={{ borderColor: 'var(--border-glass)' }}>
                        <button
                          type="button"
                          onClick={() => setTicket((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Eliminar ${item.desc}`}
                          className="p-2.5 rounded-lg hover:bg-[#dc2626]/10 cursor-pointer"
                          style={{ color: 'var(--alert-adaptive)' }}
                        >
                          <i className="fa-solid fa-trash-can" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Ticket Cards */}
        <div className="md:hidden space-y-2.5">
          {ticket.length === 0 ? (
            <div className="text-center py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              El ticket está vacío.
            </div>
          ) : (
            ticket.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border flex justify-between items-start gap-3"
                style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm">
                    {(item.qty || 1) > 1 ? `${item.qty}x ` : ''}
                    {item.desc}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.conc}
                  </div>
                  <div className="font-extrabold text-[#0066ff] text-sm mt-1">
                    {formatCOP(item.price)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTicket((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 rounded-lg text-[#dc2626] cursor-pointer"
                >
                  <i className="fa-solid fa-trash-can" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Checkout Controls: Client, Discount, Payment Method */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl border"
          style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          {/* Client Selector */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label
                htmlFor="pos-client"
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                <i className="fa-solid fa-user text-[#0066ff] mr-1" /> Cliente
              </label>
              <button
                type="button"
                onClick={() => setClientModalOpen(true)}
                className="text-[11px] font-bold text-[#0066ff] hover:underline cursor-pointer"
              >
                + Nuevo Cliente
              </button>
            </div>
            <div className="relative">
              <select
                id="pos-client"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="sc-select appearance-none text-sm bg-[var(--bg-panel)]!"
              >
                <option value="">Cliente Mostrador (General)</option>
                {clients.map((c) => (
                  <option key={c.fbId} value={c.fbId}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
              <i
                aria-hidden="true"
                className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
            </div>
          </div>

          {/* Discount */}
          <div>
            <label
              htmlFor="pos-discount"
              className="block text-[11px] font-bold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <i className="fa-solid fa-percent text-[#0066ff] mr-1" /> Descuento
            </label>
            <div className="flex gap-2">
              <div className="inline-flex rounded-xl border overflow-hidden shrink-0" style={{ borderColor: 'var(--border-control)' }}>
                <button
                  type="button"
                  onClick={() => setDiscountType('cop')}
                  className={`px-3 text-xs font-extrabold cursor-pointer ${
                    discountType === 'cop' ? 'bg-[#0a0a0a] text-white' : 'bg-[var(--bg-panel)]'
                  }`}
                >
                  $
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType('pct')}
                  className={`px-3 text-xs font-extrabold cursor-pointer ${
                    discountType === 'pct' ? 'bg-[#0a0a0a] text-white' : 'bg-[var(--bg-panel)]'
                  }`}
                >
                  %
                </button>
              </div>
              <input
                id="pos-discount"
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'pct' ? 'Ej. 10%' : 'Ej. 5000'}
                className="sc-input text-sm font-semibold bg-[var(--bg-panel)]!"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <span
              className="block text-[11px] font-bold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <i className="fa-solid fa-wallet text-[#0066ff] mr-1" /> Método de Pago
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border cursor-pointer flex items-center gap-1.5 truncate transition-all ${
                      active
                        ? 'bg-[#0066ff] text-white border-[#0066ff]'
                        : 'bg-[var(--bg-panel)] border-[var(--border-control)]'
                    }`}
                  >
                    <i className={`fa-solid ${pm.icon} shrink-0`} />
                    <span className="truncate">{pm.id}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ticket Checkout Footer */}
        <div
          className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center pt-4 border-t gap-4"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <div className="flex flex-wrap gap-3">
            <div
              className="px-4 py-2.5 rounded-[14px] border"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <span
                className="block text-[10px] uppercase font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Costo Insumos
              </span>
              <span className="text-sm font-mono font-bold">{formatCOP(ticketTotals.cost)}</span>
            </div>

            {ticketTotals.discountAmount > 0 && (
              <div className="px-4 py-2.5 rounded-[14px] border border-emerald-500/30 bg-emerald-500/10">
                <span className="block text-[10px] uppercase font-bold text-[#0f9d58]">
                  Descuento
                </span>
                <span className="text-sm font-mono font-bold text-[#0f9d58]">
                  -{formatCOP(ticketTotals.discountAmount)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
            <div className="flex sm:block justify-between items-center sm:text-right">
              <span
                className="block text-[11px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Total a Cobrar ({paymentMethod})
              </span>
              <span className="text-[#0066ff] text-2xl sm:text-[32px] font-extrabold leading-none">
                {formatCOP(ticketTotals.finalTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={ticket.length === 0 || processing}
              onClick={handleProcessTicket}
              className="sc-btn-primary h-12 px-7 text-sm uppercase tracking-wide font-extrabold"
            >
              {processing ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" /> Facturando...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-cash-register" /> Procesar & Descontar
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ClientModal
        open={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        onSaved={(newClient) => setSelectedClientId(newClient.fbId)}
      />
    </div>
  );
}
