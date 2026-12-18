import React, { useState, useRef } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  ACCENT_PRESETS,
  CURRENCY_PRESETS,
  LOGO_ICON_OPTIONS,
  sanitizeTicketPrefix,
} from '../../utils/brandDefaults';
import { buildSaleWhatsAppMessage } from '../../utils/whatsapp';
import { ScentCoreLogo } from '../common/ScentCoreLogo';

function compressLogoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona una imagen válida (PNG, JPG, WebP o SVG).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onload = () => {
      if (file.type === 'image/svg+xml') {
        if (file.size > 120 * 1024) {
          reject(new Error('El archivo SVG supera los 120 KB.'));
          return;
        }
        resolve(String(reader.result));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo procesar la imagen seleccionada.'));
      img.onload = () => {
        const maxSide = 256;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/png', 0.9);
        if (dataUrl.length > 350000) {
          resolve(canvas.toDataURL('image/webp', 0.85));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function BrandSettingsForm({
  initialSettings,
  settingsSyncError,
  publicSyncError,
  updateSettings,
  resetSettings,
}) {
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [draft, setDraft] = useState(() => ({ ...initialSettings }));
  const [logoUrlInput, setLogoUrlInput] = useState(
    initialSettings.logoType === 'custom' &&
      String(initialSettings.logoDataUrl || '').startsWith('http')
      ? initialSettings.logoDataUrl
      : ''
  );
  const [saving, setSaving] = useState(false);

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressLogoFile(file);
      setDraft((prev) => ({ ...prev, logoType: 'custom', logoDataUrl: dataUrl }));
      setLogoUrlInput('');
      showToast('Logotipo cargado. Pulsa Guardar para aplicarlo.', 'success');
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Imagen no válida', text: err.message });
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyLogoUrl = () => {
    const trimmed = logoUrlInput.trim();
    if (!trimmed) return;
    setDraft((prev) => ({ ...prev, logoType: 'custom', logoDataUrl: trimmed }));
    showToast('URL de logotipo aplicada a la vista previa.', 'info');
  };

  const handlePresetCurrency = (presetId) => {
    const preset = CURRENCY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft((prev) => ({
      ...prev,
      currencyCode: preset.currencyCode,
      currencyLocale: preset.currencyLocale,
      currencyDecimals: preset.currencyDecimals,
      whatsappCountryCode: preset.whatsappCountryCode,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...draft,
        brandName: (draft.brandName || 'ScentCore').trim() || 'ScentCore',
        ticketPrefix: sanitizeTicketPrefix(draft.ticketPrefix),
        defaultMacerationDays: Math.max(1, Math.min(365, Number(draft.defaultMacerationDays) || 30)),
        refillDiscountPct: Math.max(0, Math.min(90, Number(draft.refillDiscountPct) || 0)),
        whatsappCountryCode: String(draft.whatsappCountryCode || '57').replace(/\D/g, '') || '57',
      };
      const res = await updateSettings(payload);
      if (res.cloudSynced && res.publicSynced !== false) {
        showToast('Personalización guardada y sincronizada en la nube (incluido Login)', 'success');
      } else if (res.cloudSynced && res.publicSynced === false) {
        await showAlert({
          icon: 'warning',
          title: 'Marca guardada (falta regla pública de Login)',
          text: 'Se guardó "settings/branding", pero Firestore rechazó "settings/publicBranding". Publica la regla allow read: if true para settings/publicBranding para mostrar tu logo y nombre antes de iniciar sesión.',
        });
      } else {
        await showAlert({
          icon: 'warning',
          title: 'Guardado en este dispositivo',
          text: 'Se aplicó localmente, pero Firestore rechazó el guardado remoto. Verifica que las reglas incluyan la colección "settings".',
        });
      }
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error al guardar', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: '¿Restaurar valores predeterminados?',
      text: 'Se restablecerán el nombre, logotipo, color, textos de recibo y configuración de WhatsApp por defecto.',
      icon: 'warning',
      confirmText: 'Sí, restaurar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    setSaving(true);
    try {
      await resetSettings();
      showToast('Configuración restaurada a valores originales', 'success');
    } finally {
      setSaving(false);
    }
  };

  const sampleWhatsAppText = buildSaleWhatsAppMessage({
    clientName: 'Valeria Gómez',
    items: [
      {
        desc: 'Oud Imperial (50ml)',
        conc: draft.premiumConcLabel || '70% Extrait',
        qty: 1,
        price: 45000,
      },
    ],
    total: 40500,
    discount: 4500,
    paymentMethod: 'Nequi / Daviplata',
    ticketCode: `${sanitizeTicketPrefix(draft.ticketPrefix)}-482A1F`,
    formulas: [
      {
        name: 'Oud Imperial',
        topNotes: 'Bergamota, Azafrán',
        heartNotes: 'Rosa Turca',
        baseNotes: 'Oud, Ámbar',
      },
    ],
    settings: draft,
  });

  const activeCurrencyPresetId =
    CURRENCY_PRESETS.find(
      (p) =>
        p.currencyCode === draft.currencyCode &&
        p.currencyLocale === draft.currencyLocale &&
        p.whatsappCountryCode === String(draft.whatsappCountryCode || '')
    )?.id || '';

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {settingsSyncError && (
        <div className="sc-card p-4 border-amber-500/40 bg-amber-500/10 text-xs sm:text-sm">
          <b className="text-amber-600 block">
            <i className="fa-solid fa-triangle-exclamation mr-1.5" aria-hidden="true" />
            Sincronización en la nube pendiente para &ldquo;settings&rdquo;
          </b>
          <span style={{ color: 'var(--text-muted)' }}>
            Los cambios se están aplicando en este navegador. Para compartirlos con todos los
            dispositivos y vendedores, agrega la regla de lectura/escritura para la colección{' '}
            <code>settings</code> en Firebase Console.
          </span>
        </div>
      )}

      {!settingsSyncError && publicSyncError && (
        <div className="sc-card p-4 border-amber-500/40 bg-amber-500/10 text-xs sm:text-sm">
          <b className="text-amber-600 block">
            <i className="fa-solid fa-circle-info mr-1.5" aria-hidden="true" />
            Regla pública de Login pendiente (&ldquo;settings/publicBranding&rdquo;)
          </b>
          <span style={{ color: 'var(--text-muted)' }}>
            Para que la pantalla de inicio de sesión muestre tu logo, nombre y color antes de
            autenticarse en cualquier dispositivo, publica <code>allow read: if true;</code> para{' '}
            <code>settings/publicBranding</code> en Firebase Console.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Editable Configuration Sections */}
        <div className="xl:col-span-7 space-y-5">
          {/* 1. Identidad Visual & Logotipo */}
          <div className="sc-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: draft.accentColor || '#0066ff' }}
              >
                <i className="fa-solid fa-palette" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Identidad de Marca & Logotipo</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Adapta el sistema a cualquier perfumería o taller boutique.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-brand-name" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Nombre de la Perfumería
                </label>
                <input
                  id="cfg-brand-name"
                  type="text"
                  required
                  value={draft.brandName}
                  onChange={(e) => setField('brandName', e.target.value)}
                  placeholder="Ej. Maison Aura Perfumes"
                  className="sc-input text-sm font-semibold"
                />
              </div>

              <div>
                <label htmlFor="cfg-ticket-prefix" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Prefijo de Comprobante
                </label>
                <input
                  id="cfg-ticket-prefix"
                  type="text"
                  maxLength={4}
                  value={draft.ticketPrefix}
                  onChange={(e) => setField('ticketPrefix', e.target.value.toUpperCase())}
                  placeholder="SC"
                  className="sc-input text-sm font-mono font-bold uppercase"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cfg-tagline" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Eslogan o Subtítulo Comercial
              </label>
              <input
                id="cfg-tagline"
                type="text"
                value={draft.brandTagline}
                onChange={(e) => setField('brandTagline', e.target.value)}
                placeholder="Ej. Alta Perfumería Artesanal · Medellín"
                className="sc-input text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.showTaglineInSidebar !== false}
                onChange={(e) => setField('showTaglineInSidebar', e.target.checked)}
                className="w-4 h-4 accent-[#0066ff]"
              />
              Mostrar el eslogan debajo del nombre en la barra lateral
            </label>

            {/* Logo selector */}
            <div className="space-y-3 pt-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Estilo de Logotipo
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'default', label: 'Original', icon: 'fa-circle-half-stroke' },
                  { id: 'icon', label: 'Ícono', icon: 'fa-icons' },
                  { id: 'monogram', label: 'Iniciales', icon: 'fa-font' },
                  { id: 'custom', label: 'Subir Logo', icon: 'fa-image' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('logoType', opt.id)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      draft.logoType === opt.id
                        ? 'text-white border-transparent'
                        : 'hover:border-[var(--text-main)]'
                    }`}
                    style={
                      draft.logoType === opt.id
                        ? { backgroundColor: draft.accentColor || '#0066ff' }
                        : { borderColor: 'var(--border-control)', background: 'var(--input-bg)' }
                    }
                  >
                    <i className={`fa-solid ${opt.icon}`} aria-hidden="true" /> {opt.label}
                  </button>
                ))}
              </div>

              {draft.logoType === 'icon' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {LOGO_ICON_OPTIONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setField('logoIcon', ic.id)}
                      title={ic.label}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                        draft.logoIcon === ic.id ? 'border-2' : ''
                      }`}
                      style={{
                        borderColor:
                          draft.logoIcon === ic.id ? draft.accentColor || '#0066ff' : 'var(--border-control)',
                        background: 'var(--input-bg)',
                      }}
                    >
                      <i className={`fa-solid ${ic.id}`} style={{ color: draft.accentColor || '#0066ff' }} />
                      {ic.label}
                    </button>
                  ))}
                </div>
              )}

              {draft.logoType === 'custom' && (
                <div className="p-4 rounded-2xl border space-y-3" style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleUploadLogo}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="sc-btn-secondary px-4 py-2 text-xs"
                    >
                      <i className="fa-solid fa-upload" /> Subir imagen (PNG / JPG / SVG)
                    </button>
                    {draft.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setField('logoDataUrl', '');
                          setLogoUrlInput('');
                        }}
                        className="px-3 py-2 text-xs font-bold text-[#dc2626] hover:bg-red-500/10 rounded-lg cursor-pointer"
                      >
                        Quitar imagen
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={logoUrlInput}
                      onChange={(e) => setLogoUrlInput(e.target.value)}
                      placeholder="O pega una URL pública https://.../logo.png"
                      className="sc-input text-xs flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleApplyLogoUrl}
                      className="sc-btn-secondary px-4 py-2 text-xs shrink-0"
                    >
                      Usar URL
                    </button>
                  </div>
                  <p className="text-[11px] m-0" style={{ color: 'var(--text-muted)' }}>
                    Las imágenes subidas se optimizan automáticamente a máx. 256×256px para cargar rápido en todos los dispositivos.
                  </p>
                </div>
              )}
            </div>

            {/* Accent Color */}
            <div className="space-y-2.5 pt-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Color de Acento del Sistema
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setField('accentColor', preset.hex)}
                    title={preset.name}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-transform ${
                      draft.accentColor === preset.hex ? 'scale-105 border-2' : ''
                    }`}
                    style={{
                      borderColor:
                        draft.accentColor === preset.hex ? preset.hex : 'var(--border-control)',
                      background: 'var(--input-bg)',
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                    {preset.name}
                  </button>
                ))}
                <label className="flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold cursor-pointer" style={{ borderColor: 'var(--border-control)', background: 'var(--input-bg)' }}>
                  <input
                    type="color"
                    value={draft.accentColor || '#0066ff'}
                    onChange={(e) => setField('accentColor', e.target.value)}
                    className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                  />
                  Personalizado
                </label>
              </div>
            </div>
          </div>

          {/* 2. Datos Comerciales, Recibos & Etiquetas */}
          <div className="sc-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
              <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
                <i className="fa-solid fa-receipt" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Datos de Tienda, Recibos & Etiquetas</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Información impresa en tickets de venta, etiquetas de frasco y mensajes digitales.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-phone" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Teléfono / WhatsApp de la Tienda
                </label>
                <input
                  id="cfg-phone"
                  type="text"
                  value={draft.storePhone}
                  onChange={(e) => setField('storePhone', e.target.value)}
                  placeholder="Ej. +57 300 123 4567"
                  className="sc-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="cfg-social" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Instagram / Web
                </label>
                <input
                  id="cfg-social"
                  type="text"
                  value={draft.storeSocial}
                  onChange={(e) => setField('storeSocial', e.target.value)}
                  placeholder="Ej. @miperfumeria"
                  className="sc-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="cfg-address" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Dirección / Ciudad
                </label>
                <input
                  id="cfg-address"
                  type="text"
                  value={draft.storeAddress}
                  onChange={(e) => setField('storeAddress', e.target.value)}
                  placeholder="Ej. Cra 43A # 1-50, Medellín"
                  className="sc-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="cfg-tax" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  NIT / RUT / ID Fiscal
                </label>
                <input
                  id="cfg-tax"
                  type="text"
                  value={draft.storeTaxId}
                  onChange={(e) => setField('storeTaxId', e.target.value)}
                  placeholder="Opcional"
                  className="sc-input text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-thanks" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Mensaje de Agradecimiento
                </label>
                <input
                  id="cfg-thanks"
                  type="text"
                  value={draft.receiptThankYou}
                  onChange={(e) => setField('receiptThankYou', e.target.value)}
                  className="sc-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="cfg-footer" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Nota de Pie / Refill
                </label>
                <input
                  id="cfg-footer"
                  type="text"
                  value={draft.receiptFooterNote}
                  onChange={(e) => setField('receiptFooterNote', e.target.value)}
                  className="sc-input text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cfg-care" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Tip de Conservación
              </label>
              <textarea
                id="cfg-care"
                rows={2}
                value={draft.careTip}
                onChange={(e) => setField('careTip', e.target.value)}
                className="sc-input text-sm resize-none"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.showNotesOnLabel !== false}
                onChange={(e) => setField('showNotesOnLabel', e.target.checked)}
                className="w-4 h-4 accent-[#0066ff]"
              />
              Incluir notas olfativas (Salida · Corazón · Fondo) en la etiqueta del frasco
            </label>
          </div>

          {/* 3. Mensajería WhatsApp & Emojis */}
          <div className="sc-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
              <div className="w-10 h-10 rounded-xl bg-[#0f9d58]/15 text-[#0f9d58] flex items-center justify-center text-lg shrink-0">
                <i className="fa-brands fa-whatsapp" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">WhatsApp & Mensajes con Emojis</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Configura el estilo visual de los comprobantes y recordatorios para clientes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'whatsappUseEmojis', label: 'Usar emojis decorativos en mensajes ✨🌸' },
                { key: 'whatsappIncludeNotes', label: 'Incluir notas olfativas del perfume 🌿' },
                { key: 'whatsappIncludeStoreInfo', label: 'Incluir dirección, teléfono y redes 📍' },
                { key: 'whatsappIncludeCareTip', label: 'Incluir tip de conservación y cuidado 💧' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <input
                    type="checkbox"
                    checked={draft[opt.key] !== false}
                    onChange={(e) => setField(opt.key, e.target.checked)}
                    className="w-4 h-4 accent-[#0f9d58] shrink-0"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label htmlFor="cfg-wa-intro" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Texto base para seguimiento de clientes (CRM)
              </label>
              <textarea
                id="cfg-wa-intro"
                rows={2}
                value={draft.whatsappFollowUpIntro}
                onChange={(e) => setField('whatsappFollowUpIntro', e.target.value)}
                className="sc-input text-sm resize-none"
              />
            </div>
          </div>

          {/* 4. Región, Moneda & Laboratorio */}
          <div className="sc-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
              <div className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 flex items-center justify-center shrink-0">
                <i className="fa-solid fa-sliders" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">País, Moneda & Reglas del Laboratorio</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Ajusta el formato de dinero, indicativo telefónico y parámetros por defecto.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-country" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  País / Moneda Rápida
                </label>
                <select
                  id="cfg-country"
                  value={activeCurrencyPresetId}
                  onChange={(e) => handlePresetCurrency(e.target.value)}
                  className="sc-select text-sm"
                >
                  <option value="">-- Personalizado ({draft.currencyCode}) --</option>
                  {CURRENCY_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cfg-wa-cc" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Indicativo WhatsApp (Sin +)
                </label>
                <input
                  id="cfg-wa-cc"
                  type="text"
                  value={draft.whatsappCountryCode}
                  onChange={(e) => setField('whatsappCountryCode', e.target.value.replace(/\D/g, ''))}
                  placeholder="57"
                  className="sc-input text-sm font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="cfg-mac-days" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Días Maceración Def.
                </label>
                <input
                  id="cfg-mac-days"
                  type="number"
                  min="1"
                  max="365"
                  value={draft.defaultMacerationDays}
                  onChange={(e) => setField('defaultMacerationDays', e.target.value)}
                  className="sc-input text-sm font-bold"
                />
              </div>

              <div>
                <label htmlFor="cfg-refill-pct" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Desc. Refill (%)
                </label>
                <input
                  id="cfg-refill-pct"
                  type="number"
                  min="0"
                  max="90"
                  value={draft.refillDiscountPct}
                  onChange={(e) => setField('refillDiscountPct', e.target.value)}
                  className="sc-input text-sm font-bold"
                />
              </div>

              <div>
                <label htmlFor="cfg-decimals" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Decimales Moneda
                </label>
                <select
                  id="cfg-decimals"
                  value={String(draft.currencyDecimals || 0)}
                  onChange={(e) => setField('currencyDecimals', Number(e.target.value))}
                  className="sc-select text-sm"
                >
                  <option value="0">0 (Ej. $45.000)</option>
                  <option value="2">2 (Ej. $45.00)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cfg-conc-label" className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Nombre de tu concentración máxima (70%) en el POS
              </label>
              <input
                id="cfg-conc-label"
                type="text"
                value={draft.premiumConcLabel}
                onChange={(e) => setField('premiumConcLabel', e.target.value)}
                placeholder="70% (Premium Signature - Extra Concentrado)"
                className="sc-input text-sm"
              />
            </div>
          </div>

          {/* Save Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="sc-btn-secondary px-5 py-2.5 min-h-[44px] text-xs sm:text-sm"
            >
              <i className="fa-solid fa-rotate-left" /> Restaurar por defecto
            </button>
            <button
              type="submit"
              disabled={saving}
              className="sc-btn-primary px-7 py-2.5 min-h-[44px] text-sm"
            >
              {saving ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" /> Guardando...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-floppy-disk" /> Guardar Personalización
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-24">
          {/* Sidebar & Brand Card Preview */}
          <div className="sc-card p-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
              Vista Previa · Encabezado de Marca
            </span>
            <div className="rounded-2xl bg-black p-5 flex flex-col items-center text-center gap-2 text-white">
              <ScentCoreLogo size={46} variant="sidebar" overrideSettings={draft} />
              <div className="font-extrabold text-lg leading-tight">{draft.brandName || 'ScentCore'}</div>
              {draft.showTaglineInSidebar !== false && draft.brandTagline && (
                <div className="text-[10px] uppercase tracking-[1.4px] text-zinc-400 font-semibold">
                  {draft.brandTagline}
                </div>
              )}
              <span
                className="mt-2 px-4 py-1.5 rounded-full text-[11px] font-bold text-white"
                style={{ backgroundColor: draft.accentColor || '#0066ff' }}
              >
                Botón principal · #{sanitizeTicketPrefix(draft.ticketPrefix)}-1024
              </span>
            </div>
          </div>

          {/* WhatsApp Live Preview */}
          <div className="sc-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Vista Previa · Mensaje WhatsApp
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0f9d58]/15 text-[#0f9d58]">
                {draft.whatsappUseEmojis !== false ? 'Con Emojis' : 'Texto limpio'}
              </span>
            </div>
            <div className="rounded-2xl p-4 bg-[#0b141a] text-[#e9edef]">
              <div className="bg-[#005c4b] rounded-xl rounded-tr-sm px-3.5 py-2.5 text-[12px] leading-relaxed whitespace-pre-wrap shadow-sm">
                {sampleWhatsAppText}
              </div>
              <div className="text-[10px] text-right text-zinc-400 mt-1.5">12:30 p. m. ✓✓</div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function BrandSettingsPanel() {
  const { settings, settingsSyncError, publicSyncError, updateSettings, resetSettings } =
    useSettings();
  const formKey = settings.updatedAt || 'default';

  return (
    <BrandSettingsForm
      key={formKey}
      initialSettings={settings}
      settingsSyncError={settingsSyncError}
      publicSyncError={publicSyncError}
      updateSettings={updateSettings}
      resetSettings={resetSettings}
    />
  );
}

