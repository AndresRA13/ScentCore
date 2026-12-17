import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import AccessibleModal from '../common/AccessibleModal';

function StockMovementModalContent({ material, onClose }) {
  const { adjustMaterialStock } = useData();
  const { showAlert } = useConfirm();

  const [movementType, setMovementType] = useState('muestra'); // 'muestra' | 'merma' | 'ajuste_pos' | 'ajuste_neg'
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const currentStock = Number(material.stock || 0);
  const numQty = parseFloat(qty) || 0;
  const isDeduction = movementType !== 'ajuste_pos';
  const delta = isDeduction ? -numQty : numQty;
  const projected = Math.max(0, currentStock + delta);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (numQty <= 0) return;
    setSaving(true);
    try {
      await adjustMaterialStock(
        material.fbId,
        delta,
        movementType,
        reason.trim() ||
          (movementType === 'muestra'
            ? 'Muestra / Tester de mostrador'
            : movementType === 'merma'
            ? 'Merma o derrame de laboratorio'
            : 'Ajuste físico de inventario')
      );
      onClose();
      await showAlert({
        icon: 'success',
        title: 'Movimiento Registrado',
        text: `Stock actualizado a ${Math.round(projected)} ${material.unit}.`,
      });
    } catch (err) {
      console.error(err);
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="flex justify-between items-center px-5 sm:px-6 py-4 border-b shrink-0"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 flex items-center justify-center text-base shrink-0 border border-amber-500/25">
            <i className="fa-solid fa-sliders" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-movement-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              Registrar Merma, Muestra o Ajuste
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Control auditable de Kardex en bodega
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
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <b className="text-sm truncate">{material.name}</b>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#0066ff]/12 text-[#0066ff] shrink-0">
              Actual: {Math.round(currentStock)} {material.unit}
            </span>
          </div>

          <div>
            <label
              htmlFor="mov-type"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Tipo de Movimiento
            </label>
            <div className="relative">
              <select
                id="mov-type"
                value={movementType}
                onChange={(e) => setMovementType(e.target.value)}
                className="sc-select appearance-none text-sm font-semibold"
              >
                <option value="muestra">🧪 Muestra / Tester de Mostrador (-)</option>
                <option value="merma">💧 Merma / Derrame / Daño (-)</option>
                <option value="ajuste_neg">📉 Ajuste Negativo de Conteo (-)</option>
                <option value="ajuste_pos">📈 Ajuste Positivo de Conteo (+)</option>
              </select>
              <i
                aria-hidden="true"
                className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="mov-qty"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Cantidad ({material.unit})
            </label>
            <input
              id="mov-qty"
              type="number"
              step="any"
              min="0.1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder={`Ej. ${material.unit === 'ml' ? '10' : '1'}`}
              className="sc-input text-base font-bold"
            />
          </div>

          <div>
            <label
              htmlFor="mov-reason"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Motivo / Observación
            </label>
            <input
              id="mov-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Tester 10ml para mostrador principal"
              className="sc-input text-sm"
            />
          </div>

          {numQty > 0 && (
            <div
              className="flex justify-between items-center p-3.5 rounded-2xl border text-xs"
              style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <span style={{ color: 'var(--text-muted)' }}>Stock resultante:</span>
              <b className={`text-sm ${isDeduction ? 'text-amber-600' : 'text-[#0f9d58]'}`}>
                {Math.round(projected)} {material.unit}
              </b>
            </div>
          )}
        </div>

        <div
          className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-2.5 sm:gap-3 px-5 sm:px-6 py-4 border-t shrink-0"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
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
            disabled={saving || numQty <= 0}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Guardar Movimiento'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function StockMovementModal({ open, material, onClose }) {
  return (
    <AccessibleModal
      open={Boolean(open && material)}
      onClose={onClose}
      titleId="modal-movement-title"
      maxWidth="max-w-[470px]"
    >
      {open && material && (
        <StockMovementModalContent key={material.fbId} material={material} onClose={onClose} />
      )}
    </AccessibleModal>
  );
}

