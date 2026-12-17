import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import AccessibleModal from '../common/AccessibleModal';

export default function ProfileModal({ open, onClose }) {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { settings } = useSettings();
  const { confirm } = useConfirm();
  const [closingSession, setClosingSession] = useState(false);

  const email = user?.email || 'Sesión activa';
  const roleLabel = isAdmin ? 'Administrador General' : 'Vendedor';
  const shortName = email.includes('@') ? email.split('@')[0] : email;
  const initials = shortName.slice(0, 2).toUpperCase();
  const brand = settings.brandName || 'ScentCore';

  const handleGoAdmin = () => {
    onClose();
    navigate('/admin');
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: '¿Cerrar sesión?',
      text: `Saldrás de tu cuenta (${email}) en ${brand}.`,
      icon: 'warning',
      confirmText: 'Sí, cerrar sesión',
      cancelText: 'Seguir conectado',
      danger: true,
    });
    if (!ok) return;
    setClosingSession(true);
    try {
      onClose();
      await logout();
    } finally {
      setClosingSession(false);
    }
  };

  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="profile-modal-title"
      maxWidth="max-w-[400px]"
      zIndex="z-[2600]"
    >
      {/* Header Banner */}
      <div className="relative bg-black px-6 pt-7 pb-6 text-white text-center overflow-hidden shrink-0">
        <div
          className="absolute -top-12 -right-12 w-36 h-36 rounded-full pointer-events-none opacity-45"
          style={{
            background: `radial-gradient(circle, var(--accent-brand) 0%, transparent 70%)`,
          }}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar perfil"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>

        <div
          className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center text-xl font-extrabold text-white shadow-lg border-2 border-white/20 relative z-10"
          style={{ backgroundColor: 'var(--accent-brand)' }}
        >
          {initials}
        </div>

        <h3
          id="profile-modal-title"
          className="text-lg font-extrabold text-white! m-0 truncate relative z-10"
        >
          {roleLabel}
        </h3>
        <p className="text-xs text-zinc-300 m-0 mt-1 truncate relative z-10">{email}</p>

        <div className="mt-3 flex items-center justify-center gap-2 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-zinc-100">
            <span className="pulse-dot" />
            Sesión activa
          </span>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: 'var(--accent-brand)' }}
          >
            <i className={`fa-solid ${isAdmin ? 'fa-crown' : 'fa-store'} text-[10px]`} aria-hidden="true" />
            {isAdmin ? 'Admin' : 'Ventas'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="p-5 space-y-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-semibold cursor-pointer transition-colors hover:bg-[var(--hover-bg)]"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'var(--border-glass)',
            color: 'var(--text-main)',
          }}
        >
          <span className="flex items-center gap-3">
            <i
              className={`fa-solid ${isDark ? 'fa-sun text-amber-400' : 'fa-moon'} w-5 text-center`}
              style={!isDark ? { color: 'var(--accent-brand)' } : undefined}
              aria-hidden="true"
            />
            {isDark ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          </span>
          <span
            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: 'var(--accent-brand-dim)',
              color: 'var(--accent-brand)',
            }}
          >
            {isDark ? 'Oscuro' : 'Claro'}
          </span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={handleGoAdmin}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-semibold cursor-pointer transition-colors hover:bg-[var(--hover-bg)]"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
              color: 'var(--text-main)',
            }}
          >
            <span className="flex items-center gap-3">
              <i
                className="fa-solid fa-palette w-5 text-center"
                style={{ color: 'var(--accent-brand)' }}
                aria-hidden="true"
              />
              Administración & Marca
            </span>
            <i
              className="fa-solid fa-chevron-right text-xs"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          </button>
        )}

        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
          <button
            type="button"
            onClick={handleLogout}
            disabled={closingSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-bold text-white bg-[#dc2626] hover:bg-[#b91c1c] cursor-pointer transition-colors disabled:opacity-60"
          >
            {closingSession ? (
              <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
            ) : (
              <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
            )}
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>
    </AccessibleModal>
  );
}

