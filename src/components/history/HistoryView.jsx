import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP, formatShortDate } from '../../utils/formatters';
import { downloadCSV } from '../../utils/csvExport';
import AccessibleModal from '../common/AccessibleModal';
import FilterSelect from '../common/FilterSelect';

const PAYMENT_FILTERS = ['all', 'Efectivo', 'Nequi / Daviplata', 'Transferencia', 'Tarjeta'];

export default function HistoryView() {
  const { salesHistory, openReceipt, deleteSale, globalSearch, setGlobalSearch } = useData();
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const { showAlert } = useConfirm();

  const [localSearch, setLocalSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const effectiveSearch = localSearch || globalSearch;

  const filteredHistory = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    return salesHistory.filter((s) => {
      const pm = s.paymentMethod || 'Efectivo';
      if (paymentFilter !== 'all' && pm !== paymentFilter) return false;
      if (!q) return true;

      const dateStr = formatShortDate(s.timestamp).toLowerCase();
      const details = (s.ticketInfo || []).map((ti) => ti.desc).join(' + ').toLowerCase();
      const seller = (s.seller ? s.seller.split('@')[0] : 'POS').toLowerCase();
      const client = (s.clientName || 'Cliente Mostrador').toLowerCase();
      return (
        dateStr.includes(q) ||
        details.includes(q) ||
        seller.includes(q) ||
        client.includes(q) ||
        pm.toLowerCase().includes(q) ||
        String(s.total || '').includes(q)
      );
    });
  }, [salesHistory, effectiveSearch, paymentFilter]);

  const handleConfirmCancel = async (restoreStock) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await deleteSale(cancelTarget, restoreStock);
      setCancelTarget(null);
      await showAlert({
        icon: 'success',
        title: restoreStock ? 'Venta Anulada y Stock Devuelto' : 'Venta Anulada',
      });
    } catch (err) {
      console.error(err);
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setCancelling(false);
    }
  };

  const handleExportCSV = () => {
    downloadCSV(
      `scentcore_ventas_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Fecha',
        'Cliente',
        'Detalle',
        'Método de Pago',
        'Descuento',
        'Total Cobrado',
        ...(isAdmin ? ['Costo Insumos', 'Utilidad Neta'] : []),
        'Vendedor',
      ],
      filteredHistory.map((s) => {
        const totalCost = (s.ticketInfo || []).reduce((a, c) => a + (c.cost || 0), 0);
        const profit = (s.total || 0) - totalCost;
        return [
          formatShortDate(s.timestamp),
          s.clientName || 'Cliente Mostrador',
          (s.ticketInfo || []).map((t) => t.desc).join(' + '),
          s.paymentMethod || 'Efectivo',
          s.discount || 0,
          s.total || 0,
          ...(isAdmin ? [Math.round(totalCost), Math.round(profit)] : []),
          s.seller || 'POS',
        ];
      })
    );
  };

  return (
    <div className="animate-fadeIn space-y-5">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0">
              Auditoría & Historial de Ventas
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20">
              {filteredHistory.length} registro(s)
            </span>
          </div>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Registro completo con cliente, método de pago, recibo imprimible y exportación CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-file-csv text-[#0066ff]" aria-hidden="true" /> Exportar CSV
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <FilterSelect
          value={paymentFilter}
          onChange={setPaymentFilter}
          ariaLabel="Filtrar por método de pago"
          icon="fa-credit-card"
          className="sm:w-[230px]"
          options={PAYMENT_FILTERS.map((pm) => ({
            value: pm,
            label: pm === 'all' ? 'Todos los Pagos' : pm,
          }))}
        />

        <div
          className="flex-1 flex items-center rounded-xl px-3.5 border focus-within:border-[var(--accent-brand)] focus-within:ring-2 focus-within:ring-[var(--accent-brand-ring)]"
          style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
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
              setLocalSearch(e.target.value);
              if (globalSearch) setGlobalSearch('');
            }}
            aria-label="Filtrar ventas por fecha, cliente, perfume o monto"
            placeholder="Filtrar fecha, cliente, perfume..."
            className="w-full py-2.5 px-2.5 bg-transparent border-none outline-none text-sm"
            style={{ color: 'var(--text-main)' }}
          />
          {effectiveSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setGlobalSearch('');
              }}
              aria-label="Limpiar filtro"
              className="p-2 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block sc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 min-w-[760px]">
            <thead>
              <tr
                className="text-left text-[11px] font-bold uppercase tracking-wider"
                style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                  color: isDark ? '#a1a7b3' : '#4b5563',
                }}
              >
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Fecha / Cliente
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Fragancia / Detalle
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Pago
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Ingreso (P.V.P)
                </th>
                {isAdmin && (
                  <>
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Costo
                    </th>
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Utilidad Neta
                    </th>
                  </>
                )}
                <th
                  className="py-3 px-4 text-right border-b"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  Recibo & Gestión
                </th>
              </tr>
            </thead>
            <tbody>
              {salesHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 5}
                    className="text-center py-12 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Aún no hay registros de ventas para mostrar.
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 5}
                    className="text-center py-12 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    No se encontraron ventas con el criterio de búsqueda.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((s) => {
                  const details = (s.ticketInfo || [])
                    .map((ti) => `${(ti.qty || 1) > 1 ? `${ti.qty}x ` : ''}${ti.desc}`)
                    .join(' + ');
                  const totalCost = (s.ticketInfo || []).reduce(
                    (acc, curr) => acc + (curr.cost || 0),
                    0
                  );
                  const profit = (s.total || 0) - totalCost;

                  return (
                    <tr
                      key={s.fbId}
                      className="hover:bg-[var(--hover-bg)] transition-colors text-sm"
                    >
                      <td
                        className="py-3.5 px-4 border-b whitespace-nowrap"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        <span className="font-mono text-xs block">
                          {formatShortDate(s.timestamp)}
                        </span>
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {s.clientName || 'Cliente Mostrador'}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 border-b font-medium max-w-[260px]"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        {details || 'Venta ScentCore'}
                      </td>
                      <td className="py-3.5 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff]">
                          {s.paymentMethod || 'Efectivo'}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 border-b font-bold whitespace-nowrap"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        {formatCOP(s.total)}
                        {s.discount > 0 && (
                          <span className="block text-[10px] text-[#0f9d58]">
                            Desc: -{formatCOP(s.discount)}
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <>
                          <td
                            className="py-3.5 px-4 border-b whitespace-nowrap text-xs"
                            style={{
                              color: 'var(--text-muted)',
                              borderColor: 'var(--border-glass)',
                            }}
                          >
                            {formatCOP(totalCost)}
                          </td>
                          <td
                            className="py-3.5 px-4 border-b font-bold whitespace-nowrap"
                            style={{
                              color: 'var(--success-adaptive)',
                              borderColor: 'var(--border-glass)',
                            }}
                          >
                            {formatCOP(profit)}
                          </td>
                        </>
                      )}
                      <td
                        className="py-3.5 px-4 border-b text-right whitespace-nowrap"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        <button
                          type="button"
                          onClick={() => openReceipt(s)}
                          title="Ver / Imprimir Recibo o Etiqueta"
                          className="inline-flex items-center gap-1.5 text-[#0066ff] px-3 py-1.5 border border-[#0066ff]/30 rounded-lg text-xs font-semibold hover:bg-[#0066ff]/10 cursor-pointer"
                        >
                          <i className="fa-solid fa-receipt" aria-hidden="true" /> Recibo
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(s)}
                            title="Anular Transacción"
                            className="p-2 rounded-lg hover:bg-[#dc2626]/10 cursor-pointer ml-1.5"
                            style={{ color: 'var(--alert-adaptive)' }}
                          >
                            <i className="fa-solid fa-trash-can" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards View (< md) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredHistory.length === 0 ? (
          <div className="sc-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No se encontraron ventas para mostrar.
          </div>
        ) : (
          filteredHistory.map((s) => {
            const details = (s.ticketInfo || []).map((ti) => ti.desc).join(' + ');
            const totalCost = (s.ticketInfo || []).reduce(
              (acc, curr) => acc + (curr.cost || 0),
              0
            );
            const profit = (s.total || 0) - totalCost;

            return (
              <div key={s.fbId} className="sc-card p-4 space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="font-mono text-[11px] block" style={{ color: 'var(--text-muted)' }}>
                      {formatShortDate(s.timestamp)}
                    </span>
                    <span className="text-xs font-semibold">
                      {s.clientName || 'Cliente Mostrador'} · {s.paymentMethod || 'Efectivo'}
                    </span>
                  </div>
                  <span className="font-extrabold text-base text-[#0066ff]">
                    {formatCOP(s.total)}
                  </span>
                </div>

                <div className="font-semibold text-sm">{details || 'Venta ScentCore'}</div>

                {isAdmin && (
                  <div
                    className="flex justify-between text-xs pt-2 border-t"
                    style={{ borderColor: 'var(--border-glass)' }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>
                      Costo: <b>{formatCOP(totalCost)}</b>
                    </span>
                    <span className="font-bold" style={{ color: 'var(--success-adaptive)' }}>
                      Utilidad: {formatCOP(profit)}
                    </span>
                  </div>
                )}

                <div
                  className="flex justify-end gap-2 pt-2 border-t"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <button
                    type="button"
                    onClick={() => openReceipt(s)}
                    className="inline-flex items-center gap-1.5 text-[#0066ff] px-3.5 py-2 min-h-[38px] border border-[#0066ff]/30 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    <i className="fa-solid fa-receipt" aria-hidden="true" /> Recibo / Etiqueta
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(s)}
                      className="px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold bg-[#dc2626]/10 cursor-pointer"
                      style={{ color: 'var(--alert-adaptive)' }}
                    >
                      <i className="fa-solid fa-trash-can" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cancel Sale with Optional Stock Return Modal */}
      <AccessibleModal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        titleId="cancel-sale-title"
        maxWidth="max-w-[440px]"
      >
        {cancelTarget && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-2xl bg-red-500/12 text-[#dc2626]">
              <i className="fa-solid fa-triangle-exclamation" />
            </div>
            <h3 id="cancel-sale-title" className="text-lg font-extrabold m-0">
              ¿Anular esta venta?
            </h3>
            <p className="text-sm m-0" style={{ color: 'var(--text-muted)' }}>
              Total: <b>{formatCOP(cancelTarget.total)}</b> ·{' '}
              {(cancelTarget.ticketInfo || []).map((t) => t.desc).join(', ')}
            </p>
            <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
              Puedes elegir si deseas reintegrar al inventario las esencias, alcohol y frascos
              descontados en esta venta.
            </p>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => handleConfirmCancel(true)}
                className="sc-btn-primary w-full py-2.5 min-h-[42px] text-sm"
              >
                <i className="fa-solid fa-rotate-left" /> Anular y Devolver Stock a Bodega
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => handleConfirmCancel(false)}
                className="w-full py-2.5 min-h-[42px] rounded-xl font-bold text-sm text-white bg-[#dc2626] hover:opacity-90 cursor-pointer"
              >
                Solo Anular Registro (Sin devolver stock)
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="sc-btn-secondary w-full py-2.5 min-h-[42px] text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </AccessibleModal>
    </div>
  );
}
