import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCOP, formatShortDate, formatDateOnly } from '../../utils/formatters';
import { sanitizeTicketPrefix } from '../../utils/brandDefaults';
import { buildSaleWhatsAppUrl } from '../../utils/whatsapp';
import AccessibleModal from '../common/AccessibleModal';
import { ScentCoreLogo } from '../common/ScentCoreLogo';

export default function ReceiptModal() {
  const { receiptModal, closeReceipt, formulas } = useData();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [viewMode, setViewMode] = useState('receipt'); // 'receipt' | 'label'
  const [waEmojisOverride, setWaEmojisOverride] = useState(null);

  const brand = (settings.brandName || 'ScentCore').trim();
  const prefix = sanitizeTicketPrefix(settings.ticketPrefix);
  const useWaEmojis =
    waEmojisOverride !== null ? waEmojisOverride : settings.whatsappUseEmojis !== false;

  const ticketCode = receiptModal.id
    ? `${prefix}-${receiptModal.id.substring(0, 6).toUpperCase()}`
    : receiptModal.fallbackCode
      ? String(receiptModal.fallbackCode).replace(/^SC-/, `${prefix}-`)
      : `${prefix}-0000`;

  const timestamp = receiptModal.timestamp || new Date().toISOString();
  const dateStr = formatShortDate(timestamp);
  const dateOnlyStr = formatDateOnly(timestamp);

  const rawSeller = receiptModal.seller || user?.email || 'Vendedor';
  const cashier = rawSeller.includes('@') ? rawSeller.split('@')[0] : rawSeller;

  const items = receiptModal.items || [];
  const subtotal = receiptModal.subtotal ?? receiptModal.total ?? 0;
  const discount = receiptModal.discount || 0;

  const handlePrint = () => {
    window.print();
  };

  const whatsappUrl = buildSaleWhatsAppUrl({
    phone: receiptModal.clientPhone,
    clientName:
      receiptModal.clientName && receiptModal.clientName !== 'Cliente Mostrador'
        ? receiptModal.clientName
        : '',
    items,
    total: receiptModal.total,
    discount,
    paymentMethod: receiptModal.paymentMethod || 'Efectivo',
    timestamp,
    ticketCode,
    formulas,
    settings: { ...settings, whatsappUseEmojis: useWaEmojis },
  });

  const storeHeaderMeta = [settings.storeTaxId, settings.storePhone, settings.storeSocial]
    .filter((v) => String(v || '').trim())
    .join(' · ');

  return (
    <AccessibleModal
      open={receiptModal.open}
      onClose={closeReceipt}
      titleId="receipt-modal-title"
      maxWidth="max-w-[460px]"
      zIndex="z-[2500]"
      transparentCard
    >
      {/* Mode Switcher: Recibo vs Etiqueta de Frasco */}
      <div className="no-print flex justify-center gap-2 mb-3 flex-wrap">
        <button
          type="button"
          onClick={() => setViewMode('receipt')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
            viewMode === 'receipt'
              ? 'bg-[#0066ff] text-white shadow-lg'
              : 'bg-black/80 text-gray-200 border border-white/15 hover:bg-black'
          }`}
        >
          <i className="fa-solid fa-receipt mr-1.5" aria-hidden="true" /> Comprobante
        </button>
        <button
          type="button"
          onClick={() => setViewMode('label')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
            viewMode === 'label'
              ? 'bg-[#0066ff] text-white shadow-lg'
              : 'bg-black/80 text-gray-200 border border-white/15 hover:bg-black'
          }`}
        >
          <i className="fa-solid fa-tag mr-1.5" aria-hidden="true" /> Etiqueta de Frasco
        </button>
      </div>

      {/* Printable Area */}
      <div id="printable-ticket-root">
        {viewMode === 'receipt' ? (
          <div className="bg-white text-[#0a0a0a] p-6 sm:p-8 rounded-[22px] shadow-[0_24px_64px_rgba(0,0,0,0.35)] border border-slate-200">
            <div className="w-full">
              <div className="text-center border-b-2 border-dashed border-slate-200 pb-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-black mx-auto mb-2.5 flex items-center justify-center no-print p-1.5">
                  <ScentCoreLogo size={32} variant="sidebar" />
                </div>
                <h2
                  id="receipt-modal-title"
                  className="text-2xl font-extrabold text-[#0a0a0a]! mb-1 tracking-tight uppercase"
                >
                  {brand}
                </h2>
                {settings.brandTagline && (
                  <p className="text-[11px] text-slate-600 uppercase tracking-widest font-semibold m-0">
                    {settings.brandTagline}
                  </p>
                )}
                {settings.storeAddress && (
                  <p className="text-[11px] text-slate-500 mt-1 mb-0">{settings.storeAddress}</p>
                )}
                {storeHeaderMeta && (
                  <p className="text-[10px] text-slate-500 mt-0.5 mb-0">{storeHeaderMeta}</p>
                )}
                <p className="text-xs text-slate-600 mt-1.5 mb-0">Fecha: {dateStr}</p>
              </div>

              <div className="text-xs text-slate-700 mb-3 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="m-0 flex justify-between gap-2">
                  <strong className="text-slate-600">Comprobante:</strong>
                  <span
                    className="font-mono font-bold"
                    style={{ color: settings.accentColor || '#0066ff' }}
                  >
                    #{ticketCode}
                  </span>
                </p>
                <p className="m-0 flex justify-between gap-2">
                  <strong className="text-slate-600">Cliente:</strong>
                  <span className="font-semibold text-slate-900 truncate">
                    {receiptModal.clientName || 'Cliente Mostrador'}
                  </span>
                </p>
                <p className="m-0 flex justify-between gap-2">
                  <strong className="text-slate-600">Pago:</strong>
                  <span className="font-semibold text-slate-900">
                    {receiptModal.paymentMethod || 'Efectivo'}
                  </span>
                </p>
                <p className="m-0 flex justify-between gap-2">
                  <strong className="text-slate-600">Atendido por:</strong>
                  <span className="font-semibold text-slate-900">{cashier}</span>
                </p>
              </div>

              <div className="border-t border-dashed border-slate-300 my-3.5" />

              <div className="mb-4 space-y-2.5">
                {items.map((it, idx) => (
                  <div key={idx} className="flex justify-between items-start gap-3 text-[13px]">
                    <div className="min-w-0">
                      <b className="text-slate-900 block">
                        {(it.qty || 1) > 1 ? `${it.qty}x ` : ''}
                        {it.desc}
                      </b>
                      {it.conc && <p className="text-[11px] text-slate-600 m-0">{it.conc}</p>}
                    </div>
                    <div className="font-bold text-slate-900 shrink-0 font-mono">
                      {formatCOP(it.price)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-slate-300 my-3.5" />

              {discount > 0 && (
                <div className="space-y-1 text-xs mb-2 px-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono">{formatCOP(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Descuento:</span>
                    <span className="font-mono">-{formatCOP(discount)}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center text-lg font-extrabold text-[#0a0a0a] mt-2 bg-slate-100 px-3.5 py-2.5 rounded-xl">
                <span>TOTAL:</span>
                <span className="font-mono" style={{ color: settings.accentColor || '#0066ff' }}>
                  {formatCOP(receiptModal.total)}
                </span>
              </div>

              <div className="text-center mt-5 text-[11px] text-slate-600 leading-relaxed space-y-0.5">
                {settings.receiptThankYou && (
                  <p className="m-0 font-semibold text-slate-800">{settings.receiptThankYou}</p>
                )}
                {settings.careTip && <p className="m-0">{settings.careTip}</p>}
                {settings.receiptFooterNote && (
                  <p className="m-0 italic text-slate-500">{settings.receiptFooterNote}</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Bottle Label Preview */
          <div className="space-y-3">
            {items.map((it, idx) => {
              const matched = formulas.find(
                (f) => f.fbId === it.formulaId || (it.desc || '').startsWith(f.name || '__')
              );
              const macDays =
                Number(matched?.macerationDays) || Number(settings.defaultMacerationDays) || 30;
              const readyDate = new Date(
                new Date(timestamp).getTime() + macDays * 24 * 60 * 60 * 1000
              );
              const readyStr = formatDateOnly(readyDate.toISOString());

              return (
                <div
                  key={idx}
                  className="bg-white text-[#0a0a0a] p-5 rounded-2xl border-2 border-[#0a0a0a] shadow-xl max-w-[340px] mx-auto text-center"
                >
                  <div className="flex items-center justify-center gap-2 border-b border-slate-200 pb-2 mb-2.5">
                    <span className="text-[10px] font-extrabold tracking-[0.25em] uppercase text-[#0a0a0a]">
                      {brand} · LAB
                    </span>
                  </div>
                  <h3
                    id={idx === 0 ? 'receipt-modal-title' : undefined}
                    className="text-lg font-extrabold text-[#0a0a0a]! m-0 leading-tight"
                  >
                    {it.desc}
                  </h3>
                  <p
                    className="text-[11px] font-bold mt-1 mb-2"
                    style={{ color: settings.accentColor || '#0066ff' }}
                  >
                    {it.conc || 'Extrait de Parfum'}
                  </p>
                  {settings.showNotesOnLabel !== false &&
                    matched &&
                    (matched.topNotes || matched.heartNotes || matched.baseNotes) && (
                      <p className="text-[10px] text-slate-600 mb-2.5 leading-snug">
                        {[matched.topNotes, matched.heartNotes, matched.baseNotes]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between text-[10px] font-mono text-slate-600">
                    <span>Prep: {dateOnlyStr}</span>
                    <span>Lote: #{ticketCode}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-800 mt-1">
                    {it.macerationBatchId
                      ? '✓ Lote pre-macerado listo'
                      : `Maduración óptima: ${readyStr}`}
                  </div>
                  {settings.storeSocial && (
                    <div className="text-[9px] text-slate-500 mt-1">{settings.storeSocial}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick emoji toggle for WhatsApp receipt */}
      <div className="no-print flex justify-center mt-3">
        <button
          type="button"
          onClick={() => setWaEmojisOverride(!useWaEmojis)}
          className="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-black/75 text-gray-100 border border-white/15 hover:bg-black cursor-pointer transition-colors"
        >
          {useWaEmojis ? '✨ WhatsApp con emojis: Activado' : 'WhatsApp con emojis: Desactivado'}
        </button>
      </div>

      <div className="no-print flex flex-wrap gap-2.5 justify-center mt-3 mb-2 px-1">
        <button
          type="button"
          onClick={closeReceipt}
          className="text-white bg-[#0a0a0a] hover:bg-zinc-800 border border-white/15 px-5 py-2.5 min-h-[42px] rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" /> Cerrar
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#0f9d58] hover:bg-[#0c8248] text-white px-5 py-2.5 min-h-[42px] rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors no-underline"
        >
          <i className="fa-brands fa-whatsapp text-base" aria-hidden="true" /> WhatsApp
        </a>

        <button
          type="button"
          onClick={handlePrint}
          className="sc-btn-primary rounded-full! px-5 py-2.5 min-h-[42px] text-xs sm:text-sm"
        >
          <i className="fa-solid fa-print" aria-hidden="true" />{' '}
          {viewMode === 'receipt' ? 'Imprimir Recibo' : 'Imprimir Etiqueta'}
        </button>
      </div>
    </AccessibleModal>
  );
}
