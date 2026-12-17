import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatCOP, formatShortDate, formatDateOnly } from '../../utils/formatters';
import { downloadCSV } from '../../utils/csvExport';
import ClientModal from '../modals/ClientModal';
import WhatsAppMessageModal from '../modals/WhatsAppMessageModal';
import AccessibleModal from '../common/AccessibleModal';

export default function ClientsView() {
  const {
    clients,
    salesHistory,
    syncErrors,
    retrySync,
    deleteClient,
    openReceipt,
    globalSearch,
    setGlobalSearch,
  } = useData();
  const { isAdmin } = useAuth();
  const { confirm } = useConfirm();

  const [localSearch, setLocalSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [historyClient, setHistoryClient] = useState(null);
  const [whatsAppTarget, setWhatsAppTarget] = useState(null); // { client, lastFrag }

  const effectiveSearch = localSearch || globalSearch;

  const filteredClients = useMemo(() => {
    const q = effectiveSearch.toLowerCase().trim();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.favoriteNotes || '').toLowerCase().includes(q)
    );
  }, [clients, effectiveSearch]);

  const salesByClientId = useMemo(() => {
    const map = {};
    salesHistory.forEach((s) => {
      if (!s.clientId) return;
      if (!map[s.clientId]) map[s.clientId] = [];
      map[s.clientId].push(s);
    });
    return map;
  }, [salesHistory]);

  const handleDelete = async (client) => {
    const ok = await confirm({
      title: `¿Eliminar a ${client.name}?`,
      text: 'El historial de ventas asociado permanecerá intacto.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) await deleteClient(client.fbId);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `scentcore_clientes_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Nombre', 'Teléfono', 'Correo', 'Notas Favoritas', 'Compras', 'Total Gastado'],
      filteredClients.map((c) => [
        c.name,
        c.phone,
        c.email || '',
        c.favoriteNotes || '',
        c.ordersCount || 0,
        Math.round(Number(c.totalSpent || 0)),
      ])
    );
  };

  const selectedClientSales = historyClient ? salesByClientId[historyClient.fbId] || [] : [];

  return (
    <div className="animate-fadeIn space-y-5">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight m-0 flex items-center gap-2">
            <i className="fa-solid fa-users text-[#0066ff]" aria-hidden="true" /> Clientes & CRM
            Olfativo
          </h2>
          <p className="text-sm m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Historial de fragancias compradas, notas preferidas, refills y seguimiento por WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm"
          >
            <i className="fa-solid fa-file-csv text-[#0066ff]" /> Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingClient(null);
              setModalOpen(true);
            }}
            className="sc-btn-primary px-5 py-2.5 min-h-[42px] text-sm"
          >
            <i className="fa-solid fa-user-plus" /> Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Search */}
      <div
        className="flex items-center rounded-xl px-3.5 border focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15"
        style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
      >
        <i className="fa-solid fa-search text-sm" style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={effectiveSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            if (globalSearch) setGlobalSearch('');
          }}
          placeholder="Buscar por nombre, WhatsApp o notas favoritas..."
          className="w-full py-2.5 px-2.5 bg-transparent border-none outline-none text-sm"
          style={{ color: 'var(--text-main)' }}
        />
      </div>

      {/* Sync Permission Warning */}
      {syncErrors?.clients && (
        <div className="sc-card p-4 border-amber-500/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            <b className="text-amber-600 block">
              <i className="fa-solid fa-triangle-exclamation mr-1.5" />
              Sin permiso de lectura en Firestore para &ldquo;clients&rdquo;
            </b>
            <span style={{ color: 'var(--text-muted)' }}>
              Publica las reglas actualizadas en Firebase Console y presiona Reintentar.
            </span>
          </div>
          <button
            type="button"
            onClick={retrySync}
            className="sc-btn-primary px-4 py-2 text-xs shrink-0"
          >
            <i className="fa-solid fa-rotate" /> Reintentar sincronización
          </button>
        </div>
      )}

      {/* Clients Grid */}
      {filteredClients.length === 0 ? (
        <div className="sc-card p-12 text-center" style={{ color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-user-group text-3xl block mb-2.5" />
          {clients.length > 0 && effectiveSearch ? (
            <div className="space-y-3">
              <p className="m-0">No hay clientes que coincidan con &ldquo;{effectiveSearch}&rdquo;.</p>
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setGlobalSearch('');
                }}
                className="sc-btn-secondary px-4 py-2 text-xs"
              >
                Limpiar filtro
              </button>
            </div>
          ) : (
            'No hay clientes registrados aún. Crea el primero desde aquí o en el POS.'
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((c) => {
            const clientSales = salesByClientId[c.fbId] || [];
            const lastSale = clientSales[0] || null;
            const lastFrag = lastSale?.ticketInfo?.[0]?.desc || '';
            const totalSpent = Number(c.totalSpent || 0);
            const ordersCount = Number(c.ordersCount || clientSales.length || 0);

            return (
              <div key={c.fbId} className="sc-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#0066ff]/12 text-[#0066ff] font-extrabold text-base flex items-center justify-center shrink-0">
                        {(c.name || 'C').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold m-0 truncate">{c.name}</h3>
                        <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                          <i className="fa-brands fa-whatsapp text-[#0f9d58] mr-1" />
                          {c.phone || 'Sin teléfono'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff] shrink-0">
                      {ordersCount} compra(s)
                    </span>
                  </div>

                  {c.favoriteNotes && (
                    <p
                      className="text-xs p-2.5 rounded-xl border mb-2"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--border-glass)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <b style={{ color: 'var(--text-main)' }}>Notas favoritas:</b>{' '}
                      {c.favoriteNotes}
                    </p>
                  )}

                  <div className="flex justify-between items-center text-xs mt-2">
                    <span style={{ color: 'var(--text-muted)' }}>
                      {lastFrag ? `Última: ${lastFrag}` : 'Sin compras registradas'}
                    </span>
                    <b className="text-sm font-extrabold text-[#0066ff]">
                      {formatCOP(totalSpent)}
                    </b>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHistoryClient(c)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold border hover:border-[#0066ff] cursor-pointer"
                      style={{ borderColor: 'var(--border-control)' }}
                    >
                      <i className="fa-solid fa-clock-rotate-left mr-1" /> Historial
                    </button>
                    {c.phone && (
                      <button
                        type="button"
                        onClick={() => setWhatsAppTarget({ client: c, lastFrag })}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0f9d58]/12 text-[#0f9d58] hover:bg-[#0f9d58]/20 inline-flex items-center gap-1 cursor-pointer border-0"
                      >
                        <i className="fa-brands fa-whatsapp" /> Contactar ✨
                      </button>
                    )}
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingClient(c);
                        setModalOpen(true);
                      }}
                      title="Editar cliente"
                      className="p-2 rounded-lg text-[#0066ff] hover:bg-[var(--hover-bg)] cursor-pointer"
                    >
                      <i className="fa-solid fa-pen" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        title="Eliminar cliente"
                        className="p-2 rounded-lg hover:bg-[#dc2626]/10 cursor-pointer"
                        style={{ color: 'var(--alert-adaptive)' }}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ClientModal
        open={modalOpen}
        client={editingClient}
        onClose={() => setModalOpen(false)}
      />

      <WhatsAppMessageModal
        open={Boolean(whatsAppTarget)}
        client={whatsAppTarget?.client || null}
        lastFragance={whatsAppTarget?.lastFrag || ''}
        onClose={() => setWhatsAppTarget(null)}
      />

      {/* Client Olfactory History Modal */}
      <AccessibleModal
        open={Boolean(historyClient)}
        onClose={() => setHistoryClient(null)}
        titleId="client-history-title"
        maxWidth="max-w-[560px]"
      >
        {historyClient && (
          <>
            <div
              className="flex justify-between items-center px-5 sm:px-6 py-4 border-b shrink-0"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
            >
              <div className="min-w-0">
                <h3 id="client-history-title" className="text-base sm:text-lg font-extrabold m-0 truncate">
                  Historial Olfativo · {historyClient.name}
                </h3>
                <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {historyClient.birthday ? `Cumpleaños: ${formatDateOnly(historyClient.birthday)} · ` : ''}
                  {selectedClientSales.length} pedido(s) registrado(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryClient(null)}
                className="sc-icon-btn w-9! h-9!"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3">
              {selectedClientSales.length === 0 ? (
                <p className="text-center text-sm py-8" style={{ color: 'var(--text-muted)' }}>
                  Este cliente aún no tiene compras vinculadas en el historial.
                </p>
              ) : (
                selectedClientSales.map((s) => (
                  <div
                    key={s.fbId}
                    className="p-3.5 rounded-2xl border flex justify-between items-center gap-3"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-glass)',
                    }}
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono block" style={{ color: 'var(--text-muted)' }}>
                        {formatShortDate(s.timestamp)} · {s.paymentMethod || 'Efectivo'}
                      </span>
                      <b className="text-sm block truncate">
                        {(s.ticketInfo || []).map((t) => t.desc).join(' + ')}
                      </b>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-extrabold text-sm text-[#0066ff]">
                        {formatCOP(s.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openReceipt(s)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[#0066ff]/30 text-[#0066ff] cursor-pointer"
                      >
                        Recibo
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}

