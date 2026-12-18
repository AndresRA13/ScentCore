import React, { useState, useRef } from 'react';
import { collection, doc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { formatShortDate } from '../../utils/formatters';
import { extractPublicBranding } from '../../utils/brandDefaults';
import { downloadJSON, downloadCSV, downloadExcelWorkbook } from '../../utils/csvExport';

const BACKUP_COLLECTIONS = [
  { key: 'rawMaterials', label: 'Materia Prima', icon: 'fa-cubes-stacked' },
  { key: 'formulas', label: 'Fórmulas & Fragancias', icon: 'fa-book-open' },
  { key: 'sales', label: 'Ventas', icon: 'fa-receipt' },
  { key: 'clients', label: 'Clientes & CRM', icon: 'fa-users' },
  { key: 'macerationBatches', label: 'Lotes de Maceración', icon: 'fa-hourglass-half' },
  { key: 'stockMovements', label: 'Kardex / Movimientos', icon: 'fa-clock-rotate-left' },
  { key: 'cashSessions', label: 'Turnos de Caja', icon: 'fa-cash-register' },
  { key: 'expenses', label: 'Gastos Operativos', icon: 'fa-money-bill-transfer' },
];

const BATCH_LIMIT = 400;

function slugifyBrand(name) {
  return (
    String(name || 'scentcore')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'scentcore'
  );
}

function buildExportSheets(dataMap) {
  return [
    {
      name: 'Materia Prima',
      headers: ['ID', 'Nombre', 'Tipo', 'Unidad', 'Capacidad (ml)', 'Stock', 'Stock Mín', 'Costo Unit', 'Precio Venta', 'Lote', 'Proveedor'],
      rows: (dataMap.rawMaterials || []).map((r) => [
        r.fbId || '',
        r.name || '',
        r.type || '',
        r.unit || '',
        Number(r.capacity || 0),
        Number(r.stock || 0),
        Number(r.minStock || 0),
        Number(r.cost || 0),
        Number(r.retailPrice || 0),
        r.lotCode || '',
        r.supplier || '',
      ]),
    },
    {
      name: 'Formulas',
      headers: ['ID', 'SKU', 'Nombre', 'Género', 'Familia Olfativa', 'Inspiración', 'Días Maceración', 'Notas Salida', 'Notas Corazón', 'Notas Fondo'],
      rows: (dataMap.formulas || []).map((f) => [
        f.fbId || '',
        f.sku || '',
        f.name || '',
        f.gender || '',
        f.family || '',
        f.inspiration || '',
        Number(f.macerationDays || 0),
        f.topNotes || '',
        f.heartNotes || '',
        f.baseNotes || '',
      ]),
    },
    {
      name: 'Ventas',
      headers: ['ID', 'Fecha', 'Cliente', 'Teléfono', 'Detalle', 'Método Pago', 'Subtotal', 'Descuento', 'Total', 'Vendedor'],
      rows: (dataMap.sales || []).map((s) => [
        s.fbId || '',
        formatShortDate(s.timestamp),
        s.clientName || 'Cliente Mostrador',
        s.clientPhone || '',
        (s.ticketInfo || []).map((t) => `${(t.qty || 1) > 1 ? `${t.qty}x ` : ''}${t.desc || ''}`).join(' + '),
        s.paymentMethod || 'Efectivo',
        Number(s.subtotal ?? s.total ?? 0),
        Number(s.discount || 0),
        Number(s.total || 0),
        s.seller || '',
      ]),
    },
    {
      name: 'Clientes',
      headers: ['ID', 'Nombre', 'Teléfono', 'Correo', 'Cumpleaños', 'Notas Favoritas', 'Compras', 'Total Gastado'],
      rows: (dataMap.clients || []).map((c) => [
        c.fbId || '',
        c.name || '',
        c.phone || '',
        c.email || '',
        c.birthday || '',
        c.favoriteNotes || '',
        Number(c.ordersCount || 0),
        Number(c.totalSpent || 0),
      ]),
    },
    {
      name: 'Maceracion',
      headers: ['ID', 'Código Lote', 'Fórmula', 'Concentración', 'Total (ml)', 'Restante (ml)', 'Costo Total', 'Estado', 'Creado', 'Listo'],
      rows: (dataMap.macerationBatches || []).map((b) => [
        b.fbId || '',
        b.batchCode || '',
        b.formulaName || '',
        b.concentration || '',
        Number(b.totalMl || 0),
        Number(b.remainingMl || 0),
        Number(b.costTotal || 0),
        b.status || '',
        formatShortDate(b.createdAt),
        formatShortDate(b.readyDate),
      ]),
    },
    {
      name: 'Kardex',
      headers: ['ID', 'Fecha', 'Insumo', 'Tipo', 'Cantidad', 'Unidad', 'Motivo', 'Usuario'],
      rows: (dataMap.stockMovements || []).map((m) => [
        m.fbId || '',
        formatShortDate(m.timestamp),
        m.materialName || '',
        m.type || '',
        Number(m.delta || 0),
        m.unit || '',
        m.reason || '',
        m.userEmail || '',
      ]),
    },
    {
      name: 'Caja',
      headers: ['ID', 'Estado', 'Apertura', 'Cierre', 'Base Inicial', 'Efectivo Esperado', 'Conteo Real', 'Diferencia', 'Abierto Por'],
      rows: (dataMap.cashSessions || []).map((c) => [
        c.fbId || '',
        c.status || '',
        formatShortDate(c.openedAt),
        c.closedAt ? formatShortDate(c.closedAt) : '',
        Number(c.openingAmount || 0),
        Number(c.expectedCash || 0),
        Number(c.countedCash || 0),
        Number(c.difference || 0),
        c.openedBy || '',
      ]),
    },
    {
      name: 'Gastos',
      headers: ['ID', 'Fecha', 'Concepto', 'Categoría', 'Monto', 'Método Pago', 'Registrado Por'],
      rows: (dataMap.expenses || []).map((e) => [
        e.fbId || '',
        formatShortDate(e.timestamp),
        e.description || e.concept || '',
        e.category || '',
        Number(e.amount || 0),
        e.paymentMethod || 'Efectivo',
        e.userEmail || '',
      ]),
    },
  ];
}

function parseBackupPayload(rawJson) {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('El archivo no contiene un objeto JSON válido.');
  }
  const source =
    rawJson.collections && typeof rawJson.collections === 'object' ? rawJson.collections : rawJson;

  const collections = {};
  let totalDocs = 0;

  BACKUP_COLLECTIONS.forEach(({ key }) => {
    if (Array.isArray(source[key])) {
      const validDocs = source[key].filter((item) => item && typeof item === 'object');
      if (validDocs.length > 0) {
        collections[key] = validDocs;
        totalDocs += validDocs.length;
      }
    }
  });

  const hasSettings = Boolean(
    source.settings &&
      typeof source.settings === 'object' &&
      (source.settings.branding || source.settings.brandName)
  );
  if (hasSettings) {
    collections.settings = source.settings.branding || source.settings;
  }

  if (totalDocs === 0 && !hasSettings) {
    throw new Error('No se encontraron colecciones compatibles en este respaldo JSON.');
  }

  return {
    meta: {
      app: rawJson.meta?.app || 'Respaldo JSON',
      brandName: rawJson.meta?.brandName || 'Sin especificar',
      exportedAt: rawJson.meta?.exportedAt || null,
      exportedBy: rawJson.meta?.exportedBy || 'Desconocido',
    },
    collections,
    totalDocs,
    hasSettings,
  };
}

