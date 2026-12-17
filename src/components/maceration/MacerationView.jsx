import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP, formatDateOnly } from '../../utils/formatters';
import MacerationModal from '../modals/MacerationModal';
import FilterSelect from '../common/FilterSelect';

export default function MacerationView() {
  const { macerationBatches, nowMs, deleteMacerationBatch, setSelectedPosFormulaId } = useData();
  const { isAdmin } = useAuth();
  const { confirm } = useConfirm();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'aging' | 'ready' | 'finished'
  const [modalOpen, setModalOpen] = useState(false);

  const enrichedBatches = useMemo(() => {
    return macerationBatches.map((b) => {
      const startMs = new Date(b.startDate || b.createdAt || nowMs).getTime();
      const readyMs = new Date(b.readyDate || nowMs).getTime();
      const totalSpan = Math.max(1, readyMs - startMs);
      const elapsed = Math.max(0, nowMs - startMs);
      const progressPct = Math.min(100, Math.round((elapsed / totalSpan) * 100));
      const daysLeft = Math.max(0, Math.ceil((readyMs - nowMs) / (1000 * 60 * 60 * 24)));
      const remMl = Math.max(0, Number(b.remainingMl || 0));
      const isFinished = b.status === 'finished' || remMl <= 0;
      const isReady = !isFinished && daysLeft === 0;
      const stateKey = isFinished ? 'finished' : isReady ? 'ready' : 'aging';
      return { ...b, progressPct, daysLeft, remMl, isFinished, isReady, stateKey };
    });
  }, [macerationBatches, nowMs]);

  const filteredBatches = useMemo(() => {
    if (statusFilter === 'all') return enrichedBatches;
    return enrichedBatches.filter((b) => b.stateKey === statusFilter);
  }, [enrichedBatches, statusFilter]);

  const handleDelete = async (batch) => {
    const ok = await confirm({
      title: `¿Eliminar lote ${batch.batchCode}?`,
      text: 'Se borrará el registro del tanque de maceración.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) await deleteMacerationBatch(batch.fbId);
  };

  return (
    <div className="animate-fadeIn space-y-5">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-hourglass-half text-[#0066ff]" aria-hidden="true" /> Lotes &
            Control de Maceración
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Pre-mezclas en reposo, conteo regresivo de maduración y despacho directo en POS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="sc-btn-primary px-5 py-2.5 min-h-[42px] text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-plus" /> Nuevo Lote Macerado
        </button>
      </div>

      {/* Status Classifier */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <FilterSelect
          value={statusFilter}
          onChange={setStatusFilter}
          ariaLabel="Filtrar lotes por estado"
          icon="fa-filter"
          className="w-full sm:w-[260px]"
          options={[
            { value: 'all', label: `Todos los Lotes (${enrichedBatches.length})` },
            {
              value: 'aging',
              label: `En Reposo (${enrichedBatches.filter((b) => b.stateKey === 'aging').length})`,
            },
            {
              value: 'ready',
              label: `Listos para Venta (${
                enrichedBatches.filter((b) => b.stateKey === 'ready').length
              })`,
            },
            {
              value: 'finished',
              label: `Agotados (${
                enrichedBatches.filter((b) => b.stateKey === 'finished').length
              })`,
            },
          ]}
        />
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          Mostrando {filteredBatches.length} lote(s)
        </span>
      </div>

      {filteredBatches.length === 0 ? (
        <div className="sc-card p-12 text-center" style={{ color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-flask text-3xl block mb-2.5" />
          No hay lotes de maceración en esta categoría.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBatches.map((b) => {
            const volPct =
              b.totalMl > 0 ? Math.min(100, Math.round((b.remMl / b.totalMl) * 100)) : 0;

            return (
              <div key={b.fbId} className="sc-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[#0066ff] block">
                        #{b.batchCode} · {b.concentration}
                      </span>
                      <h3 className="text-lg font-extrabold m-0">{b.formulaName}</h3>
                    </div>

                    {b.stateKey === 'finished' ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700">
                        Agotado
                      </span>
                    ) : b.stateKey === 'ready' ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#dcfce7] text-[#166534] border border-[#bbf7d0]">
                        ✓ Listo para Venta
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600">
                        Faltan {b.daysLeft}d
                      </span>
                    )}
                  </div>

                  {/* Maturation Progress */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span style={{ color: 'var(--text-muted)' }}>Maduración</span>
                      <span>
                        {b.progressPct}% (Meta: {formatDateOnly(b.readyDate)})
                      </span>
                    </div>
                    <div
                      className="h-2 rounded-full overflow-hidden"
                      style={{ background: 'var(--bg-kpi-gray)' }}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          b.isReady ? 'bg-[#0f9d58]' : 'bg-[#0066ff]'
                        }`}
                        style={{ width: `${b.progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Remaining Volume */}
                  <div
                    className="p-3 rounded-xl border text-xs space-y-1"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-glass)',
                    }}
                  >
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--text-muted)' }}>Disponible en tanque:</span>
                      <b className="font-mono">
                        {Math.round(b.remMl)} / {b.totalMl} ml ({volPct}%)
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--text-muted)' }}>Costo por ml:</span>
                      <b className="font-mono">{formatCOP(b.costPerMl)} / ml</b>
                    </div>
                    {b.notes && (
                      <div className="pt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Nota: {b.notes}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
                  <button
                    type="button"
                    disabled={b.isFinished}
                    onClick={() => {
                      setSelectedPosFormulaId(b.formulaId);
                      navigate('/sales');
                    }}
                    className="sc-btn-primary flex-1 py-2 min-h-[40px] text-xs"
                  >
                    <i className="fa-solid fa-flask" /> Despachar en POS
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(b)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-[#dc2626]/10 cursor-pointer"
                      style={{ color: 'var(--alert-adaptive)' }}
                    >
                      <i className="fa-solid fa-trash" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MacerationModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}

