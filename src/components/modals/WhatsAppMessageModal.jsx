import React, { useState, useRef } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import {
  WHATSAPP_CRM_TEMPLATES,
  WHATSAPP_EMOJI_BAR,
  buildClientWhatsAppMessage,
  buildWhatsAppSendUrl,
} from '../../utils/whatsapp';
import AccessibleModal from '../common/AccessibleModal';

function WhatsAppComposerBody({ client, lastFragance, onClose }) {
  const { settings } = useSettings();
  const { showToast } = useToast();
  const textAreaRef = useRef(null);

  const [templateId, setTemplateId] = useState('refill');
  const [useEmojis, setUseEmojis] = useState(settings.whatsappUseEmojis !== false);
  const [message, setMessage] = useState(() =>
    buildClientWhatsAppMessage({
      client,
      lastFragance,
      templateId: 'refill',
      settings: { ...settings, whatsappUseEmojis: settings.whatsappUseEmojis !== false },
    })
  );

  const rebuildMessage = (nextTemplate, nextEmojis) => {
    setMessage(
      buildClientWhatsAppMessage({
        client,
        lastFragance,
        templateId: nextTemplate,
        settings: { ...settings, whatsappUseEmojis: nextEmojis },
      })
    );
  };

  const handleTemplateChange = (nextId) => {
    setTemplateId(nextId);
    rebuildMessage(nextId, useEmojis);
  };

  const handleToggleEmojis = () => {
    const next = !useEmojis;
    setUseEmojis(next);
    rebuildMessage(templateId, next);
  };

  const handleInsertEmoji = (emoji) => {
    const el = textAreaRef.current;
    if (!el) {
      setMessage((prev) => `${prev}${emoji}`);
      return;
    }
    const start = el.selectionStart ?? message.length;
    const end = el.selectionEnd ?? message.length;
    const next = `${message.slice(0, start)}${emoji}${message.slice(end)}`;
    setMessage(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 0);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showToast('Mensaje copiado al portapapeles', 'success');
    } catch {
      showToast('No se pudo copiar automáticamente', 'error');
    }
  };

  const waUrl = buildWhatsAppSendUrl(client?.phone, message, settings.whatsappCountryCode);

  return (
    <>
      <div
        className="flex justify-between items-center px-5 sm:px-6 py-4 border-b shrink-0"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0f9d58]/15 text-[#0f9d58] flex items-center justify-center text-xl shrink-0">
            <i className="fa-brands fa-whatsapp" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="wa-modal-title" className="text-base sm:text-lg font-extrabold m-0 truncate">
              Enviar WhatsApp · {client?.name}
            </h3>
            <p className="text-xs m-0 mt-0.5 font-mono" style={{ color: 'var(--text-muted)' }}>
              {client?.phone || 'Sin teléfono'}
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

      <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
        {/* Templates */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Elige una plantilla
            </span>
            <button
              type="button"
              onClick={handleToggleEmojis}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-all ${
                useEmojis
                  ? 'bg-[#0f9d58]/15 text-[#0f9d58] border-[#0f9d58]/30'
                  : 'border-[var(--border-control)]'
              }`}
            >
              {useEmojis ? '✨ Emojis activos' : 'Texto sin emojis'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {WHATSAPP_CRM_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleTemplateChange(tpl.id)}
                className={`sc-tab-btn text-xs! ${templateId === tpl.id ? 'active' : ''}`}
              >
                <i className={`fa-solid ${tpl.icon}`} aria-hidden="true" /> {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Emoji Bar */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
            Insertar emojis rápidos
          </span>
          <div
            className="flex flex-wrap gap-1.5 p-2 rounded-xl border"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            {WHATSAPP_EMOJI_BAR.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => handleInsertEmoji(em)}
                title={`Insertar ${em}`}
                className="w-9 h-9 rounded-lg text-lg flex items-center justify-center hover:bg-[var(--hover-bg)] cursor-pointer transition-transform active:scale-90"
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* Editable Text */}
        <div>
          <label
            htmlFor="wa-message-editor"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1.5"
            style={{ color: 'var(--text-muted)' }}
          >
            Mensaje personalizable
          </label>
          <textarea
            id="wa-message-editor"
            ref={textAreaRef}
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="sc-input text-sm leading-relaxed resize-y"
          />
        </div>
      </div>

      <div
        className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2.5 px-5 sm:px-6 py-4 border-t shrink-0"
        style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
      >
        <button
          type="button"
          onClick={handleCopy}
          className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm"
        >
          <i className="fa-regular fa-copy" /> Copiar Texto
        </button>

        <div className="flex flex-col-reverse sm:flex-row gap-2">
          <button
            type="button"
            onClick={onClose}
            className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm"
          >
            Cerrar
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#0f9d58] hover:bg-[#0c8248] text-white px-5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 no-underline transition-colors"
          >
            <i className="fa-brands fa-whatsapp text-base" aria-hidden="true" /> Enviar por WhatsApp
          </a>
        </div>
      </div>
    </>
  );
}

export default function WhatsAppMessageModal({ open, client, lastFragance = '', onClose }) {
  return (
    <AccessibleModal
      open={Boolean(open && client)}
      onClose={onClose}
      titleId="wa-modal-title"
      maxWidth="max-w-[560px]"
    >
      {open && client && (
        <WhatsAppComposerBody
          key={`${client.fbId}-${lastFragance}`}
          client={client}
          lastFragance={lastFragance}
          onClose={onClose}
        />
      )}
    </AccessibleModal>
  );
}

