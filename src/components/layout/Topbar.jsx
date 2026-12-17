import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { isMaterialCriticalStock } from '../../utils/formatters';
import ProfileModal from '../modals/ProfileModal';

const TITLE_MAP = {
  '/dashboard': 'Dashboard',
  '/raw-materials': 'Materia Prima & Kardex',
  '/catalog': 'Catálogo de Fórmulas',
  '/maceration': 'Lotes & Maceración',
  '/sales': 'Laboratorio / POS',
  '/clients': 'Clientes & CRM',
  '/history': 'Historial de Ventas',
  '/cash': 'Caja, Arqueo & Gastos',
  '/admin': 'Administración',
};

export default function Topbar({ onOpenMobileMenu, isMobileMenuOpen }) {
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { lowStockItems, macerationBatches, nowMs, globalSearch, setGlobalSearch } = useData();
  const { user } = useAuth();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const notifRef = useRef(null);

  const userInitial = (user?.email || 'U').trim().charAt(0).toUpperCase();

  const pageTitle = TITLE_MAP[pathname] || 'Dashboard';

  const readyMaceration = useMemo(() => {
    return macerationBatches.filter(
      (b) =>
        b.status !== 'finished' &&
        Number(b.remainingMl || 0) > 0 &&
        new Date(b.readyDate || nowMs).getTime() <= nowMs
    );
  }, [macerationBatches, nowMs]);

  const totalAlerts = lowStockItems.length + readyMaceration.length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header
      className="sticky top-0 z-50 border-b transition-colors"
      style={{
        backgroundColor: 'var(--bg-topbar)',
        borderColor: 'var(--border-glass)',
      }}
    >
      <div className="flex justify-between items-center gap-3 px-4 sm:px-6 lg:px-8 py-3">
        {/* Left: Mobile Menu + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            aria-expanded={isMobileMenuOpen}
            className="sc-icon-btn lg:hidden!"
          >
            <i className="fa-solid fa-bars-staggered" aria-hidden="true" />
          </button>
          <h2
            className="text-lg sm:text-[22px] font-extrabold tracking-tight truncate m-0"
            style={{ color: 'var(--text-main)' }}
          >
            {pageTitle}
          </h2>
        </div>

        {/* Right: Search, Theme, Notifications, User Profile Button */}
        <div className="flex items-center gap-2 sm:gap-3 ml-auto">
          <div
            className="hidden md:flex items-center border rounded-full px-4 py-2 w-[260px] lg:w-[320px] focus-within:lg:w-[360px] transition-all"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-control)',
            }}
          >
            <i
              className="fa-solid fa-search mr-2.5 text-[13px]"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              aria-label="Buscar en la aplicación"
              placeholder="Buscar esencias, fórmulas, ventas..."
              className="bg-transparent border-none outline-none w-full text-[13px] placeholder:opacity-75"
              style={{ color: 'var(--text-main)' }}
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="ml-1 p-1 cursor-pointer hover:opacity-80"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Limpiar búsqueda"
              >
                <i className="fa-solid fa-xmark text-xs" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Mostrar u ocultar buscador"
            aria-expanded={mobileSearchOpen}
            className="sc-icon-btn md:hidden!"
          >
            <i
              className={`fa-solid ${mobileSearchOpen ? 'fa-xmark' : 'fa-search'}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            className="sc-icon-btn"
          >
            <i className={`fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}`} aria-hidden="true" />
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setNotifOpen((prev) => !prev);
              }}
              aria-label={`Notificaciones de alertas del laboratorio (${totalAlerts})`}
              aria-expanded={notifOpen}
              aria-haspopup="true"
              aria-controls="notif-panel"
              title="Alertas de inventario y maceración"
              className="sc-icon-btn"
            >
              <i className="fa-regular fa-bell" aria-hidden="true" />
              {totalAlerts > 0 && (
                <span
                  className="absolute -top-1 -right-1 text-white text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center border-2"
                  style={{ borderColor: 'var(--bg-topbar)', backgroundColor: 'var(--accent-brand)' }}
                >
                  {totalAlerts}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                id="notif-panel"
                role="region"
                aria-label="Alertas del Laboratorio"
                className="fixed sm:absolute top-[70px] sm:top-[calc(100%+12px)] left-4 right-4 sm:left-auto sm:right-0 sm:w-[350px] max-h-[460px] rounded-[18px] border shadow-2xl flex flex-col overflow-hidden z-[2000] animate-fadeIn"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-glass)',
                }}
              >
                <div
                  className="px-4 py-3.5 border-b flex justify-between items-center"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <h3 className="text-[15px] font-bold m-0" style={{ color: 'var(--text-main)' }}>
                    Alertas del Laboratorio
                  </h3>
                  <span className="text-[11px] text-[#0066ff] font-bold uppercase">
                    {totalAlerts === 0 ? 'Todo al día' : `${totalAlerts} Avisos`}
                  </span>
                </div>

                <div className="overflow-y-auto p-2.5 max-h-[360px]">
                  {totalAlerts === 0 ? (
                    <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                      <i
                        className="fa-solid fa-circle-check text-3xl text-[#0f9d58] block mb-2.5"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium">Todo al día en el Laboratorio</span>
                    </div>
                  ) : (
                    <>
                      {readyMaceration.map((b) => (
                        <div
                          key={b.fbId}
                          className="p-3 rounded-xl mb-1.5 flex gap-3 border border-emerald-500/20 bg-emerald-500/6"
                        >
                          <i
                            aria-hidden="true"
                            className="fa-solid fa-hourglass-end text-lg mt-0.5 text-[#0f9d58]"
                          />
                          <div className="min-w-0">
                            <b className="block text-[13px] mb-0.5" style={{ color: 'var(--text-main)' }}>
                              Lote Macerado Listo: {b.formulaName}
                            </b>
                            <p className="text-xs leading-snug m-0" style={{ color: 'var(--text-muted)' }}>
                              #{b.batchCode} ({Math.round(b.remMl || b.remainingMl || 0)} ml) ya
                              completó su maduración.
                            </p>
                          </div>
                        </div>
                      ))}

                      {lowStockItems.map((item) => {
                        const isCrit = isMaterialCriticalStock(item);
                        return (
                          <div
                            key={item.fbId}
                            className="p-3 rounded-xl mb-1.5 flex gap-3 border border-transparent hover:border-[var(--border-glass)] transition-colors"
                          >
                            <i
                              aria-hidden="true"
                              className={`fa-solid text-lg mt-0.5 ${
                                isCrit
                                  ? 'fa-fire-flame-curved text-[#dc2626]'
                                  : 'fa-triangle-exclamation text-[#0066ff]'
                              }`}
                            />
                            <div className="min-w-0">
                              <b className="block text-[13px] mb-0.5" style={{ color: 'var(--text-main)' }}>
                                {item.name}
                              </b>
                              <p className="text-xs leading-snug m-0" style={{ color: 'var(--text-muted)' }}>
                                Quedan sólo {Math.round(item.stock || 0)} {item.unit}. Se recomienda
                                pedir reposición hoy.
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileOpen(true);
            }}
            aria-label="Abrir perfil y opciones de sesión"
            title="Perfil y cierre de sesión"
            className="w-[40px] h-[40px] rounded-full text-white inline-flex items-center justify-center text-sm font-extrabold cursor-pointer transition-transform hover:scale-105 shrink-0 border-2 border-white/20"
            style={{
              backgroundColor: 'var(--accent-brand)',
              boxShadow: '0 2px 10px var(--accent-brand-ring)',
            }}
          >
            {user?.email ? userInitial : <i className="fa-solid fa-user" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div
          className="md:hidden px-4 pb-3 pt-1 border-t"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <div
            className="flex items-center rounded-full px-4 py-2 border"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-control)',
            }}
          >
            <i
              className="fa-solid fa-search mr-2.5 text-xs"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              aria-label="Buscar esencias, fórmulas, clientes o ventas"
              placeholder="Buscar esencias, fórmulas, clientes..."
              autoFocus
              className="bg-transparent border-none outline-none w-full text-sm placeholder:opacity-75"
              style={{ color: 'var(--text-main)' }}
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label="Limpiar búsqueda"
                className="ml-2 p-1 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <i className="fa-solid fa-xmark text-xs" />
              </button>
            )}
          </div>
        </div>
      )}

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </header>
  );
}
