import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ReceiptModal from '../modals/ReceiptModal';
import { useData } from '../../context/DataContext';

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { ticket, setGlobalSearch } = useData();

  const mobileNavItems = [
    { to: '/dashboard', label: 'Resumen', icon: 'fa-table-cells-large' },
    { to: '/catalog', label: 'Fórmulas', icon: 'fa-book-open' },
    { to: '/sales', label: 'POS', icon: 'fa-mortar-pestle', badge: ticket.length },
    { to: '/history', label: 'Ventas', icon: 'fa-receipt' },
  ];

  return (
    <div
      className="flex min-h-dvh lg:h-dvh lg:overflow-hidden relative"
      style={{ backgroundColor: 'var(--bg-dark)' }}
    >
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex flex-col min-w-0 lg:overflow-y-auto scroll-smooth pb-24 md:pb-10 outline-none"
      >
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isMobileMenuOpen={mobileMenuOpen}
        />
        <div className="p-4 sm:p-6 lg:px-8 lg:py-6 flex-1">
          <Outlet />
        </div>
      </main>

      {/* Mobile Quick Bottom Navigation (< md) */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t px-1.5 py-1.5 flex items-center justify-around backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-topbar)',
          borderColor: 'var(--border-glass)',
        }}
      >
        {mobileNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setGlobalSearch('')}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-2.5 rounded-xl min-w-[54px] text-[10px] font-bold transition-colors ${
                isActive ? 'text-[#0066ff]' : ''
              }`
            }
            style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
          >
            <div className="relative">
              <i className={`fa-solid ${item.icon} text-base`} aria-hidden="true" />
              {item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 rounded-full bg-[#0066ff] text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="truncate max-w-[60px]">{item.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-2.5 rounded-xl min-w-[54px] text-[10px] font-bold cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Abrir más módulos"
        >
          <i className="fa-solid fa-bars text-base" aria-hidden="true" />
          <span>Más</span>
        </button>
      </nav>

      <ReceiptModal />
    </div>
  );
}
