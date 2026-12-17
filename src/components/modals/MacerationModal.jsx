import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP, getFormulaEssences } from '../../utils/formatters';
import AccessibleModal from '../common/AccessibleModal';

function MacerationModalContent({ onClose }) {
  const { formulas, rawMaterials, createMacerationBatch } = useData();
  const { settings } = useSettings();
  const { showAlert } = useConfirm();
  const defaultMacDays = Number(settings.defaultMacerationDays) || 30;

  const [formulaId, setFormulaId] = useState('');
  const [totalMl, setTotalMl] = useState('500');
  const [concentration, setConcentration] = useState('70');
  const [additivePct, setAdditivePct] = useState('2');
  const [alcoholId, setAlcoholId] = useState('');
  const [fijadorId, setFijadorId] = useState('');
  const [batchCode, setBatchCode] = useState(
    () => `MAC-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedFormula = useMemo(
    () => formulas.find((f) => f.fbId === formulaId) || null,
    [formulas, formulaId]
  );

  const alcohols = useMemo(
    () => rawMaterials.filter((r) => r.type === 'alcohol'),
    [rawMaterials]
  );
  const fijadores = useMemo(
    () => rawMaterials.filter((r) => r.type === 'fijador'),
    [rawMaterials]
  );

  const activeAlcohol = alcohols.find((a) => a.fbId === alcoholId) || alcohols[0] || null;
  const activeFijador = fijadores.find((f) => f.fbId === fijadorId) || fijadores[0] || null;

  const breakdown = useMemo(() => {
    const volTotal = parseFloat(totalMl) || 0;
    if (!selectedFormula || volTotal <= 0) return null;

    const pctE = parseFloat(concentration) / 100;
    const pctF = parseFloat(additivePct) / 100;
    const pctA = Math.max(0, 1 - (pctE + pctF));

    const volEssenceTotal = volTotal * pctE;
    const volFijador = volTotal * pctF;
    const volAlcohol = volTotal * pctA;

    const formulaEssences = getFormulaEssences(selectedFormula);
    const items = [];
    const deductions = [];
    let costTotal = 0;
    let isPossible = true;

    formulaEssences.forEach((fe) => {
      const mat = rawMaterials.find((r) => r.fbId === fe.essenceId);
      const req = volEssenceTotal * (Number(fe.pct) / 100);
      const ok = mat && Number(mat.stock || 0) >= req;
      if (!ok) isPossible = false;
      const cost = mat ? Number(mat.cost || 0) * req : 0;
      costTotal += cost;
      items.push({ label: mat?.name || 'Esencia faltante', req, unit: 'ml', ok });
      if (mat && req > 0) deductions.push({ fbId: mat.fbId, qty: req });
    });

    if (volAlcohol > 0) {
      const ok = activeAlcohol && Number(activeAlcohol.stock || 0) >= volAlcohol;
      if (!ok) isPossible = false;
      costTotal += activeAlcohol ? Number(activeAlcohol.cost || 0) * volAlcohol : 0;
      items.push({
        label: activeAlcohol?.name || 'Alcohol faltante',
        req: volAlcohol,
        unit: 'ml',
        ok,
      });
      if (activeAlcohol) deductions.push({ fbId: activeAlcohol.fbId, qty: volAlcohol });
    }

    if (volFijador > 0) {
      const ok = activeFijador && Number(activeFijador.stock || 0) >= volFijador;
      if (!ok) isPossible = false;
      costTotal += activeFijador ? Number(activeFijador.cost || 0) * volFijador : 0;
      items.push({
        label: activeFijador?.name || 'Fijador faltante',
        req: volFijador,
        unit: 'ml',
        ok,
      });
      if (activeFijador) deductions.push({ fbId: activeFijador.fbId, qty: volFijador });
    }

    return { items, deductions, costTotal, isPossible, volTotal };
  }, [selectedFormula, totalMl, concentration, additivePct, rawMaterials, activeAlcohol, activeFijador]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!breakdown || !breakdown.isPossible || !selectedFormula) return;
    setSaving(true);
    try {
      await createMacerationBatch({
        formula: selectedFormula,
        totalMl: breakdown.volTotal,
        concentration: `${concentration}%`,
        additivePct: Number(additivePct),
        deductions: breakdown.deductions,
        costTotal: breakdown.costTotal,
        macerationDays: Number(selectedFormula.macerationDays) || defaultMacDays,
        batchCode: batchCode.trim() || 'MAC-01',
        notes: notes.trim(),
      });
      onClose();
      await showAlert({
        icon: 'success',
        title: 'Lote en Maceración Iniciado',
        text: `Se descontaron los insumos y se creó el lote de ${breakdown.volTotal} ml.`,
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
          <div className="w-10 h-10 rounded-xl bg-[#0066ff]/10 text-[#0066ff] flex items-center justify-center text-base shrink-0 border border-[#0066ff]/20">
            <i className="fa-solid fa-hourglass-half" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-maceration-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              Preparar Lote de Maceración
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Pre-mezcla en tanque madre con descuento automático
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
                htmlFor="mac-formula"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Fórmula del Catálogo
              </label>
              <div className="relative">
                <select
                  id="mac-formula"
                  required
                  value={formulaId}
                  onChange={(e) => setFormulaId(e.target.value)}
                  className="sc-select appearance-none text-sm font-medium"
                >
                  <option value="" disabled>
                    -- Selecciona fragancia --
                  </option>
                  {formulas.map((f) => (
                    <option key={f.fbId} value={f.fbId}>
                      {f.name} ({f.macerationDays || defaultMacDays}d)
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

            <div>
              <label
                htmlFor="mac-code"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Código de Lote
              </label>
              <input
                id="mac-code"
                type="text"
                required
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="sc-input text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="mac-vol"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Volumen Total (ml)
              </label>
              <input
                id="mac-vol"
                type="number"
                min="50"
                required
                value={totalMl}
                onChange={(e) => setTotalMl(e.target.value)}
                className="sc-input text-sm font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="mac-conc"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Concentración
              </label>
              <div className="relative">
                <select
                  id="mac-conc"
                  value={concentration}
                  onChange={(e) => setConcentration(e.target.value)}
                  className="sc-select appearance-none text-sm"
                >
                  <option value="70">70% Extrait</option>
                  <option value="40">40% Extrait</option>
                  <option value="30">30% EDP</option>
                  <option value="20">20% EDT</option>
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
                htmlFor="mac-fij"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Fijador
              </label>
              <div className="relative">
                <select
                  id="mac-fij"
                  value={additivePct}
                  onChange={(e) => setAdditivePct(e.target.value)}
                  className="sc-select appearance-none text-sm"
                >
                  <option value="2">2% Completo</option>
                  <option value="1">1% Estándar</option>
                  <option value="0">0% Puro</option>
                </select>
                <i
                  aria-hidden="true"
                  className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
            </div>
          </div>

          {(alcohols.length > 1 || fijadores.length > 1) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Alcohol Portador
                </label>
                <select
                  value={activeAlcohol?.fbId || ''}
                  onChange={(e) => setAlcoholId(e.target.value)}
                  className="sc-select text-sm"
                >
                  {alcohols.map((a) => (
                    <option key={a.fbId} value={a.fbId}>
                      {a.name} ({Math.round(a.stock || 0)}ml)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Fijador Base
                </label>
                <select
                  value={activeFijador?.fbId || ''}
                  onChange={(e) => setFijadorId(e.target.value)}
                  className="sc-select text-sm"
                >
                  {fijadores.map((f) => (
                    <option key={f.fbId} value={f.fbId}>
                      {f.name} ({Math.round(f.stock || 0)}ml)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="mac-notes"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Notas del Tanque / Maceración
            </label>
            <input
              id="mac-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Ámbar oscuro en bodega fría"
              className="sc-input text-sm"
            />
          </div>

          {breakdown && (
            <div
              className="p-4 rounded-2xl border space-y-2"
              style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <div className="flex justify-between items-center text-xs font-bold">
                <span>Consumo de Bodega ({breakdown.volTotal} ml):</span>
                <span className="text-[#0066ff]">Costo: {formatCOP(breakdown.costTotal)}</span>
              </div>
              {breakdown.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="truncate">{it.label}</span>
                  <span className={it.ok ? 'font-mono font-bold' : 'text-[#dc2626] font-bold'}>
                    -{it.req.toFixed(1)} {it.unit} {it.ok ? '✓' : '(Sin stock)'}
                  </span>
                </div>
              ))}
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
            disabled={saving || !breakdown || !breakdown.isPossible}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Iniciar Maceración'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function MacerationModal({ open, onClose }) {
  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="modal-maceration-title"
      maxWidth="max-w-[580px]"
    >
      {open && <MacerationModalContent onClose={onClose} />}
    </AccessibleModal>
  );
}

