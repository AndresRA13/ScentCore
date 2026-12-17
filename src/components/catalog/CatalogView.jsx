import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getFormulaEssences } from '../../utils/formatters';
import FormulaModal from '../modals/FormulaModal';

const GENDER_TABS = [
  { id: 'all', label: 'Todas las Fragancias', icon: 'fa-layer-group' },
  { id: 'Dama', label: 'Dama', icon: 'fa-venus' },
  { id: 'Caballero', label: 'Caballero', icon: 'fa-mars' },
  { id: 'Unisex', label: 'Unisex', icon: 'fa-mars-stroke-up' },
];

export default function CatalogView() {
  const {
    formulas,
    rawMaterials,
    deleteFormula,
    setSelectedPosFormulaId,
    globalSearch,
    setGlobalSearch,
  } = useData();
  const { isAdmin } = useAuth();
  const { confirm } = useConfirm();
  const navigate = useNavigate();

  const [genderFilter, setGenderFilter] = useState('all');
  const [familyFilter, setFamilyFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFormula, setEditingFormula] = useState(null);

  const effectiveSearch = localSearch || globalSearch;

  const availableFamilies = useMemo(() => {
    const set = new Set();
    formulas.forEach((f) => {
      if (f.olfactoryFamily) set.add(f.olfactoryFamily);
    });
    return Array.from(set);
  }, [formulas]);

  const filteredFormulas = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    return formulas.filter((f) => {
      const fEssences = getFormulaEssences(f)
        .map((fe) => rawMaterials.find((r) => r.fbId === fe.essenceId)?.name || '')
        .join(' ');
      const nameMatch = (f.name || '').toLowerCase().includes(q);
      const skuMatch = (f.sku || '').toLowerCase().includes(q);
      const inspMatch = (f.inspiration || '').toLowerCase().includes(q);
      const genderMatch = (f.gender || '').toLowerCase().includes(q);
      const essenceMatch = fEssences.toLowerCase().includes(q);
      const notesMatch = (
        (f.topNotes || '') +
        (f.heartNotes || '') +
        (f.baseNotes || '') +
        (f.olfactoryFamily || '')
      )
        .toLowerCase()
        .includes(q);

      const textPass =
        !q || nameMatch || skuMatch || inspMatch || genderMatch || essenceMatch || notesMatch;
      const genderPass = genderFilter === 'all' || f.gender === genderFilter;
      const familyPass = familyFilter === 'all' || f.olfactoryFamily === familyFilter;
      return textPass && genderPass && familyPass;
    });
  }, [formulas, rawMaterials, effectiveSearch, genderFilter, familyFilter]);

  const handleUseInPOS = (fbId) => {
    setSelectedPosFormulaId(fbId);
    navigate('/sales');
  };

  const handleDelete = async (fbId) => {
    const ok = await confirm({
      title: '¿Eliminar fórmula de Producción?',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) {
      await deleteFormula(fbId);
    }
  };

  const renderNotesTags = (notesStr) => {
    if (!notesStr || !notesStr.trim()) {
      return (
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          No especificadas
        </span>
      );
    }
    return notesStr.split(',').map((n, i) => (
      <span
        key={i}
        className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
        style={{
          background: 'var(--bg-panel)',
          borderColor: 'var(--border-glass)',
          color: 'var(--text-main)',
        }}
      >
        {n.trim()}
      </span>
    ));
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-wand-magic-sparkles text-[#0066ff]" aria-hidden="true" />{' '}
            Catálogo de Fórmulas & Fragancias
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Biblioteca olfativa con familias, inspiración, SKU y mezclas de autor.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingFormula(null);
              setModalOpen(true);
            }}
            className="sc-btn-primary px-5 py-2.5 min-h-[42px] text-sm self-start sm:self-auto"
          >
            <i className="fa-solid fa-plus" aria-hidden="true" /> Nueva Fragancia
          </button>
        )}
      </div>

      {/* Toolbar & Filters */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
        <div className="flex gap-2 flex-wrap" role="group" aria-label="Filtrar por género">
          {GENDER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={genderFilter === tab.id}
              onClick={() => setGenderFilter(tab.id)}
              className={`sc-tab-btn ${genderFilter === tab.id ? 'active' : ''}`}
            >
              <i className={`fa-solid ${tab.icon}`} aria-hidden="true" /> {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          {availableFamilies.length > 0 && (
            <div className="relative sm:w-48">
              <select
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value)}
                aria-label="Filtrar por familia olfativa"
                className="sc-select appearance-none text-sm bg-[var(--bg-panel)]!"
              >
                <option value="all">Todas las Familias</option>
                {availableFamilies.map((fam) => (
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
          )}

          <div
            className="flex items-center rounded-xl px-3.5 border w-full lg:w-[290px] focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15"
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
              aria-label="Buscar fragancia por nombre, SKU o nota"
              placeholder="Buscar nombre, SKU o nota..."
              className="w-full py-2.5 px-2.5 bg-transparent border-none outline-none text-sm"
              style={{ color: 'var(--text-main)' }}
            />
          </div>
        </div>
      </div>

      {/* Formulas Grid */}
      {filteredFormulas.length === 0 ? (
        <div className="sc-card p-12 text-center" style={{ color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-box-open text-3xl block mb-2.5" aria-hidden="true" />
          No se encontraron fórmulas con ese criterio.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredFormulas.map((f) => {
            const blendList = getFormulaEssences(f).map((fe) => ({
              ...fe,
              mat: rawMaterials.find((r) => r.fbId === fe.essenceId) || null,
            }));
            const primaryEs = blendList[0]?.mat || null;
            const minStockVal = blendList.length
              ? Math.min(...blendList.map((b) => Number(b.mat?.stock || 0)))
              : 0;
            const allLinked = blendList.length > 0 && blendList.every((b) => Boolean(b.mat));

            const genderStyle =
              f.gender === 'Dama'
                ? 'bg-white text-[#0a0a0a]'
                : f.gender === 'Caballero'
                ? 'bg-[#0066ff] text-white'
                : 'bg-[#0a0a0a] text-white border border-white/25';

            const genderIcon =
              f.gender === 'Dama'
                ? 'fa-venus'
                : f.gender === 'Caballero'
                ? 'fa-mars'
                : 'fa-mars-stroke-up';

            let essenceBadge;
            if (!allLinked) {
              essenceBadge = (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dc2626] text-white">
                  Sin Esencia Base
                </span>
              );
            } else if (minStockVal <= 0) {
              essenceBadge = (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dc2626] text-white">
                  Agotado ({Math.round(minStockVal)}ml)
                </span>
              );
            } else if (minStockVal <= 200) {
              essenceBadge = (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-600 text-white">
                  Stock Bajo ({Math.round(minStockVal)}ml)
                </span>
              );
            } else {
              essenceBadge = (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dcfce7] text-[#166534] border border-[#bbf7d0] inline-flex items-center gap-1">
                  <i className="fa-solid fa-check" aria-hidden="true" /> Disponible (
                  {Math.round(minStockVal)}ml)
                </span>
              );
            }

            return (
              <article
                key={f.fbId}
                className="sc-card p-5 flex flex-col h-full hover:-translate-y-0.5 hover:border-[#0066ff]!"
              >
                <div
                  className="h-28 rounded-[14px] mb-3.5 flex items-center justify-center text-4xl text-white relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #0a0a0a 0%, #0033a0 100%)',
                  }}
                >
                  <i className="fa-solid fa-spray-can-sparkles" aria-hidden="true" />
                  {f.sku && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/65 text-white border border-white/20">
                      {f.sku}
                    </span>
                  )}
                  <span
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${genderStyle}`}
                  >
                    <i className={`fa-solid ${genderIcon}`} aria-hidden="true" />{' '}
                    {f.gender || 'Unisex'}
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/70 text-white border border-white/20 backdrop-blur-xs">
                    <i className="fa-solid fa-hourglass-half" aria-hidden="true" />{' '}
                    {f.macerationDays || 30}d maceración
                  </span>
                </div>

                <h3 className="text-[17px] font-bold truncate mb-0.5" title={f.name || ''}>
                  {f.name || 'Fórmula Sin Nombre'}
                </h3>

                {(f.olfactoryFamily || f.inspiration) && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {f.olfactoryFamily && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0066ff]/10 text-[#0066ff]">
                        {f.olfactoryFamily}
                      </span>
                    )}
                    {f.inspiration && (
                      <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        · {f.inspiration}
                      </span>
                    )}
                  </div>
                )}

                <div
                  className="text-xs mt-1 border-t pt-2.5"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <div className="flex justify-between items-center gap-2 mb-1 flex-wrap">
                    <span style={{ color: 'var(--text-muted)' }}>
                      <i className="fa-solid fa-droplet text-[#0066ff] mr-1" aria-hidden="true" />{' '}
                      {blendList.length > 1 ? 'Mezcla de Autor:' : 'Esencia Base:'}
                    </span>
                    {essenceBadge}
                  </div>
                  <b className="text-[13px] block truncate">
                    {blendList.length > 1
                      ? blendList
                          .map((b) => `${b.pct}% ${b.mat?.name || 'Esencia'}`)
                          .join(' + ')
                      : primaryEs
                      ? primaryEs.name || 'Desconocido'
                      : 'No asignada'}
                  </b>
                </div>

                {/* Pirámide Olfativa */}
                <div
                  className="flex flex-col gap-1.5 mt-2.5 p-2.5 rounded-xl border"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-start gap-2 text-[11px]">
                    <span
                      className="font-bold uppercase text-[10px] w-16 shrink-0 pt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      ☀️ Salida
                    </span>
                    <div className="flex flex-wrap gap-1">{renderNotesTags(f.topNotes)}</div>
                  </div>
                  <div className="flex items-start gap-2 text-[11px]">
                    <span
                      className="font-bold uppercase text-[10px] w-16 shrink-0 pt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      💖 Corazón
                    </span>
                    <div className="flex flex-wrap gap-1">{renderNotesTags(f.heartNotes)}</div>
                  </div>
                  <div className="flex items-start gap-2 text-[11px]">
                    <span
                      className="font-bold uppercase text-[10px] w-16 shrink-0 pt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      🪵 Fondo
                    </span>
                    <div className="flex flex-wrap gap-1">{renderNotesTags(f.baseNotes)}</div>
                  </div>
                </div>

                <div
                  className="text-[11px] mt-3 p-2.5 rounded-lg border leading-relaxed"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Intensidad / Estela:</span>
                    <b>{f.intensity || 'Intensa (Extrait)'}</b>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Enriquecido:</span>
                    <b>Fijador + Feromonas + Musk</b>
                  </div>
                </div>

                <div className="flex gap-2 mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => handleUseInPOS(f.fbId)}
                    className="sc-btn-primary flex-1 py-2.5 px-3 min-h-[42px] text-[13px]"
                  >
                    <i className="fa-solid fa-flask" aria-hidden="true" /> Preparar en POS
                  </button>
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFormula(f);
                          setModalOpen(true);
                        }}
                        title="Editar fórmula"
                        aria-label={`Editar fórmula ${f.name}`}
                        className="px-3 py-2.5 min-h-[42px] rounded-[10px] text-[13px] font-bold border hover:border-[#0066ff] cursor-pointer"
                        style={{
                          background: 'var(--hover-bg)',
                          borderColor: 'var(--border-glass)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(f.fbId)}
                        title="Eliminar de catálogo"
                        aria-label={`Eliminar fórmula ${f.name}`}
                        className="px-3 py-2.5 min-h-[42px] rounded-[10px] text-[13px] font-bold bg-[#dc2626]/10 border border-[#dc2626]/20 hover:bg-[#dc2626]/20 cursor-pointer"
                        style={{ color: 'var(--alert-adaptive)' }}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <FormulaModal
        open={modalOpen}
        formula={editingFormula}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
