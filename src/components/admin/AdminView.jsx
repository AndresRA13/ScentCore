import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { formatCOP, formatShortDate } from '../../utils/formatters';
import { downloadCSV } from '../../utils/csvExport';
import BrandSettingsPanel from './BrandSettingsPanel';
import BackupPanel from './BackupPanel';
import FilterSelect from '../common/FilterSelect';

export default function AdminView() {
  const { usersList, updateUserRole, rawMaterials, salesHistory, clients, expenses } = useData();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('team'); // 'team' | 'branding' | 'backup'
  const [updatingId, setUpdatingId] = useState(null);
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'vendedor'
  const [searchQuery, setSearchQuery] = useState('');

  const { adminCount, vendorCount, filteredUsers } = useMemo(() => {
    let admins = 0;
    let vendors = 0;
    usersList.forEach((u) => {
      if (u.role === 'admin') admins += 1;
      else vendors += 1;
    });

    const q = searchQuery.toLowerCase().trim();
    const list = usersList
      .filter((u) => {
        const isAdm = u.role === 'admin';
        if (roleFilter === 'admin' && !isAdm) return false;
        if (roleFilter === 'vendedor' && isAdm) return false;
        if (!q) return true;
        return (
          (u.email || '').toLowerCase().includes(q) ||
          (u.role || '').toLowerCase().includes(q) ||
          (u.fbId || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (a.role !== 'admin' && b.role === 'admin') return 1;
        return (a.email || '').localeCompare(b.email || '');
      });

    return { adminCount: admins, vendorCount: vendors, filteredUsers: list };
  }, [usersList, roleFilter, searchQuery]);

  const handleToggleRole = async (targetUser) => {
    const isCurrentlyAdmin = targetUser.role === 'admin';
    const nextRole = isCurrentlyAdmin ? 'vendedor' : 'admin';

    const ok = await confirm({
      title: isCurrentlyAdmin ? '¿Cambiar rol a Vendedor?' : '¿Ascender a Administrador?',
      text: `${targetUser.email || targetUser.fbId} pasará a tener permisos de ${nextRole}.`,
      icon: 'warning',
      confirmText: 'Sí, actualizar rol',
      cancelText: 'Cancelar',
    });
    if (!ok) return;

    setUpdatingId(targetUser.fbId);
    try {
      await updateUserRole(targetUser.fbId, nextRole);
      showToast(`Rol actualizado a ${nextRole}`, 'success');
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportAllSales = () => {
    downloadCSV(
      `scentcore_ventas_completas_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Fecha', 'Cliente', 'Detalle', 'Pago', 'Subtotal', 'Descuento', 'Total', 'Vendedor'],
      salesHistory.map((s) => [
        formatShortDate(s.timestamp),
        s.clientName || 'Cliente Mostrador',
        (s.ticketInfo || []).map((t) => t.desc).join(' + '),
        s.paymentMethod || 'Efectivo',
        s.subtotal ?? s.total,
        s.discount || 0,
        s.total,
        s.seller,
      ])
    );
  };

  const getInitials = (emailStr) => {
    if (!emailStr) return 'U';
    return emailStr.trim().charAt(0).toUpperCase();
  };

  const getRoleLabel = (role) => {
    if (role === 'admin') return 'Administrador';
    if (role === 'vendedor') return 'Vendedor';
    return 'Usuario';
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-shield-halved text-[#0066ff]" aria-hidden="true" /> Panel de
            Administración
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Personalización de marca, equipo, permisos y exportación contable general.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAllSales}
          className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-file-csv text-[#0066ff]" aria-hidden="true" /> Exportar Ventas
          Totales
        </button>
      </div>

      {/* Main Section Tabs */}
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`sc-tab-btn ${activeTab === 'team' ? 'active' : ''}`}
        >
          <i className="fa-solid fa-users-gear" aria-hidden="true" /> Equipo & Permisos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('branding')}
          className={`sc-tab-btn ${activeTab === 'branding' ? 'active' : ''}`}
        >
          <i className="fa-solid fa-palette" aria-hidden="true" /> Personalización & Marca
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`sc-tab-btn ${activeTab === 'backup' ? 'active' : ''}`}
        >
          <i className="fa-solid fa-database" aria-hidden="true" /> Respaldo & Datos
        </button>
      </div>

      {activeTab === 'branding' ? (
        <BrandSettingsPanel />
      ) : activeTab === 'backup' ? (
        <BackupPanel />
      ) : (
        <>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sc-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#0066ff]/12 text-[#0066ff] flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-users-gear" aria-hidden="true" />
          </div>
          <div>
            <span
              className="text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--text-muted)' }}
            >
              Miembros en Equipo
            </span>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{usersList.length}</h3>
          </div>
        </div>

        <div className="sc-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#0a0a0a] text-white flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-user-shield" aria-hidden="true" />
          </div>
          <div>
            <span
              className="text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--text-muted)' }}
            >
              Administradores
            </span>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{adminCount}</h3>
          </div>
        </div>

        <div className="sc-card p-5 flex items-center gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0"
            style={{
              background: isDark ? 'rgba(59,130,246,0.16)' : 'rgba(0,51,160,0.1)',
              color: 'var(--cobalt-adaptive)',
            }}
          >
            <i className="fa-solid fa-cubes" aria-hidden="true" />
          </div>
          <div>
            <span
              className="text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--text-muted)' }}
            >
              Insumos & Clientes
            </span>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">
              {rawMaterials.length} <span className="text-sm font-semibold opacity-60">/ {clients.length}</span>
            </h3>
          </div>
        </div>

        <div className="sc-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#dc2626]/12 text-[#dc2626] flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-money-bill-transfer" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span
              className="text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--text-muted)' }}
            >
              Total Gastos Reg.
            </span>
            <h3 className="text-xl font-extrabold m-0 mt-0.5 text-[#0066ff] truncate">
              {formatCOP(expenses.reduce((a, b) => a + Number(b.amount || 0), 0))}
            </h3>
          </div>
        </div>
      </div>

      {/* Team & Permissions Section */}
      <div className="sc-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
          <div>
            <h3 className="text-lg font-extrabold m-0">Equipo & Permisos</h3>
            <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Administra quién tiene acceso completo de laboratorio o perfil operativo de ventas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            {/* Role Filter Select */}
            <FilterSelect
              value={roleFilter}
              onChange={setRoleFilter}
              ariaLabel="Filtrar usuarios por rol"
              icon="fa-user-tag"
              className="sm:w-[205px]"
              options={[
                { value: 'all', label: `Todos (${usersList.length})` },
                { value: 'admin', label: `Admins (${adminCount})` },
                { value: 'vendedor', label: `Vendedores (${vendorCount})` },
              ]}
            />

            {/* Search Input */}
            <div
              className="flex items-center rounded-xl px-3 border sm:w-[240px] focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <i
                className="fa-solid fa-search text-xs"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar usuario por correo"
                placeholder="Buscar correo..."
                className="w-full py-2 px-2 bg-transparent border-none outline-none text-sm"
                style={{ color: 'var(--text-main)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="p-1 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-xmark text-xs" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div
          className="hidden md:block rounded-2xl border overflow-hidden"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 min-w-[640px]">
              <thead>
                <tr
                  className="text-left text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                    color: isDark ? '#a1a7b3' : '#4b5563',
                  }}
                >
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Usuario
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Rol / Permisos
                  </th>
                  <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                    Registro
                  </th>
                  <th
                    className="py-3 px-4 text-right border-b"
                    style={{ borderColor: 'var(--border-glass)' }}
                  >
                    Gestión de Acceso
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-center py-10 text-sm"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <i className="fa-solid fa-user-slash text-2xl block mb-2" />
                      No hay usuarios que coincidan con el filtro seleccionado.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.fbId === user?.uid;
                    const isRoleAdmin = u.role === 'admin';
                    return (
                      <tr
                        key={u.fbId}
                        className="hover:bg-[var(--hover-bg)] transition-colors text-sm"
                      >
                        <td
                          className="py-3.5 px-4 border-b"
                          style={{ borderColor: 'var(--border-glass)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 ${
                                isRoleAdmin
                                  ? 'bg-[#0066ff] text-white'
                                  : 'bg-[#0a0a0a] text-white'
                              }`}
                            >
                              {getInitials(u.email)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold truncate">{u.email || u.fbId}</span>
                                {isSelf && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0066ff]/12 text-[#0066ff] border border-[#0066ff]/20">
                                    Sesión actual
                                  </span>
                                )}
                              </div>
                              <span
                                className="text-[11px] font-mono block truncate"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                ID: {u.fbId.substring(0, 12)}...
                              </span>
                            </div>
                          </div>
                        </td>

                        <td
                          className="py-3.5 px-4 border-b whitespace-nowrap"
                          style={{ borderColor: 'var(--border-glass)' }}
                        >
                          {isRoleAdmin ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#0066ff]/12 text-[#0066ff] border border-[#0066ff]/25">
                              <i className="fa-solid fa-crown text-[10px]" aria-hidden="true" />{' '}
                              Administrador
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                              style={{
                                background: 'var(--input-bg)',
                                borderColor: 'var(--border-glass)',
                                color: 'var(--text-main)',
                              }}
                            >
                              <i className="fa-solid fa-user text-[10px]" aria-hidden="true" />{' '}
                              {getRoleLabel(u.role)}
                            </span>
                          )}
                        </td>

                        <td
                          className="py-3.5 px-4 border-b font-mono text-xs whitespace-nowrap"
                          style={{
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-glass)',
                          }}
                        >
                          {u.createdAt ? formatShortDate(u.createdAt) : 'Registrado'}
                        </td>

                        <td
                          className="py-3.5 px-4 border-b text-right whitespace-nowrap"
                          style={{ borderColor: 'var(--border-glass)' }}
                        >
                          {isSelf ? (
                            <span
                              className="text-xs font-semibold italic"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Tu cuenta
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingId === u.fbId}
                              onClick={() => handleToggleRole(u)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-all disabled:opacity-50 ${
                                isRoleAdmin
                                  ? 'sc-btn-secondary'
                                  : 'sc-btn-primary'
                              }`}
                            >
                              {updatingId === u.fbId ? (
                                <i className="fa-solid fa-spinner fa-spin" />
                              ) : isRoleAdmin ? (
                                <>
                                  <i className="fa-solid fa-arrow-down" aria-hidden="true" /> Pasar
                                  a Vendedor
                                </>
                              ) : (
                                <>
                                  <i className="fa-solid fa-arrow-up" aria-hidden="true" /> Ascender
                                  a Admin
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Cards View (< md) */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filteredUsers.length === 0 ? (
            <div
              className="p-8 text-center text-sm rounded-2xl border"
              style={{ borderColor: 'var(--border-glass)', color: 'var(--text-muted)' }}
            >
              No hay usuarios que coincidan con el filtro.
            </div>
          ) : (
            filteredUsers.map((u) => {
              const isSelf = u.fbId === user?.uid;
              const isRoleAdmin = u.role === 'admin';
              return (
                <div
                  key={u.fbId}
                  className="p-4 rounded-2xl border space-y-3"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 ${
                        isRoleAdmin ? 'bg-[#0066ff] text-white' : 'bg-[#0a0a0a] text-white'
                      }`}
                    >
                      {getInitials(u.email)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <b className="text-sm block truncate">{u.email || u.fbId}</b>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {u.createdAt ? formatShortDate(u.createdAt) : 'Usuario registrado'}
                      </span>
                    </div>
                    {isRoleAdmin ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#0066ff]/12 text-[#0066ff] shrink-0">
                        Admin
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/10 dark:bg-white/10 shrink-0">
                        {getRoleLabel(u.role)}
                      </span>
                    )}
                  </div>

                  {!isSelf && (
                    <div
                      className="pt-2 border-t flex justify-end"
                      style={{ borderColor: 'var(--border-glass)' }}
                    >
                      <button
                        type="button"
                        disabled={updatingId === u.fbId}
                        onClick={() => handleToggleRole(u)}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                          isRoleAdmin ? 'sc-btn-secondary' : 'sc-btn-primary'
                        }`}
                      >
                        {isRoleAdmin ? 'Pasar a Vendedor' : 'Ascender a Admin'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
