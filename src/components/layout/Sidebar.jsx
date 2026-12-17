import React, { useEffect, useMemo, useState, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useSettings } from '../../context/SettingsContext';
import { ScentCoreLogo } from '../common/ScentCoreLogo';
import ProfileDropdown from './ProfileDropdown';

const NAV_GROUPS = [
  {
    label: 'Producción & Ventas',
    items: [
      { to: '/dashboard', label: 'Resumen General', icon: 'fa-table-cells-large', adminOnly: false },
      { to: '/raw-materials', label: 'Materia Prima', icon: 'fa-cubes-stacked', adminOnly: true },
      { to: '/catalog', label: 'Catálogo de Fórmulas', icon: 'fa-book-open', adminOnly: false },
      { to: '/maceration', label: 'Lotes & Maceración', icon: 'fa-hourglass-half', adminOnly: false },
      { to: '/sales', label: 'Laboratorio / POS', icon: 'fa-mortar-pestle', adminOnly: false },
    ],
  },
  {
    label: 'Comercial & Control',
    items: [
      { to: '/clients', label: 'Clientes & CRM', icon: 'fa-users', adminOnly: false },
      { to: '/history', label: 'Historial de Ventas', icon: 'fa-receipt', adminOnly: false },
      { to: '/cash', label: 'Caja & Gastos', icon: 'fa-cash-register', adminOnly: false },
      { to: '/admin', label: 'Administración', icon: 'fa-shield-halved', adminOnly: true },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, isAdmin } = useAuth();
  const { setGlobalSearch, ticket, macerationBatches, nowMs } = useData();
  const { settings } = useSettings();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const userEmail = user?.email || 'Sesión activa';
  const userInitials = (userEmail.includes('@') ? userEmail.split('@')[0] : userEmail)
    .slice(0, 2)
    .toUpperCase();

  const readyBatchesCount = useMemo(() => {
    return macerationBatches.filter(
      (b) =>
        b.status !== 'finished' &&
        Number(b.remainingMl || 0) > 0 &&
        new Date(b.readyDate || nowMs).getTime() <= nowMs
    ).length;
  }, [macerationBatches, nowMs]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 bg-black/60 z-[999] lg:hidden backdrop-blur-xs"
        />
      )}

      <aside
        aria-label="Barra lateral de navegación"
        className={`fixed lg:static top-0 bottom-0 left-0 z-[1000] w-[268px] lg:w-[264px] bg-black border-r border-[#161618] flex flex-col pt-6 pb-5 text-white shrink-0 transition-transform duration-300 ease-out ${
          isOpen
            ? 'translate-x-0 shadow-[20px_0_50px_rgba(0,0,0,0.5)]'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-6 mb-6 flex flex-col items-center text-center gap-2.5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
            className="lg:hidden absolute right-4 top-0 w-10 h-10 rounded-full bg-white/10 text-gray-200 flex items-center justify-center cursor-pointer hover:bg-white/20"
          >
            <i className="fa-solid fa-xmark text-base" />
          </button>

          <div className="w-[48px] h-[48px] flex items-center justify-center">
            <ScentCoreLogo size={44} variant="sidebar" />
          </div>
          <div className="min-w-0 max-w-full">
            <h1 className="text-[20px] font-extrabold tracking-tight text-white! m-0 truncate">
              {settings.brandName || 'ScentCore'}
            </h1>
            {settings.showTaglineInSidebar !== false && settings.brandTagline && (
              <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-zinc-400 m-0 mt-0.5 truncate">
                {settings.brandTagline}
              </p>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Menú principal" className="px-4 mb-4 flex-1 overflow-y-auto space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
            if (!visibleItems.length) return null;

            return (
              <div key={group.label}>
                <p className="text-[10px] uppercase tracking-[1.2px] text-gray-400 mb-2.5 pl-3.5 font-bold">
                  {group.label}
                </p>

                <div className="flex flex-col gap-1">
                  {visibleItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => {
                        setGlobalSearch('');
                        onClose();
                      }}
                      className={({ isActive }) =>
                        `relative flex items-center gap-3.5 px-4 py-2.5 min-h-[42px] rounded-xl text-sm transition-all ${
                          isActive
                            ? 'bg-white/14 text-white font-bold border border-white/12'
                            : 'text-zinc-300 font-medium hover:bg-white/8 hover:text-white border border-transparent'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-[22%] bottom-[22%] w-[3px] rounded-r"
                              style={{ backgroundColor: 'var(--accent-brand)' }}
                            />
                          )}
                          <i
                            aria-hidden="true"
                            className={`fa-solid ${item.icon} text-base w-5 text-center ${
                              isActive ? 'text-white' : 'text-zinc-400'
                            }`}
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.to === '/sales' && ticket.length > 0 && (
                            <span
                              className="px-2 py-0.5 text-[10px] font-extrabold rounded-full text-white"
                              style={{ backgroundColor: 'var(--accent-brand)' }}
                            >
                              {ticket.length}
                            </span>
                          )}
                          {item.to === '/maceration' && readyBatchesCount > 0 && (
                            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-[#0f9d58] text-white">
                              {readyBatchesCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Profile Card (Click opens anchored dropdown upwards) */}
        <div className="mt-auto px-4 pt-4 border-t border-white/10">
          <div className="relative" ref={profileRef}>
            <ProfileDropdown
              open={profileOpen}
              onClose={() => setProfileOpen(false)}
              anchorRef={profileRef}
              placement="top-full"
            />

            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Abrir perfil y opciones de sesión"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left cursor-pointer transition-all group ${
                profileOpen
                  ? 'bg-white/14 border-white/25'
                  : 'bg-white/6 hover:bg-white/12 border-white/10 hover:border-white/20'
              }`}
            >
              <div className="relative shrink-0">
                <div
                  className="w-10 h-10 rounded-xl text-white font-extrabold text-xs flex items-center justify-center border border-white/20 shadow-sm"
                  style={{ backgroundColor: 'var(--accent-brand)' }}
                >
                  {userInitials}
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22c55e] border-2 border-black"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-white truncate m-0 leading-tight">
                  {isAdmin ? 'Administrador General' : 'Vendedor'}
                </p>
                <p className="text-[11px] text-zinc-400 truncate m-0 mt-0.5">{userEmail}</p>
              </div>
              <i
                className={`fa-solid fa-chevron-up text-[11px] text-zinc-400 group-hover:text-white transition-transform pr-1 ${
                  profileOpen ? 'rotate-180 text-white' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
