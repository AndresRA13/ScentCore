import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useConfirm } from '../../context/ConfirmContext';
import {
  formatCOP,
  formatShortDate,
  getDefaultMinStock,
  isMaterialLowStock,
} from '../../utils/formatters';
import { downloadCSV } from '../../utils/csvExport';
import MaterialModal from '../modals/MaterialModal';
import RestockModal from '../modals/RestockModal';
import StockMovementModal from '../modals/StockMovementModal';

const TYPE_ICONS = {
  esencia: '✨',
  alcohol: '💧',
  fijador: '🔬',
  agua: '🧊',
  frasco: '🏺',
  tapa: '🔩',
  empaque: '📦',
};

const CATEGORY_TABS = [
  { id: 'all', label: 'Todos los Insumos', icon: 'fa-layer-group' },
  { id: 'esencia', label: 'Esencias Puras', icon: 'fa-flask' },
  { id: 'alcohol', label: 'Alcohol / Bases', icon: 'fa-droplet' },
  { id: 'fijador', label: 'Fijadores', icon: 'fa-vial' },
  { id: 'frasco', label: 'Envases / Frascos', icon: 'fa-box' },
  { id: 'tapa', label: 'Válvulas y Tapas', icon: 'fa-gears' },
  { id: 'empaque', label: 'Cajas y Empaques', icon: 'fa-cubes' },
];

const MOVEMENT_BADGE = {
  entrada: { label: 'Entrada', cls: 'bg-[#dcfce7] text-[#166534]' },
  venta: { label: 'Venta POS', cls: 'bg-[#0066ff]/12 text-[#0066ff]' },
  muestra: { label: 'Muestra / Tester', cls: 'bg-amber-500/15 text-amber-600' },
  merma: { label: 'Merma', cls: 'bg-[#fee2e2] text-[#991b1b]' },
  maceracion: { label: 'Maceración', cls: 'bg-purple-500/15 text-purple-600' },
  anulacion: { label: 'Reintegro', cls: 'bg-emerald-500/15 text-emerald-600' },
  ajuste_pos: { label: 'Ajuste (+)', cls: 'bg-[#dcfce7] text-[#166534]' },
  ajuste_neg: { label: 'Ajuste (-)', cls: 'bg-[#fee2e2] text-[#991b1b]' },
};

