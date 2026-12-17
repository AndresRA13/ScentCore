import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP } from '../../utils/formatters';
import AccessibleModal from '../common/AccessibleModal';

function RestockModalContent({ material, onClose }) {
  const { restockMaterial } = useData();
  const { showAlert } = useConfirm();

  const [amount, setAmount] = useState('');
  const [cost, setCost] = useState('');
  const [lotCode, setLotCode] = useState('');
  const [saving, setSaving] = useState(false);

  const currentStock = parseFloat(material.stock || 0);
  const currentCost = parseFloat(material.cost || 0);
  const addQty = parseFloat(amount) || 0;
  const batchCost = parseFloat(cost) || 0;
  const projectedStock = currentStock + addQty;
  const projectedAvgCost =
    projectedStock > 0 && addQty > 0
      ? (currentStock * currentCost + batchCost) / projectedStock
      : currentCost;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (addQty <= 0) return;

    setSaving(true);
    try {
      await restockMaterial(material.fbId, addQty, batchCost, lotCode.trim());
      onClose();
      await showAlert({
        icon: 'success',
        title: 'Inventario Reabastecido',
        text: `Se sumaron +${addQty} ${material.unit} a ${material.name}.`,
      });
    } catch (err) {
      console.error(err);
      await showAlert({
        icon: 'error',
        title: 'Error al Reabastecer',
        text: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="flex justify-between items-center px-5 sm:px-6 py-4 border-b shrink-0"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-glass)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl bg-[#0066ff]/10 text-[#0066ff] flex items-center justify-center text-base shrink-0 border border-[#0066ff]/20"
            aria-hidden="true"
          >
            <i className="fa-solid fa-boxes-packing" />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-restock-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              Reabastecer Inventario
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Entrada de nuevo lote y costo promedio ponderado
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="sc-icon-btn w-9! h-9! ml-2"
        >
          <i className="fa-solid fa-xmark" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
            }}
          >
            <div className="min-w-0">
              <span
                className="block text-[10px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Insumo Seleccionado
              </span>
              <b className="text-sm block truncate" style={{ color: 'var(--text-main)' }}>
                {material.name}
              </b>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#0066ff]/12 text-[#0066ff] border border-[#0066ff]/20 shrink-0">
              Stock: {Math.round(currentStock)} {material.unit}
            </span>
          </div>

          <div>
            <label
              htmlFor="restock-amount"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Cantidad a Sumar ({material.unit})
            </label>
            <input
              id="restock-amount"
              type="number"
              step="any"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Ej. 500"
              className="sc-input text-lg font-extrabold"
            />
          </div>

          <div className="flex gap-2">
            {[100, 500, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="flex-1 py-2 min-h-[40px] rounded-xl text-sm font-bold text-[#0066ff] border cursor-pointer hover:bg-[#0066ff]/10 transition-colors"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  borderColor: 'var(--border-control)',
                }}
              >
                +{preset}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="restock-cost"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Costo del Nuevo Lote ($)
              </label>
              <input
                id="restock-cost"
                type="number"
                step="1"
                min="0"
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="Ej. 45000"
                className="sc-input text-sm font-semibold"
              />
            </div>

            <div>
              <label
                htmlFor="restock-lot"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Código Lote (Opcional)
              </label>
              <input
                id="restock-lot"
                type="text"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="Ej. L-2026-12"
                className="sc-input text-sm"
              />
            </div>
          </div>

          {addQty > 0 && (
            <div
              className="p-3.5 rounded-2xl border text-xs space-y-1.5"
              style={{
                backgroundColor: 'var(--input-bg)',
                borderColor: 'var(--border-glass)',
              }}
            >
              <div className="flex justify-between items-center">
                <span style={{ color: 'var(--text-muted)' }}>Nuevo stock proyectado:</span>
                <b className="text-[#0066ff] text-sm">
                  {Math.round(projectedStock)} {material.unit}
                </b>
              </div>
              <div className="flex justify-between items-center">
                <span style={{ color: 'var(--text-muted)' }}>Costo promedio ponderado:</span>
                <b className="font-mono">
                  {formatCOP(projectedAvgCost)} / {material.unit}
                </b>
              </div>
            </div>
          )}
        </div>

        <div
          className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-2.5 sm:gap-3 px-5 sm:px-6 py-4 border-t shrink-0"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'var(--border-glass)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="sc-btn-secondary px-5 py-2.5 min-h-[42px] text-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || addQty <= 0}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Procesando...
              </>
            ) : (
              <>
                <i className="fa-solid fa-plus-circle" aria-hidden="true" /> Confirmar Entrada
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}

export default function RestockModal({ open, material, onClose }) {
  return (
    <AccessibleModal
      open={Boolean(open && material)}
      onClose={onClose}
      titleId="modal-restock-title"
      maxWidth="max-w-[470px]"
    >
      {open && material && (
        <RestockModalContent key={material.fbId} material={material} onClose={onClose} />
      )}
    </AccessibleModal>
  );
}
