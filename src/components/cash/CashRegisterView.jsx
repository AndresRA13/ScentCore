import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP, formatShortDate } from '../../utils/formatters';
import { downloadCSV } from '../../utils/csvExport';

const EXPENSE_CATEGORIES = [
  'Domicilios / Envíos',
  'Insumos Menores',
  'Arriendo / Servicios',
  'Publicidad / Redes',
  'Nómina / Comisiones',
  'Otros Gastos',
];

export default function CashRegisterView() {
  const {
    activeCashSession,
    cashSessions,
    salesHistory,
    expenses,
    openCashSession,
    closeCashSession,
    addExpense,
    deleteExpense,
  } = useData();
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const { confirm, showAlert } = useConfirm();

  const [openingBase, setOpeningBase] = useState('100000');
  const [shiftNotes, setShiftNotes] = useState('');
  const [countedCash, setCountedCash] = useState('');
  const [submittingShift, setSubmittingShift] = useState(false);

  // Expense Form State
  const [expConcept, setExpConcept] = useState('');
  const [expCategory, setExpCategory] = useState('Domicilios / Envíos');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState('Efectivo');
  const [savingExpense, setSavingExpense] = useState(false);

  // Live totals for active shift
  const shiftStats = useMemo(() => {
    if (!activeCashSession) return null;
    const openedMs = new Date(activeCashSession.openedAt).getTime();

    const shiftSales = salesHistory.filter(
      (s) =>
        s.cashSessionId === activeCashSession.fbId ||
        (!s.cashSessionId && new Date(s.timestamp).getTime() >= openedMs)
    );

    const byMethod = {
      Efectivo: 0,
      'Nequi / Daviplata': 0,
      Transferencia: 0,
      Tarjeta: 0,
    };

    let totalSales = 0;
    shiftSales.forEach((s) => {
      const m = s.paymentMethod || 'Efectivo';
      totalSales += Number(s.total || 0);
      byMethod[m] = (byMethod[m] || 0) + Number(s.total || 0);
    });

    const shiftExpenses = expenses.filter(
      (ex) =>
        ex.cashSessionId === activeCashSession.fbId ||
        (!ex.cashSessionId && new Date(ex.timestamp).getTime() >= openedMs)
    );
    const totalExpenses = shiftExpenses.reduce((acc, ex) => acc + Number(ex.amount || 0), 0);
    const cashExpenses = shiftExpenses
      .filter((ex) => (ex.paymentMethod || 'Efectivo') === 'Efectivo')
      .reduce((acc, ex) => acc + Number(ex.amount || 0), 0);

    const base = Number(activeCashSession.openingBase || 0);
    const expectedCash = base + byMethod.Efectivo - cashExpenses;

    return {
      totalSales,
      salesCount: shiftSales.length,
      byMethod,
      totalExpenses,
      cashExpenses,
      expectedCash,
    };
  }, [activeCashSession, salesHistory, expenses]);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    setSubmittingShift(true);
    try {
      await openCashSession(parseFloat(openingBase) || 0, shiftNotes.trim());
      setShiftNotes('');
      await showAlert({ icon: 'success', title: 'Caja Abierta', text: 'Turno iniciado.' });
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSubmittingShift(false);
    }
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    if (!activeCashSession || !shiftStats) return;
    const counted = parseFloat(countedCash) || 0;
    const diff = counted - shiftStats.expectedCash;

    const ok = await confirm({
      title: '¿Cerrar Turno de Caja?',
      text: `Efectivo esperado: ${formatCOP(shiftStats.expectedCash)} | Contado: ${formatCOP(
        counted
      )} (Diferencia: ${formatCOP(diff)})`,
      icon: 'warning',
      confirmText: 'Sí, Cerrar Caja',
      cancelText: 'Volver',
    });
    if (!ok) return;

    setSubmittingShift(true);
    try {
      await closeCashSession(activeCashSession.fbId, {
        totalSales: shiftStats.totalSales,
        totalExpenses: shiftStats.totalExpenses,
        expectedCash: shiftStats.expectedCash,
        countedCash: counted,
        difference: diff,
        byMethod: shiftStats.byMethod,
      });
      setCountedCash('');
      await showAlert({ icon: 'success', title: 'Arqueo Guardado', text: 'Turno cerrado.' });
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSubmittingShift(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const amt = parseFloat(expAmount) || 0;
    if (!expConcept.trim() || amt <= 0) return;
    setSavingExpense(true);
    try {
      await addExpense({
        concept: expConcept.trim(),
        category: expCategory,
        amount: amt,
        paymentMethod: expMethod,
      });
      setExpConcept('');
      setExpAmount('');
      await showAlert({ icon: 'success', title: 'Gasto Registrado' });
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSavingExpense(false);
    }
  };

  const handleExportExpenses = () => {
    downloadCSV(
      `scentcore_gastos_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Fecha', 'Concepto', 'Categoría', 'Método', 'Monto', 'Usuario'],
      expenses.map((ex) => [
        formatShortDate(ex.timestamp),
        ex.concept,
        ex.category,
        ex.paymentMethod,
        ex.amount,
        ex.userEmail,
      ])
    );
  };

  return (
    <div className="animate-fadeIn space-y-5">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-cash-register text-[#0066ff]" aria-hidden="true" /> Caja,
            Arqueo & Gastos
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Control de turnos, ingresos por método de pago y egresos operativos del punto de venta.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExpenses}
          className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-file-csv text-[#0066ff]" /> Exportar Gastos CSV
        </button>
      </div>

      {/* Active Shift / Open Shift */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 sc-card p-5 sm:p-6">
          {!activeCashSession ? (
            <form onSubmit={handleOpenShift} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0066ff]/10 text-[#0066ff] flex items-center justify-center text-lg">
                  <i className="fa-solid fa-lock-open" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold m-0">Abrir Turno de Caja</h3>
                  <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                    Ingresa el efectivo inicial en caja para comenzar el arqueo del día.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Base Inicial en Efectivo ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={openingBase}
                    onChange={(e) => setOpeningBase(e.target.value)}
                    className="sc-input text-base font-extrabold"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Nota de Apertura (Opcional)
                  </label>
                  <input
                    type="text"
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    placeholder="Ej. Turno Mañana"
                    className="sc-input text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingShift}
                className="sc-btn-primary px-6 py-3 text-sm"
              >
                <i className="fa-solid fa-play" /> Iniciar Turno de Caja
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#dcfce7] text-[#166534] border border-[#bbf7d0] inline-flex items-center gap-1.5 mb-2">
                    <span className="w-2 h-2 rounded-full bg-[#0f9d58]" /> Turno Activo
                  </span>
                  <h3 className="text-lg font-extrabold m-0">Arqueo en Tiempo Real</h3>
                  <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Abierto: {formatShortDate(activeCashSession.openedAt)} · Base:{' '}
                    <b>{formatCOP(activeCashSession.openingBase)}</b>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                    Efectivo Esperado en Caja
                  </span>
                  <span className="text-2xl font-extrabold text-[#0066ff]">
                    {formatCOP(shiftStats?.expectedCash || 0)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(shiftStats?.byMethod || {}).map(([method, sum]) => (
                  <div
                    key={method}
                    className="p-3 rounded-xl border"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                  >
                    <span className="text-[10px] font-bold uppercase block truncate" style={{ color: 'var(--text-muted)' }}>
                      {method}
                    </span>
                    <b className="text-sm font-extrabold">{formatCOP(sum)}</b>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCloseShift}
                className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end pt-3 border-t"
                style={{ borderColor: 'var(--border-glass)' }}
              >
                <div className="flex-1">
                  <label className="block mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Efectivo Físico Contado al Cierre ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={countedCash}
                    onChange={(e) => setCountedCash(e.target.value)}
                    placeholder={String(Math.round(shiftStats?.expectedCash || 0))}
                    className="sc-input text-base font-extrabold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingShift}
                  className="sc-btn-primary h-11 px-6 text-sm"
                >
                  <i className="fa-solid fa-lock" /> Cerrar Turno
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Register New Expense */}
        <div className="lg:col-span-5 sc-card p-5 sm:p-6">
          <h3 className="text-lg font-extrabold m-0 mb-1 flex items-center gap-2">
            <i className="fa-solid fa-receipt text-[#dc2626]" /> Registrar Gasto Operativo
          </h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Domicilios, bolsas, servicios, publicidad o retiros de caja.
          </p>

          <form onSubmit={handleAddExpense} className="space-y-3">
            <div>
              <label className="block mb-1 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Concepto
              </label>
              <input
                type="text"
                required
                value={expConcept}
                onChange={(e) => setExpConcept(e.target.value)}
                placeholder="Ej. Pago domicilio cliente"
                className="sc-input text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Categoría
                </label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="sc-select text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Sale de
                </label>
                <select
                  value={expMethod}
                  onChange={(e) => setExpMethod(e.target.value)}
                  className="sc-select text-sm"
                >
                  <option value="Efectivo">Efectivo (Caja)</option>
                  <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                  <option value="Transferencia">Transferencia</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="block mb-1 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Monto ($)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="15000"
                  className="sc-input text-sm font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={savingExpense}
                className="sc-btn-primary h-[42px] px-5 text-sm"
              >
                {savingExpense ? <i className="fa-solid fa-spinner fa-spin" /> : 'Guardar Gasto'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Expenses List & Closed Shifts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="sc-card p-5 sm:p-6">
          <h3 className="text-base font-extrabold mb-3">Últimos Gastos Registrados</h3>
          {expenses.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
              No hay gastos registrados.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
              {expenses.slice(0, 20).map((ex) => (
                <div
                  key={ex.fbId}
                  className="p-3 rounded-xl border flex justify-between items-center gap-3"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <div className="min-w-0">
                    <b className="text-sm block truncate">{ex.concept}</b>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {ex.category} · {ex.paymentMethod} · {formatShortDate(ex.timestamp)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-sm" style={{ color: 'var(--alert-adaptive)' }}>
                      -{formatCOP(ex.amount)}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteExpense(ex.fbId)}
                        className="p-1.5 rounded-lg hover:bg-[#dc2626]/10 cursor-pointer"
                        style={{ color: 'var(--alert-adaptive)' }}
                      >
                        <i className="fa-solid fa-trash-can text-xs" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sc-card p-5 sm:p-6">
          <h3 className="text-base font-extrabold mb-3">Historial de Cierres de Caja</h3>
          {cashSessions.filter((s) => s.status === 'closed').length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
              Aún no se han cerrado turnos de caja.
            </p>
          ) : (
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full border-separate border-spacing-0 text-xs">
                <thead>
                  <tr
                    className="text-left uppercase font-bold"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                      color: isDark ? '#a1a7b3' : '#4b5563',
                    }}
                  >
                    <th className="py-2.5 px-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>Cierre</th>
                    <th className="py-2.5 px-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>Ventas</th>
                    <th className="py-2.5 px-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>Contado</th>
                    <th className="py-2.5 px-3 border-b text-right" style={{ borderColor: 'var(--border-glass)' }}>Dif.</th>
                  </tr>
                </thead>
                <tbody>
                  {cashSessions
                    .filter((s) => s.status === 'closed')
                    .map((s) => (
                      <tr key={s.fbId}>
                        <td className="py-2.5 px-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                          {formatShortDate(s.closedAt)}
                        </td>
                        <td className="py-2.5 px-3 border-b font-bold" style={{ borderColor: 'var(--border-glass)' }}>
                          {formatCOP(s.totalSales)}
                        </td>
                        <td className="py-2.5 px-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                          {formatCOP(s.countedCash)}
                        </td>
                        <td
                          className="py-2.5 px-3 border-b text-right font-bold"
                          style={{
                            borderColor: 'var(--border-glass)',
                            color:
                              Number(s.difference || 0) < 0
                                ? 'var(--alert-adaptive)'
                                : 'var(--success-adaptive)',
                          }}
                        >
                          {formatCOP(s.difference)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