export default function RawMaterialsView() {
  const { rawMaterials, stockMovements, deleteMaterial, globalSearch, setGlobalSearch } =
    useData();
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const { confirm } = useConfirm();

  const [viewTab, setViewTab] = useState('inventory'); // 'inventory' | 'kardex'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [movementTarget, setMovementTarget] = useState(null);

  const effectiveSearch = localSearch || globalSearch;

  const countsByCategory = useMemo(() => {
    const counts = { all: rawMaterials.length };
    rawMaterials.forEach((r) => {
      counts[r.type] = (counts[r.type] || 0) + 1;
    });
    return counts;
  }, [rawMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    return rawMaterials.filter((r) => {
      const safeName = (r.name || 'Desconocido').toLowerCase();
      const lot = (r.lotCode || '').toLowerCase();
      const sup = (r.supplier || '').toLowerCase();
      const matchesCat = categoryFilter === 'all' || r.type === categoryFilter;
      const matchesSearch = !q || safeName.includes(q) || lot.includes(q) || sup.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [rawMaterials, categoryFilter, effectiveSearch]);

  const filteredMovements = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    if (!q) return stockMovements;
    return stockMovements.filter(
      (m) =>
        (m.materialName || '').toLowerCase().includes(q) ||
        (m.reason || '').toLowerCase().includes(q) ||
        (m.type || '').toLowerCase().includes(q)
    );
  }, [stockMovements, effectiveSearch]);

  const handleDelete = async (fbId) => {
    const ok = await confirm({
      title: '¿Extraer del sistema?',
      text: 'Acción irreversible en Producción.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) {
      await deleteMaterial(fbId);
    }
  };

  const handleExportCSV = () => {
    if (viewTab === 'kardex') {
      downloadCSV(
        `scentcore_kardex_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Fecha', 'Tipo', 'Insumo', 'Cantidad', 'Unidad', 'Motivo', 'Usuario'],
        filteredMovements.map((m) => [
          formatShortDate(m.timestamp),
          m.type,
          m.materialName,
          m.delta,
          m.unit,
          m.reason,
          m.userEmail,
        ])
      );
      return;
    }

    downloadCSV(
      `scentcore_inventario_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Clasificación', 'Nombre', 'Stock', 'Unidad', 'Mínimo Alerta', 'Costo Unitario', 'Proveedor', 'Lote'],
      filteredMaterials.map((r) => [
        r.type,
        r.name,
        Math.round(Number(r.stock || 0) * 100) / 100,
        r.unit,
        getDefaultMinStock(r),
        Math.round(Number(r.cost || 0)),
        r.supplier || '',
        r.lotCode || '',
      ])
    );
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0">
            Bodega de Materia Prima
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Insumos químicos, lotes, stock mínimo, mermas, muestras y Kardex auditable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm"
          >
            <i className="fa-solid fa-file-csv text-[#0066ff]" aria-hidden="true" /> Exportar CSV
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingMaterial(null);
                setMaterialModalOpen(true);
              }}
              className="sc-btn-primary px-5 py-2.5 min-h-[42px] text-sm"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" /> Ingresar Lote
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Inventario vs Kardex */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div
          className="inline-flex p-1 rounded-xl border gap-1"
          style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
        >
          <button
            type="button"
            onClick={() => setViewTab('inventory')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              viewTab === 'inventory'
                ? 'bg-[#0a0a0a] text-white'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <i className="fa-solid fa-cubes-stacked mr-1.5" /> Inventario ({rawMaterials.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('kardex')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              viewTab === 'kardex'
                ? 'bg-[#0066ff] text-white'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <i className="fa-solid fa-clock-rotate-left mr-1.5" /> Kardex / Movimientos (
            {stockMovements.length})
          </button>
        </div>
      </div>

      {viewTab === 'inventory' && (
        <div className="flex gap-2 flex-wrap" role="group" aria-label="Filtrar por categoría">
          {CATEGORY_TABS.map((tab) => {
            const count = countsByCategory[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={categoryFilter === tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`sc-tab-btn ${categoryFilter === tab.id ? 'active' : ''}`}
              >
                <i className={`fa-solid ${tab.icon}`} aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="opacity-70 text-[11px]">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search Box */}
      <div
        className="flex items-center rounded-xl px-3.5 border focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15"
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
          aria-label="Buscar en inventario o movimientos"
          placeholder={
            viewTab === 'kardex'
              ? 'Buscar por insumo, tipo o motivo...'
              : 'Buscar compuesto, lote o proveedor...'
          }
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
            aria-label="Limpiar búsqueda"
            className="p-2 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        )}
      </div>

      {viewTab === 'inventory' ? (
        <>
          {/* Desktop / Tablet Inventory Table */}
          <div className="hidden md:block sc-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 min-w-[780px]">
                <thead>
                  <tr
                    className="text-left text-[11px] font-bold uppercase tracking-wider"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                      color: isDark ? '#a1a7b3' : '#4b5563',
                    }}
                  >
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Clasificación
                    </th>
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Nombre / Lote
                    </th>
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Inventario
                    </th>
                    <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                      Costo Base
                    </th>
                    {isAdmin && (
                      <th
                        className="py-3 px-4 text-right border-b"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        Gestión
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 5 : 4}
                        className="text-center py-10 text-sm"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <i className="fa-solid fa-box-open text-2xl block mb-2" />
                        No hay insumos que coincidan con la categoría elegida.
                      </td>
                    </tr>
                  ) : (
                    filteredMaterials.map((r) => {
                      const stockVal = parseFloat(r.stock || 0);
                      const isLow = isMaterialLowStock(r);
                      const minReq = getDefaultMinStock(r);
                      const maxCap =
                        r.unit === 'ml' ? Math.max(1000, stockVal) : Math.max(100, stockVal);
                      const pct = Math.min(100, Math.round((stockVal / maxCap) * 100));
                      const barColor =
                        pct <= 20 ? '#dc2626' : pct <= 50 ? '#0033a0' : '#0066ff';

                      return (
                        <tr
                          key={r.fbId}
                          className="hover:bg-[var(--hover-bg)] transition-colors text-sm"
                        >
                          <td
                            className="py-3.5 px-4 border-b"
                            style={{ borderColor: 'var(--border-glass)' }}
                          >
                            <span
                              className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border"
                              style={{
                                background: 'var(--input-bg)',
                                borderColor: 'var(--border-glass)',
                              }}
                            >
                              {TYPE_ICONS[r.type] || ''} {(r.type || '').toUpperCase()}
                            </span>
                          </td>

                          <td
                            className="py-3.5 px-4 border-b font-medium"
                            style={{ borderColor: 'var(--border-glass)' }}
                          >
                            <div className="flex items-center flex-wrap gap-1.5">
                              <span>{r.name || 'Desconocido'}</span>
                              {r.capacity ? (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20">
                                  {r.capacity} ml
                                </span>
                              ) : null}
                            </div>
                            {(r.lotCode || r.supplier) && (
                              <span
                                className="text-[11px] block mt-0.5"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {r.lotCode ? `Lote: ${r.lotCode}` : ''}
                                {r.lotCode && r.supplier ? ' · ' : ''}
                                {r.supplier || ''}
                              </span>
                            )}
                          </td>

                          <td
                            className="py-3.5 px-4 border-b min-w-[190px]"
                            style={{ borderColor: 'var(--border-glass)' }}
                          >
                            <div className="flex justify-between items-center">
                              <span
                                className="font-bold text-[15px]"
                                style={isLow ? { color: 'var(--alert-adaptive)' } : undefined}
                              >
                                {Math.round(stockVal)}{' '}
                                <small
                                  className="font-normal"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {r.unit || ''}
                                </small>
                              </span>
                              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                Mín: {minReq}
                              </span>
                            </div>
                            <div
                              className="w-full h-1.5 rounded-full overflow-hidden mt-1.5"
                              style={{
                                background: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb',
                              }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ width: `${pct}%`, backgroundColor: barColor }}
                              />
                            </div>
                          </td>

                          <td
                            className="py-3.5 px-4 border-b font-mono text-xs"
                            style={{
                              color: 'var(--text-muted)',
                              borderColor: 'var(--border-glass)',
                            }}
                          >
                            {formatCOP(r.cost || 0)} / {r.unit || ''}
                          </td>

                          {isAdmin && (
                            <td
                              className="py-3.5 px-4 border-b text-right whitespace-nowrap"
                              style={{ borderColor: 'var(--border-glass)' }}
                            >
                              <button
                                type="button"
                                onClick={() => setRestockTarget(r)}
                                title="Reabastecer Lote Rápido"
                                aria-label={`Reabastecer ${r.name}`}
                                className="p-2 rounded-lg text-[#0066ff] hover:bg-[var(--hover-bg)] cursor-pointer"
                              >
                                <i className="fa-solid fa-plus-circle" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setMovementTarget(r)}
                                title="Merma, Muestra o Ajuste"
                                aria-label={`Registrar movimiento en ${r.name}`}
                                className="p-2 rounded-lg text-amber-600 hover:bg-amber-500/10 cursor-pointer ml-1"
                              >
                                <i className="fa-solid fa-sliders" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMaterial(r);
                                  setMaterialModalOpen(true);
                                }}
                                title="Editar"
                                aria-label={`Editar ${r.name}`}
                                className="p-2 rounded-lg text-[#0066ff] hover:bg-[var(--hover-bg)] cursor-pointer ml-1"
                              >
                                <i className="fa-solid fa-pen" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(r.fbId)}
                                title="Borrar"
                                aria-label={`Eliminar ${r.name}`}
                                className="p-2 rounded-lg hover:bg-[#dc2626]/10 cursor-pointer ml-1"
                                style={{ color: 'var(--alert-adaptive)' }}
                              >
                                <i className="fa-solid fa-trash" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards View */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredMaterials.map((r) => {
              const stockVal = parseFloat(r.stock || 0);
              const isLow = isMaterialLowStock(r);
              return (
                <div key={r.fbId} className="sc-card p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 border mb-1"
                        style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                      >
                        {TYPE_ICONS[r.type] || ''} {(r.type || '').toUpperCase()}
                      </span>
                      <h4 className="text-base font-bold m-0 truncate">{r.name}</h4>
                    </div>
                    <span
                      className="font-bold text-sm shrink-0"
                      style={isLow ? { color: 'var(--alert-adaptive)' } : undefined}
                    >
                      {Math.round(stockVal)} {r.unit}
                    </span>
                  </div>

                  {isAdmin && (
                    <div
                      className="flex flex-wrap justify-end gap-2 pt-2 border-t"
                      style={{ borderColor: 'var(--border-glass)' }}
                    >
                      <button
                        type="button"
                        onClick={() => setRestockTarget(r)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0066ff]/10 text-[#0066ff] cursor-pointer"
                      >
                        + Lote
                      </button>
                      <button
                        type="button"
                        onClick={() => setMovementTarget(r)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/12 text-amber-600 cursor-pointer"
                      >
                        Ajuste
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMaterial(r);
                          setMaterialModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.fbId)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#dc2626]/10 cursor-pointer"
                        style={{ color: 'var(--alert-adaptive)' }}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Kardex / Stock Movements View */
        <div className="sc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 min-w-[680px]">
              <thead>
                <tr
                  className="text-left text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                    color: isDark ? '#a1a7b3' : '#4b5563',
                  }}
                >
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Fecha
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Tipo
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Insumo
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Movimiento
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Motivo
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-sm" style={{ color: 'var(--text-muted)' }}>
                      Aún no hay movimientos registrados en el Kardex.
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => {
                    const badge = MOVEMENT_BADGE[m.type] || {
                      label: m.type,
                      cls: 'bg-gray-200 text-gray-800',
                    };
                    const isPos = Number(m.delta) >= 0;
                    return (
                      <tr key={m.fbId} className="hover:bg-[var(--hover-bg)] text-sm">
                        <td className="py-3 px-4 border-b font-mono text-xs whitespace-nowrap" style={{ borderColor: 'var(--border-glass)' }}>
                          {formatShortDate(m.timestamp)}
                        </td>
                        <td className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 border-b font-semibold" style={{ borderColor: 'var(--border-glass)' }}>
                          {m.materialName}
                        </td>
                        <td
                          className="py-3 px-4 border-b font-mono font-bold whitespace-nowrap"
                          style={{
                            borderColor: 'var(--border-glass)',
                            color: isPos ? 'var(--success-adaptive)' : 'var(--alert-adaptive)',
                          }}
                        >
                          {isPos ? '+' : ''}
                          {Number(m.delta).toFixed(1)} {m.unit}
                        </td>
                        <td className="py-3 px-4 border-b text-xs" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-glass)' }}>
                          {m.reason}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <MaterialModal
        open={materialModalOpen}
        material={editingMaterial}
        onClose={() => setMaterialModalOpen(false)}
      />

      <RestockModal
        open={Boolean(restockTarget)}
        material={restockTarget}
        onClose={() => setRestockTarget(null)}
      />

      <StockMovementModal
        open={Boolean(movementTarget)}
        material={movementTarget}
        onClose={() => setMovementTarget(null)}
      />
    </div>
  );
}
