import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';

export default function ProfileDropdown({
  open,
  onClose,
  anchorRef,
  placement = 'bottom-right', // 'bottom-right' | 'top-full'
}) {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { settings } = useSettings();
  const { confirm } = useConfirm();
  const [closingSession, setClosingSession] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        (!anchorRef?.current || !anchorRef.current.contains(e.target))
      ) {
        onClose();
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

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

  const positionClass =
    placement === 'top-full'
      ? 'bottom-[calc(100%+10px)] left-0 right-0 w-full'
      : 'top-[calc(100%+10px)] right-0 w-[264px] max-w-[calc(100vw-24px)]';

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Menú de perfil y sesión"
      className={`absolute ${positionClass} z-[2100] rounded-2xl border shadow-[0_18px_48px_rgba(0,0,0,0.22)] overflow-hidden animate-modalIn`}
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-glass)',
      }}
    >
      {/* Compact Header */}
      <div
        className="px-3.5 py-3 border-b flex items-center gap-2.5"
        style={{
          backgroundColor: 'var(--input-bg)',
          borderColor: 'var(--border-glass)',
        }}
      >
        <div className="relative shrink-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold text-white shadow-sm"
            style={{ backgroundColor: 'var(--accent-brand)' }}
          >
            {initials}
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2"
            style={{ borderColor: 'var(--input-bg)' }}
          />
        </div>

        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1.5 min-w-0">
            <b
              className="text-xs font-extrabold truncate block"
              style={{ color: 'var(--text-main)' }}
            >
              {roleLabel}
            </b>
            <span
              className="px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              {isAdmin ? 'Admin' : 'Ventas'}
            </span>
          </div>
          <span
            className="text-[11px] truncate block"
            style={{ color: 'var(--text-muted)' }}
          >
            {email}
          </span>
        </div>
      </div>

      {/* Menu Items */}
      <div className="p-2 space-y-1">
        <button
          type="button"
          role="menuitem"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--text-main)' }}
        >
          <span className="flex items-center gap-2.5">
            <i
              className={`fa-solid ${isDark ? 'fa-sun text-amber-400' : 'fa-moon'} w-4 text-center`}
              style={!isDark ? { color: 'var(--accent-brand)' } : undefined}
              aria-hidden="true"
            />
            {isDark ? 'Modo Claro' : 'Modo Oscuro'}
          </span>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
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
            role="menuitem"
            onClick={handleGoAdmin}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--hover-bg)]"
            style={{ color: 'var(--text-main)' }}
          >
            <span className="flex items-center gap-2.5">
              <i
                className="fa-solid fa-palette w-4 text-center"
                style={{ color: 'var(--accent-brand)' }}
                aria-hidden="true"
              />
              Administración & Marca
            </span>
            <i
              className="fa-solid fa-chevron-right text-[10px]"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          </button>
        )}

        <div className="my-1 border-t" style={{ borderColor: 'var(--border-glass)' }} />

        <button
          type="button"
          role="menuitem"
          onClick={handleLogout}
          disabled={closingSession}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors hover:bg-red-500/12 disabled:opacity-60"
          style={{ color: 'var(--alert-adaptive)' }}
        >
          {closingSession ? (
            <i className="fa-solid fa-spinner fa-spin w-4 text-center" aria-hidden="true" />
          ) : (
            <i className="fa-solid fa-right-from-bracket w-4 text-center" aria-hidden="true" />
          )}
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
}