export default function BackupPanel() {
  const {
    rawMaterials,
    formulas,
    salesHistory,
    clients,
    macerationBatches,
    stockMovements,
    cashSessions,
    expenses,
    retrySync,
  } = useData();
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  const fileInputRef = useRef(null);

  const [exportingMode, setExportingMode] = useState(null); // 'json' | 'excel' | 'csv-<key>'
  const [restoreDraft, setRestoreDraft] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState({});
  const [restoring, setRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState('');

  const inMemoryMap = {
    rawMaterials,
    formulas,
    sales: salesHistory,
    clients,
    macerationBatches,
    stockMovements,
    cashSessions,
    expenses,
  };

  const brandSlug = slugifyBrand(settings.brandName);
  const dateTag = new Date().toISOString().slice(0, 10);

  // Pull complete collections from Firestore (avoids limit() truncation on Kardex/Caja/Gastos)
  const fetchFullSnapshotMap = async () => {
    const result = {};
    const warnings = [];

    await Promise.all(
      BACKUP_COLLECTIONS.map(async ({ key, label }) => {
        try {
          const snap = await getDocs(collection(db, key));
          result[key] = snap.docs.map((d) => ({ fbId: d.id, ...d.data() }));
        } catch (err) {
          console.warn(`Backup fallback for ${key}:`, err.message);
          result[key] = inMemoryMap[key] || [];
          warnings.push(label);
        }
      })
    );

    return { result, warnings };
  };

  const handleExportJSON = async () => {
    setExportingMode('json');
    try {
      const { result, warnings } = await fetchFullSnapshotMap();
      const counts = {};
      let total = 0;
      BACKUP_COLLECTIONS.forEach(({ key }) => {
        const len = (result[key] || []).length;
        counts[key] = len;
        total += len;
      });

      const payload = {
        meta: {
          app: 'ScentCore Software',
          formatVersion: 1,
          brandName: settings.brandName || 'ScentCore',
          exportedAt: new Date().toISOString(),
          exportedBy: user?.email || 'Administrador',
          totalDocuments: total,
          counts,
        },
        collections: {
          ...result,
          settings: {
            branding: settings,
            publicBranding: extractPublicBranding(settings),
          },
        },
      };

      downloadJSON(`${brandSlug}_respaldo_completo_${dateTag}.json`, payload);
      showToast(`Respaldo JSON descargado (${total} registros)`, 'success');

      if (warnings.length > 0) {
        await showAlert({
          icon: 'warning',
          title: 'Respaldo parcial en caché local',
          text: `No se pudo leer directo de Firestore: ${warnings.join(', ')}. Se incluyeron los registros cargados en pantalla.`,
        });
      }
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error al exportar', text: err.message });
    } finally {
      setExportingMode(null);
    }
  };

  const handleExportExcel = async () => {
    setExportingMode('excel');
    try {
      const { result, warnings } = await fetchFullSnapshotMap();
      const sheets = buildExportSheets(result);
      downloadExcelWorkbook(`${brandSlug}_base_completa_${dateTag}.xls`, sheets);
      showToast('Libro Excel (.xls) con 8 hojas descargado', 'success');

      if (warnings.length > 0) {
        await showAlert({
          icon: 'warning',
          title: 'Exportación con datos locales',
          text: `Se usaron los registros en memoria para: ${warnings.join(', ')}.`,
        });
      }
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error al exportar Excel', text: err.message });
    } finally {
      setExportingMode(null);
    }
  };

  const handleExportSingleCSV = async (colKey) => {
    setExportingMode(`csv-${colKey}`);
    try {
      const { result } = await fetchFullSnapshotMap();
      const sheets = buildExportSheets(result);
      const colIdx = BACKUP_COLLECTIONS.findIndex((c) => c.key === colKey);
      const sheet = sheets[colIdx];
      if (!sheet) return;
      downloadCSV(`${brandSlug}_${colKey}_${dateTag}.csv`, sheet.headers, sheet.rows);
      showToast(`CSV de ${sheet.name} descargado (${sheet.rows.length} filas)`, 'success');
    } catch (err) {
      await showAlert({ icon: 'error', title: 'Error al exportar CSV', text: err.message });
    } finally {
      setExportingMode(null);
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text);
      const preview = parseBackupPayload(parsedJson);
      const initialSelection = {};
      Object.keys(preview.collections).forEach((k) => {
        initialSelection[k] = true;
      });
      setRestoreDraft({ fileName: file.name, ...preview });
      setSelectedKeys(initialSelection);
    } catch (err) {
      setRestoreDraft(null);
      await showAlert({
        icon: 'error',
        title: 'Archivo de respaldo inválido',
        text: err.message || 'Verifica que sea un archivo JSON exportado desde ScentCore.',
      });
    }
  };

  const toggleSelectKey = (key) => {
    setSelectedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRestoreBackup = async () => {
    if (!restoreDraft) return;
    const chosenColKeys = BACKUP_COLLECTIONS.map((c) => c.key).filter(
      (k) => selectedKeys[k] && Array.isArray(restoreDraft.collections[k])
    );
    const restoreSettingsFlag = Boolean(selectedKeys.settings && restoreDraft.collections.settings);

    const ops = [];
    chosenColKeys.forEach((colKey) => {
      restoreDraft.collections[colKey].forEach((entry) => {
        const { fbId, id, ...rest } = entry;
        const docId = typeof fbId === 'string' && fbId.trim() ? fbId.trim() : typeof id === 'string' && id.trim() ? id.trim() : null;
        ops.push({ colKey, docId, data: rest });
      });
    });

    if (ops.length === 0 && !restoreSettingsFlag) {
      await showAlert({
        icon: 'warning',
        title: 'Selecciona al menos una colección',
        text: 'Marca los módulos que deseas restaurar.',
      });
      return;
    }

    const ok = await confirm({
      title: '¿Confirmar restauración en la nube?',
      text: `Se restaurarán/actualizarán ${ops.length} documento(s)${
        restoreSettingsFlag ? ' + la configuración de marca' : ''
      } combinándolos por ID sin borrar registros nuevos.`,
      icon: 'warning',
      confirmText: 'Sí, restaurar respaldo',
      cancelText: 'Cancelar',
    });
    if (!ok) return;

    setRestoring(true);
    let processed = 0;

    try {
      for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
        const chunk = ops.slice(i, i + BATCH_LIMIT);
        const batch = writeBatch(db);
        chunk.forEach(({ colKey, docId, data }) => {
          const ref = docId ? doc(db, colKey, docId) : doc(collection(db, colKey));
          batch.set(ref, data, { merge: true });
        });
        await batch.commit();
        processed += chunk.length;
        setRestoreProgress(`Restaurando ${processed} / ${ops.length} documentos...`);
      }

      if (restoreSettingsFlag) {
        setRestoreProgress('Actualizando personalización de marca...');
        await updateSettings(restoreDraft.collections.settings);
      }

      retrySync();
      setRestoreDraft(null);
      setSelectedKeys({});
      showToast('Respaldo restaurado correctamente', 'success');
      await showAlert({
        icon: 'success',
        title: 'Restauración completada',
        text: `Se procesaron ${processed} documento(s)${
          restoreSettingsFlag ? ' y se actualizó la marca' : ''
        } en Firestore.`,
      });
    } catch (err) {
      console.error('Restore error:', err);
      await showAlert({
        icon: 'error',
        title: 'Error durante la restauración',
        text:
          err.code === 'permission-denied' || (err.message || '').toLowerCase().includes('permissions')
            ? 'Permisos insuficientes en Firestore. Verifica que tu sesión sea admin y que las reglas estén publicadas.'
            : err.message,
      });
    } finally {
      setRestoring(false);
      setRestoreProgress('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Export Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Full JSON Backup Card */}
        <div className="sc-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-lg text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              <i className="fa-solid fa-database" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold m-0">Copia de Seguridad Completa (JSON)</h3>
              <p className="text-xs m-0 mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Descarga la estructura exacta de todas tus colecciones (incluyendo IDs, fórmulas,
                mezclas, historial completo y configuración de marca) para poder restaurar en
                cualquier momento.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(exportingMode)}
            onClick={handleExportJSON}
            className="sc-btn-primary w-full py-2.5 min-h-[44px] text-sm"
          >
            {exportingMode === 'json' ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Generando respaldo...
              </>
            ) : (
              <>
                <i className="fa-solid fa-cloud-arrow-down" aria-hidden="true" /> Descargar Respaldo
                JSON
              </>
            )}
          </button>
        </div>

        {/* Excel Multi-Sheet Export Card */}
        <div className="sc-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0f9d58]/15 text-[#0f9d58] flex items-center justify-center text-lg shrink-0">
              <i className="fa-solid fa-file-excel" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold m-0">Exportar Libro de Excel (.xls)</h3>
              <p className="text-xs m-0 mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Genera un solo archivo compatible con Microsoft Excel y Google Sheets con{' '}
                <b>8 pestañas separadas</b>: Materia Prima, Fórmulas, Ventas, Clientes, Maceración,
                Kardex, Caja y Gastos.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(exportingMode)}
            onClick={handleExportExcel}
            className="w-full py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-white bg-[#0f9d58] hover:bg-[#0c8248] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            {exportingMode === 'excel' ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Generando libro...
              </>
            ) : (
              <>
                <i className="fa-solid fa-file-excel" aria-hidden="true" /> Descargar Libro Excel
                (8 hojas)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Individual Collection Overview & Quick CSV */}
      <div className="sc-card p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base font-extrabold m-0">Módulos Incluidos & Descarga CSV Individual</h3>
          <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Registros sincronizados actualmente en pantalla (el respaldo completo consulta todo
            Firestore directamente).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BACKUP_COLLECTIONS.map((col) => {
            const count = (inMemoryMap[col.key] || []).length;
            const isBusy = exportingMode === `csv-${col.key}`;
            return (
              <div
                key={col.key}
                className="p-3.5 rounded-2xl border flex items-center justify-between gap-2.5"
                style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0"
                    style={{
                      background: 'var(--accent-brand-dim)',
                      color: 'var(--accent-brand)',
                    }}
                  >
                    <i className={`fa-solid ${col.icon}`} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <b className="text-xs block truncate">{col.label}</b>
                    <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      {count} reg.
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(exportingMode)}
                  onClick={() => handleExportSingleCSV(col.key)}
                  title={`Descargar CSV de ${col.label}`}
                  className="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer hover:border-[var(--accent-brand)] transition-colors shrink-0 disabled:opacity-50"
                  style={{ borderColor: 'var(--border-control)', background: 'var(--bg-panel)' }}
                >
                  {isBusy ? <i className="fa-solid fa-spinner fa-spin" /> : 'CSV'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Restore Section */}
      <div className="sc-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-glass)' }}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center text-base shrink-0">
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold m-0">Restaurar desde Respaldo JSON</h3>
              <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Combina y recupera documentos por ID sin eliminar los registros nuevos. Por
                seguridad, las cuentas/roles de usuarios (<code>users</code>) no se sobrescriben.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="sc-btn-secondary px-4 py-2.5 min-h-[42px] text-xs sm:text-sm shrink-0"
          >
            <i className="fa-solid fa-upload" aria-hidden="true" /> Seleccionar Archivo JSON
          </button>
        </div>

        {!restoreDraft ? (
          <div
            className="p-6 rounded-2xl border border-dashed text-center text-xs"
            style={{ borderColor: 'var(--border-control)', color: 'var(--text-muted)' }}
          >
            <i className="fa-regular fa-file-code text-2xl block mb-2 opacity-60" aria-hidden="true" />
            Carga un archivo <code>.json</code> exportado desde este panel para previsualizar qué
            colecciones contiene antes de restaurar.
          </div>
        ) : (
          <div
            className="p-4 sm:p-5 rounded-2xl border space-y-4"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <b className="text-sm block truncate">
                  <i className="fa-solid fa-file-circle-check text-[#0f9d58] mr-1.5" />
                  {restoreDraft.fileName}
                </b>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Marca: <b>{restoreDraft.meta.brandName}</b> · Fecha:{' '}
                  {restoreDraft.meta.exportedAt
                    ? formatShortDate(restoreDraft.meta.exportedAt)
                    : 'No indicada'}{' '}
                  · {restoreDraft.totalDocs} documento(s)
                </span>
              </div>

              <button
                type="button"
                disabled={restoring}
                onClick={() => {
                  setRestoreDraft(null);
                  setSelectedKeys({});
                }}
                className="text-xs font-bold text-[#dc2626] hover:bg-red-500/10 px-3 py-1.5 rounded-lg cursor-pointer self-start sm:self-auto"
              >
                Cancelar carga
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BACKUP_COLLECTIONS.filter((c) => Array.isArray(restoreDraft.collections[c.key])).map(
                (col) => (
                  <label
                    key={col.key}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
                    style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedKeys[col.key])}
                        onChange={() => toggleSelectKey(col.key)}
                        className="w-4 h-4 accent-[#0066ff] shrink-0"
                      />
                      <span className="truncate">{col.label}</span>
                    </span>
                    <span className="font-mono text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {restoreDraft.collections[col.key].length}
                    </span>
                  </label>
                )
              )}

              {restoreDraft.hasSettings && (
                <label
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-glass)' }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedKeys.settings)}
                      onChange={() => toggleSelectKey('settings')}
                      className="w-4 h-4 accent-[#0066ff] shrink-0"
                    />
                    <span className="truncate">Personalización & Marca</span>
                  </span>
                  <span className="font-mono text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                    1
                  </span>
                </label>
              )}
            </div>

            {restoreProgress && (
              <div
                className="text-xs font-bold flex items-center gap-2"
                style={{ color: 'var(--accent-brand)' }}
              >
                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                {restoreProgress}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={restoring}
                onClick={handleRestoreBackup}
                className="sc-btn-primary px-6 py-2.5 min-h-[42px] text-sm"
              >
                {restoring ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Restaurando...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" /> Restaurar
                    Selección
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

