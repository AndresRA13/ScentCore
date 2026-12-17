import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import AccessibleModal from '../common/AccessibleModal';

function ClientModalContent({ client, onClose, onSaved }) {
  const { saveClient } = useData();
  const { showAlert } = useConfirm();

  const [name, setName] = useState(() => client?.name || '');
  const [phone, setPhone] = useState(() => client?.phone || '');
  const [email, setEmail] = useState(() => client?.email || '');
  const [birthday, setBirthday] = useState(() => client?.birthday || '');
  const [favoriteNotes, setFavoriteNotes] = useState(() => client?.favoriteNotes || '');
  const [notes, setNotes] = useState(() => client?.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        birthday: birthday || '',
        favoriteNotes: favoriteNotes.trim(),
        notes: notes.trim(),
      };
      const id = await saveClient(payload, client?.fbId || null);
      if (onSaved) onSaved({ fbId: id, ...payload });
      onClose();
      await showAlert({
        icon: 'success',
        title: client ? 'Cliente Actualizado' : 'Cliente Registrado',
      });
    } catch (err) {
      console.error(err);
      const isPerm =
        err?.code === 'permission-denied' ||
        (err?.message || '').toLowerCase().includes('permissions');
      await showAlert({
        icon: 'error',
        title: isPerm ? 'Permisos requeridos en Firestore' : 'Error al guardar cliente',
        text: isPerm
          ? 'Firebase rechazó el guardado en la colección "clients". Verifica que publicaste las nuevas reglas en Firebase Console → Firestore Database → Reglas.'
          : err.message,
      });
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
            <i className="fa-solid fa-user-plus" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="modal-client-title"
              className="text-base sm:text-lg font-extrabold m-0 truncate"
              style={{ color: 'var(--text-main)' }}
            >
              {client ? 'Editar Perfil de Cliente' : 'Nuevo Cliente ScentCore'}
            </h3>
            <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              CRM olfativo, seguimiento por WhatsApp y refills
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
                htmlFor="cl-name"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Nombre Completo
              </label>
              <input
                id="cl-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Laura Gómez"
                className="sc-input text-sm font-medium"
              />
            </div>

            <div>
              <label
                htmlFor="cl-phone"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                WhatsApp / Teléfono
              </label>
              <input
                id="cl-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. 3001234567"
                className="sc-input text-sm font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cl-email"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Correo (Opcional)
              </label>
              <input
                id="cl-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@correo.com"
                className="sc-input text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="cl-bday"
                className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Cumpleaños (Opcional)
              </label>
              <input
                id="cl-bday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="sc-input text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cl-fav"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Notas / Familias Preferidas
            </label>
            <input
              id="cl-fav"
              type="text"
              value={favoriteNotes}
              onChange={(e) => setFavoriteNotes(e.target.value)}
              placeholder="Ej. Amaderados, Vainilla, Cítricos frescos"
              className="sc-input text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="cl-notes"
              className="block mb-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Observaciones
            </label>
            <textarea
              id="cl-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferencias de fijación o envase habitual..."
              className="sc-input text-sm resize-none"
            />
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
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
          >
            {saving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Guardar Cliente'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function ClientModal({ open, client = null, onClose, onSaved = null }) {
  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="modal-client-title"
      maxWidth="max-w-[540px]"
    >
      {open && (
        <ClientModalContent
          key={client?.fbId || 'new'}
          client={client}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </AccessibleModal>
  );
}

