import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP } from '../../utils/formatters';
import AccessibleModal from '../common/AccessibleModal';

function MaterialModalContent({ material, onClose }) {
  const { saveMaterial } = useData();
  const { showAlert } = useConfirm();

  const [name, setName] = useState(() => material?.name || '');
  const [type, setType] = useState(() => material?.type || 'esencia');
  const [capacity, setCapacity] = useState(() =>
    material?.capacity ? String(material.capacity) : ''
  );
  const [unit, setUnit] = useState(() => material?.unit || 'ml');
  const [stock, setStock] = useState(() =>
    material?.stock !== undefined ? String(material.stock) : ''
  );
  const [totalCost, setTotalCost] = useState(() =>
    material ? String(Math.round((material.cost || 0) * (material.stock || 0))) : ''
  );
  const [retailPrice, setRetailPrice] = useState(() =>
    material?.retailPrice ? String(material.retailPrice) : ''
  );
  const [minStock, setMinStock] = useState(() =>
    material?.minStock ? String(material.minStock) : ''
  );
  const [supplier, setSupplier] = useState(() => material?.supplier || '');
  const [lotCode, setLotCode] = useState(() => material?.lotCode || '');
  const [saving, setSaving] = useState(false);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (['esencia', 'alcohol', 'fijador', 'agua'].includes(nextType)) {
      setUnit('ml');
    } else if (['frasco', 'tapa', 'empaque'].includes(nextType)) {
      setUnit('pz');
    }
  };

  const numStock = parseFloat(stock) || 0;
  const numTotalCost = parseFloat(totalCost) || 0;
  const unitCostDisplay = numStock > 0 ? `${formatCOP(numTotalCost / numStock)} / ${unit}` : '$0';
  const showCapacity = type === 'frasco' || type === 'tapa';
  const showRetailPrice = type === 'frasco';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name: name.trim(),
      type,
      unit,
      stock: numStock,
      cost: numStock > 0 ? numTotalCost / numStock : 0,
      minStock: minStock !== '' ? parseFloat(minStock) || 0 : null,
      supplier: supplier.trim(),
      lotCode: lotCode.trim(),
    };
    if (showCapacity) {
      payload.capacity = parseInt(capacity, 10) || 0;
    }
    if (showRetailPrice && retailPrice !== '') {
      payload.retailPrice = parseFloat(retailPrice) || 0;
    }

    try {
      const result = await saveMaterial(payload, material?.fbId || null);
      onClose();
      await showAlert({
        icon: 'success',
        title: result === 'updated' ? 'Insumo Actualizado' : 'Nuevo Lote Ingresado',
      });
    } catch (err) {
      console.error(err);
      await showAlert({
        icon: 'error',
        title: 'Error',
        text: 'Error al comunicarse con la BD',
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
            <i className={`fa-solid ${material ? 'fa-pen-to-square' : 'fa-cubes-stacked'}`} />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-material-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              {material ? 'Editar Insumo' : 'Ingresar Insumo al Laboratorio'}
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Control de materia prima, alerta mínima, lote y costo unitario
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="rm-name"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Nombre Comercial / Componente
              </label>
              <input
                id="rm-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Alcohol de Cereal 96°"
                className="sc-input text-sm font-medium"
              />
            </div>

            <div>
              <label
                htmlFor="rm-type"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Función en Laboratorio
              </label>
              <div className="relative">
                <select
                  id="rm-type"
                  required
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className="sc-select appearance-none text-sm font-medium"
                >
                  <option value="esencia">✨ Esencia Pura</option>
                  <option value="alcohol">💧 Alcohol / Base</option>
                  <option value="fijador">🔬 Fijador (Glicerina, Musk)</option>
                  <option value="agua">🧊 Agua Destilada</option>
                  <option value="frasco">🏺 Frasco / Envase Lujo</option>
                  <option value="tapa">🔩 Válvula de atomizador</option>
                  <option value="empaque">📦 Caja / Etiqueta</option>
                </select>
                <i
                  aria-hidden="true"
                  className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
            </div>
          </div>

          {showCapacity && (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-2xl border"
              style={{
                backgroundColor: 'var(--input-bg)',
                borderColor: 'var(--border-glass)',
              }}
            >
              <div>
                <label
                  htmlFor="rm-capacity"
                  className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Capacidad del Envase (ml)
                </label>
                <input
                  id="rm-capacity"
                  type="number"
                  min="1"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="Ej. 100"
                  className="sc-input text-sm font-medium"
                />
              </div>

              {showRetailPrice && (
                <div>
                  <label
                    htmlFor="rm-retail-price"
                    className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    P.V.P Sugerido en POS (Opcional)
                  </label>
                  <input
                    id="rm-retail-price"
                    type="number"
                    step="100"
                    min="0"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    placeholder="Ej. 35000"
                    className="sc-input text-sm font-medium"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="rm-unit"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Unidad (UCM)
              </label>
              <div className="relative">
                <select
                  id="rm-unit"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="sc-select appearance-none text-sm font-medium"
                >
                  <option value="ml">Mililitros (ml)</option>
                  <option value="pz">Piezas (pz)</option>
                  <option value="gr">Gramos (gr)</option>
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
                htmlFor="rm-stock"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Stock ({unit})
              </label>
              <input
                id="rm-stock"
                type="number"
                step="any"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="Ej. 1000"
                className="sc-input text-sm font-semibold"
              />
            </div>

            <div>
              <label
                htmlFor="rm-total-cost"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Precio Total M.P ($)
              </label>
              <input
                id="rm-total-cost"
                type="number"
                step="1"
                min="0"
                required
                value={totalCost}
                onChange={(e) => setTotalCost(e.target.value)}
                placeholder="Ej. 150000"
                className="sc-input text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="rm-min-stock"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Alerta Stock Mínimo ({unit})
              </label>
              <input
                id="rm-min-stock"
                type="number"
                min="1"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                placeholder={unit === 'ml' ? 'Default: 250' : 'Default: 20'}
                className="sc-input text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="rm-supplier"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Proveedor (Opcional)
              </label>
              <input
                id="rm-supplier"
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Ej. Casa Aromática"
                className="sc-input text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="rm-lot"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Código de Lote
              </label>
              <input
                id="rm-lot"
                type="text"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="Ej. LOT-2026A"
                className="sc-input text-sm"
              />
            </div>
          </div>

          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#0066ff]/12 text-[#0066ff] inline-flex items-center justify-center text-xs shrink-0">
                <i className="fa-solid fa-calculator" aria-hidden="true" />
              </span>
              <div>
                <span
                  className="block text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Costo Unitario Base Calculado
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Total pagado al proveedor dividido entre el lote
                </span>
              </div>
            </div>
            <span className="text-lg font-extrabold font-mono text-[#0066ff] sm:text-right">
              {unitCostDisplay}
            </span>
          </div>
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
            disabled={saving}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Guardando...
              </>
            ) : material ? (
              <>
                <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Guardar Cambios
              </>
            ) : (
              <>
                <i className="fa-solid fa-database" aria-hidden="true" /> Registrar en Base de Datos
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}

export default function MaterialModal({ open, material, onClose }) {
  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="modal-material-title"
      maxWidth="max-w-[640px]"
    >
      {open && (
        <MaterialModalContent
          key={material?.fbId || 'new'}
          material={material}
          onClose={onClose}
        />
      )}
    </AccessibleModal>
  );
}
