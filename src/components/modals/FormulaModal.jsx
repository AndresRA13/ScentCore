import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import AccessibleModal from '../common/AccessibleModal';

const OLFACTORY_FAMILIES = [
  'Amaderada',
  'Floral',
  'Cítrica',
  'Oriental / Ámbar',
  'Gourmand / Dulce',
  'Fougère / Aromática',
  'Acuática / Fresca',
  'Chipre',
];

const INTENSITY_LEVELS = ['Suave', 'Moderada', 'Intensa', 'Extrema (Extrait)'];

function FormulaModalContent({ formula, onClose }) {
  const { rawMaterials, saveFormula } = useData();
  const { showAlert } = useConfirm();

  const initialBlend =
    Array.isArray(formula?.essenceBlend) && formula.essenceBlend.length > 0
      ? formula.essenceBlend
      : [{ essenceId: formula?.essenceId || '', pct: 100 }];

  const [name, setName] = useState(() => formula?.name || '');
  const [sku, setSku] = useState(() => formula?.sku || '');
  const [gender, setGender] = useState(() => formula?.gender || 'Dama');
  const [olfactoryFamily, setOlfactoryFamily] = useState(
    () => formula?.olfactoryFamily || 'Amaderada'
  );
  const [inspiration, setInspiration] = useState(() => formula?.inspiration || '');
  const [intensity, setIntensity] = useState(() => formula?.intensity || 'Intensa');
  const [isAuthorBlend, setIsAuthorBlend] = useState(() => initialBlend.length > 1);
  const [blend, setBlend] = useState(() => initialBlend);
  const [topNotes, setTopNotes] = useState(() => formula?.topNotes || '');
  const [heartNotes, setHeartNotes] = useState(() => formula?.heartNotes || '');
  const [baseNotes, setBaseNotes] = useState(() => formula?.baseNotes || '');
  const [macerationDays, setMacerationDays] = useState(() =>
    formula?.macerationDays ? String(formula.macerationDays) : '30'
  );
  const [saving, setSaving] = useState(false);

  const essences = rawMaterials.filter((r) => r.type === 'esencia');
  const blendSum = blend.reduce((acc, b) => acc + (Number(b.pct) || 0), 0);

  const handleToggleBlendMode = (authorMode) => {
    setIsAuthorBlend(authorMode);
    if (!authorMode) {
      setBlend([{ essenceId: blend[0]?.essenceId || '', pct: 100 }]);
    } else if (blend.length === 1) {
      setBlend([
        { essenceId: blend[0]?.essenceId || '', pct: 70 },
        { essenceId: '', pct: 30 },
      ]);
    }
  };

  const updateBlendRow = (idx, field, val) => {
    setBlend((prev) =>
      prev.map((row, i) =>
        i === idx ? { ...row, [field]: field === 'pct' ? Number(val) || 0 : val } : row
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validBlend = isAuthorBlend
      ? blend.filter((b) => b.essenceId && b.pct > 0)
      : [{ essenceId: blend[0]?.essenceId || '', pct: 100 }];

    if (!validBlend.length || !validBlend[0].essenceId) {
      await showAlert({
        icon: 'warning',
        title: 'Esencia Requerida',
        text: 'Debes seleccionar al menos una esencia base.',
      });
      return;
    }

    const sumPct = validBlend.reduce((a, b) => a + Number(b.pct || 0), 0);
    if (isAuthorBlend && Math.round(sumPct) !== 100) {
      await showAlert({
        icon: 'warning',
        title: 'Porcentajes Incompletos',
        text: `La mezcla de esencias debe sumar exactamente 100% (actualmente suma ${sumPct}%).`,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await saveFormula(
        {
          name: name.trim(),
          sku: sku.trim().toUpperCase(),
          gender,
          olfactoryFamily,
          inspiration: inspiration.trim(),
          intensity,
          essenceId: validBlend[0].essenceId,
          essenceBlend: validBlend,
          topNotes: topNotes.trim(),
          heartNotes: heartNotes.trim(),
          baseNotes: baseNotes.trim(),
          macerationDays: parseInt(macerationDays, 10) || 30,
        },
        formula?.fbId || null
      );
      onClose();
      await showAlert({
        icon: 'success',
        title: res === 'updated' ? 'Fórmula Actualizada' : 'Fórmula Intelectual Creada',
      });
    } catch (err) {
      console.error(err);
      await showAlert({ icon: 'error', title: 'Error de Red', text: err.message });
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
            <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-formula-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              {formula ? 'Editar Fórmula Olfativa' : 'Registrar Nueva Inspiración'}
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Perfil olfativo, layering de esencias y maduración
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
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label
                htmlFor="form-name"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Nombre del Perfume
              </label>
              <input
                id="form-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. ScentCore Supreme"
                className="sc-input text-sm font-medium"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="form-sku"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Código / SKU
              </label>
              <input
                id="form-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SC-01"
                className="sc-input text-sm uppercase font-mono"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="form-gender"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Línea
              </label>
              <div className="relative">
                <select
                  id="form-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="sc-select appearance-none text-sm font-medium"
                >
                  <option value="Dama">Dama</option>
                  <option value="Caballero">Caballero</option>
                  <option value="Unisex">Unisex</option>
                </select>
                <i
                  aria-hidden="true"
                  className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="form-family"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Familia Olfativa
              </label>
              <div className="relative">
                <select
                  id="form-family"
                  value={olfactoryFamily}
                  onChange={(e) => setOlfactoryFamily(e.target.value)}
                  className="sc-select appearance-none text-sm"
                >
                  {OLFACTORY_FAMILIES.map((fam) => (
                    <option key={fam} value={fam}>
                      {fam}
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
                htmlFor="form-intensity"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Estela / Intensidad
              </label>
              <div className="relative">
                <select
                  id="form-intensity"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value)}
                  className="sc-select appearance-none text-sm"
                >
                  {INTENSITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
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
                htmlFor="form-inspiration"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Inspiración / Referencia
              </label>
              <input
                id="form-inspiration"
                type="text"
                value={inspiration}
                onChange={(e) => setInspiration(e.target.value)}
                placeholder="Ej. Tipo Invictus / Nicho"
                className="sc-input text-sm"
              />
            </div>
          </div>

          {/* Essences & Author Blending Mode */}
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div className="flex justify-between items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase text-[#0066ff] flex items-center gap-1.5">
                <i className="fa-solid fa-droplet" aria-hidden="true" /> Composición de Esencias
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleBlendMode(false)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border ${
                    !isAuthorBlend
                      ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                      : 'bg-transparent border-[var(--border-control)]'
                  }`}
                >
                  Esencia Única
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleBlendMode(true)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border ${
                    isAuthorBlend
                      ? 'bg-[#0066ff] text-white border-[#0066ff]'
                      : 'bg-transparent border-[var(--border-control)]'
                  }`}
                >
                  Perfume de Autor (Blend)
                </button>
              </div>
            </div>

            {blend.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <select
                    required={idx === 0}
                    value={row.essenceId}
                    onChange={(e) => updateBlendRow(idx, 'essenceId', e.target.value)}
                    className="sc-select appearance-none text-sm bg-[var(--bg-panel)]!"
                  >
                    <option value="" disabled>
                      -- Elige Esencia Pura --
                    </option>
                    {essences.map((e) => (
                      <option key={e.fbId} value={e.fbId}>
                        {e.name || 'Esencia'} (Disp: {Math.round(e.stock || 0)}ml)
                      </option>
                    ))}
                  </select>
                  <i
                    aria-hidden="true"
                    className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                </div>

                {isAuthorBlend && (
                  <>
                    <div className="w-24 shrink-0 relative">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={row.pct}
                        onChange={(e) => updateBlendRow(idx, 'pct', e.target.value)}
                        aria-label={`Porcentaje esencia ${idx + 1}`}
                        className="sc-input text-sm font-bold pr-7! bg-[var(--bg-panel)]!"
                      />
                      <span
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        %
                      </span>
                    </div>
                    {blend.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setBlend((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Quitar esencia"
                        className="p-2 rounded-lg text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer"
                      >
                        <i className="fa-solid fa-trash-can" />
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}

            {isAuthorBlend && (
              <div className="flex justify-between items-center pt-1">
                {blend.length < 3 ? (
                  <button
                    type="button"
                    onClick={() => setBlend((prev) => [...prev, { essenceId: '', pct: 0 }])}
                    className="text-xs font-bold text-[#0066ff] hover:underline cursor-pointer"
                  >
                    + Añadir 3ra esencia
                  </button>
                ) : (
                  <span />
                )}
                <span
                  className={`text-xs font-extrabold ${
                    Math.round(blendSum) === 100 ? 'text-[#0f9d58]' : 'text-[#dc2626]'
                  }`}
                >
                  Total mezcla: {blendSum}% {Math.round(blendSum) === 100 ? '✓' : '(debe ser 100%)'}
                </span>
              </div>
            )}

            {essences.length === 0 && (
              <p className="text-xs m-0 font-semibold" style={{ color: 'var(--alert-adaptive)' }}>
                <i className="fa-solid fa-triangle-exclamation mr-1" /> No hay esencias registradas
                en Materia Prima.
              </p>
            )}
          </div>

          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <h4 className="text-[#0066ff] text-xs uppercase font-bold m-0 flex items-center gap-2">
              <i className="fa-solid fa-layer-group" aria-hidden="true" /> Pirámide Olfativa &
              Maduración
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="form-top-notes"
                  className="block mb-1 text-[11px] font-bold uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  ☀️ Notas de Salida
                </label>
                <input
                  id="form-top-notes"
                  type="text"
                  value={topNotes}
                  onChange={(e) => setTopNotes(e.target.value)}
                  placeholder="Bergamota, Limón, Menta"
                  className="sc-input text-sm bg-[var(--bg-panel)]!"
                />
              </div>

              <div>
                <label
                  htmlFor="form-heart-notes"
                  className="block mb-1 text-[11px] font-bold uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  💖 Notas de Corazón
                </label>
                <input
                  id="form-heart-notes"
                  type="text"
                  value={heartNotes}
                  onChange={(e) => setHeartNotes(e.target.value)}
                  placeholder="Jazmín, Pimienta, Lavanda"
                  className="sc-input text-sm bg-[var(--bg-panel)]!"
                />
              </div>

              <div>
                <label
                  htmlFor="form-base-notes"
                  className="block mb-1 text-[11px] font-bold uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  🪵 Notas de Fondo
                </label>
                <input
                  id="form-base-notes"
                  type="text"
                  value={baseNotes}
                  onChange={(e) => setBaseNotes(e.target.value)}
                  placeholder="Ámbar Gris, Musk, Cedro"
                  className="sc-input text-sm bg-[var(--bg-panel)]!"
                />
              </div>

              <div>
                <label
                  htmlFor="form-maceration"
                  className="block mb-1 text-[11px] font-bold uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  ⏳ Maceración (Días)
                </label>
                <input
                  id="form-maceration"
                  type="number"
                  min="1"
                  value={macerationDays}
                  onChange={(e) => setMacerationDays(e.target.value)}
                  placeholder="30"
                  className="sc-input text-sm bg-[var(--bg-panel)]!"
                />
              </div>
            </div>
          </div>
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
            Descartar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" /> Guardando...
              </>
            ) : formula ? (
              <>
                <i className="fa-solid fa-floppy-disk" /> Actualizar Fórmula
              </>
            ) : (
              <>
                <i className="fa-solid fa-check" /> Guardar en Catálogo
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}

export default function FormulaModal({ open, formula = null, onClose }) {
  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="modal-formula-title"
      maxWidth="max-w-[660px]"
    >
      {open && (
        <FormulaModalContent
          key={formula?.fbId || 'new'}
          formula={formula}
          onClose={onClose}
        />
      )}
    </AccessibleModal>
  );
}
