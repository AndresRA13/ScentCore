# ScentCore — Software de Alta Perfumería & Laboratorio

![React](https://img.shields.io/badge/React-19.3-blue?logo=react&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?logo=tailwindcss&style=flat-square)
![Firebase](https://img.shields.io/badge/Firebase_Firestore-v13.5-FFCA28?logo=firebase&style=flat-square)
![Chart.js](https://img.shields.io/badge/Chart.js-4.6-FF6384?logo=chartdotjs&style=flat-square)
![Build](https://img.shields.io/badge/Build-Passing-brightgreen?style=flat-square)

**ScentCore** es una aplicación web progresiva (**PWA**) profesional diseñada para **casas de alta perfumería artesanal, laboratorios de dosificación y tiendas boutique de fragancias**.

Construida con **React 19**, **Vite 8**, **Tailwind CSS v4**, **Chart.js** y sincronización en tiempo real mediante **Firebase Cloud Firestore & Authentication**. Cuenta con diseño ejecutivo en negro, blanco, gris y color de acento personalizable, modo claro/oscuro persistente, experiencia totalmente adaptable (escritorio, tablet y móvil) y sistema **marca blanca** adaptable a cualquier perfumería.

---

## ✨ Módulos y Funcionalidades

### 1. 📊 Resumen General & Analítica en Vivo (`/dashboard`)
- **KPIs en tiempo real**: ingresos, utilidad estimada, volumen de ventas, tickets y alertas críticas.
- **Filtros por periodo** con selector desplegable compacto (`Hoy`, `Últimos 15 Días`, `Mes Actual`, `Todo el Año`) y selección por mes/año o rango personalizado.
- **Gráficas interactivas con Chart.js**: evolución de ventas y distribución comercial.
- **Alertas del laboratorio**: monitoreo de insumos en stock bajo/crítico y lotes de maceración listos para venta.

### 2. 🧪 Bodega de Materia Prima & Kardex (`/raw-materials` — *Solo Admin*)
- Registro de esencias, alcohol portador, fijadores, frascos, tapas/válvulas y empaques.
- Control de **stock mínimo personalizado**, código de lote, proveedor y **costo promedio ponderado** al reabastecer.
- **Kardex de movimientos**: historial auditable de entradas, salidas por venta, maceración, mermas y reintegros por anulación.
- **Selector clasificador por categoría** con conteos y exportación a **CSV**.

### 3. 📚 Catálogo de Fórmulas & Fragancias (`/catalog`)
- Biblioteca olfativa con SKU, género, inspiración, familia olfativa, días de maceración y pirámide (**Salida · Corazón · Fondo**).
- Soporte para **mezclas de autor** (múltiples esencias combinadas por porcentaje).
- **Selectores desplegables** de género y familia olfativa junto al buscador.

### 4. ⏳ Lotes & Control de Maceración (`/maceration`)
- Preparación de pre-mezclas en tanque madre con cálculo y descuento automático de esencias, alcohol y fijador.
- Conteo regresivo de maduración y clasificación por estado (`Todos`, `En Reposo`, `Listos para Venta`, `Agotados`).
- Notificaciones automáticas en barra lateral y campana superior cuando un lote alcanza su maduración óptima.
- Despacho directo de ml pre-macerados desde el punto de venta.

### 5. 🧴 Laboratorio / Punto de Venta POS (`/sales`)
- Flujo guiado de **3 pasos**: `1. Selección Olfativa` → `2. Formulación Química` → `3. Cobro & Salida`.
- **Dosificación exacta en tiempo real** según concentración (`70%` personalizable, `40%`, `30%`, `20%`) y aditivos (fijador / feromonas / puro).
- **Modo Envase de Bodega y Modo Refill / Recarga** (con descuento porcentual configurable cuando el cliente trae su frasco).
- Opción de formular desde **bodega** o desde un **lote pre-macerado**.
- Descuento **atómico con `writeBatch`** en Firestore, selección de cliente CRM, descuentos (`$` o `%`), múltiples métodos de pago (`Efectivo`, `Nequi / Daviplata`, `Transferencia`, `Tarjeta`).
- **Modal de comprobante y etiqueta de frasco**: impresión limpia (`window.print()`) y envío directo por **WhatsApp con emojis**.

### 6. 👥 Clientes & CRM Olfativo (`/clients`)
- Fichas de clientes con teléfono/WhatsApp, correo, cumpleaños, notas favoritas, total gastado y número de compras.
- **Historial olfativo por cliente** con reimpresión de recibos.
- **Compositor de WhatsApp con emojis**:
  - 4 plantillas listas: **Seguimiento & Refill**, **Cumpleaños / VIP**, **Nuevas Esencias** y **Agradecimiento VIP**.
  - Interruptor de emojis, barra de emojis rápidos para insertar con un clic, botón para copiar el texto y envío por `api.whatsapp.com/send`.
- Resiliencia de sincronización con estado optimista y botón **`Reintentar sincronización`** ante permisos pendientes en Firestore.
- Exportación a **CSV**.

### 7. 🧾 Historial de Ventas & Auditoría (`/history`)
- Registro completo con cliente, fragancia, método de pago, descuento, ingreso y (para admin) costo y utilidad neta.
- **Selector clasificador por método de pago** junto al buscador.
- Reimpresión de recibo/etiqueta y **anulación de venta** con opción de **reintegrar el stock** automáticamente a bodega y lotes macerados.
- Exportación a **CSV**.

### 8. 💵 Caja, Arqueo & Gastos (`/cash`)
- Apertura y cierre de turnos de caja con cálculo de arqueo esperado.
- Registro y clasificación de gastos operativos con seguimiento desde el panel de administración.

### 9. 🛡️ Administración, Equipo, Marca & Respaldos (`/admin` — *Solo Admin*)
- **Equipo & Permisos**: tabla y tarjetas móviles con selector de rol (`Todos`, `Admins`, `Vendedores`), búsqueda, cambio de rol (`admin` / `vendedor`) y exportación de ventas completas a CSV.
- **Personalización & Marca (Marca Blanca)** con vista previa en vivo y **Login público**:
  - **Identidad visual**: nombre de la perfumería, eslogan, prefijo de comprobantes, color de acento (presets o selector libre) y 4 estilos de logotipo (**Original**, **Ícono**, **Iniciales** o **Subir imagen** PNG/JPG/WebP/SVG / URL con optimización automática).
  - **Marca blanca antes de iniciar sesión (`settings/publicBranding`)**: expone únicamente nombre, eslogan, logotipo/ícono personalizado y color de acento para que el **Login** y el **Loader** reflejen tu perfumería desde el primer instante, manteniendo privados los demás parámetros comerciales.
  - **Tienda, recibos y etiquetas**: teléfono, dirección, NIT/RUT, Instagram/web, mensaje de agradecimiento, nota de pie/refill, tip de conservación y opción de notas olfativas en la etiqueta.
  - **WhatsApp & CRM**: interruptor global de emojis, notas olfativas, datos de tienda, tip de cuidado y texto base de seguimiento.
  - **País, moneda y laboratorio**: presets (`COP`, `MXN`, `CLP`, `PEN`, `ARS`, `USD`, `EUR`, `DOP`), indicativo de WhatsApp, decimales, días de maceración por defecto, `%` de descuento **Refill** y nombre de la concentración máxima.
- **Respaldo & Datos** (`BackupPanel`):
  - **Copia de Seguridad Completa (JSON)**: consulta directa a Firestore de las 8 colecciones (`rawMaterials`, `formulas`, `sales`, `clients`, `macerationBatches`, `stockMovements`, `cashSessions`, `expenses`) + configuración de marca, conservando todos los IDs.
  - **Exportar Libro de Excel (`.xls`)**: genera un archivo SpreadsheetML multi-hoja con **8 pestañas separadas** listas para Microsoft Excel y Google Sheets.
  - **Descarga CSV Individual**: botón rápido por módulo sin límite de registros en pantalla.
  - **Restauración Selectiva desde JSON**: vista previa de archivo, selección de colecciones a recuperar y escritura por lotes (`writeBatch` con `merge: true`) por ID sin sobrescribir cuentas de `users`.

---

## 🎨 Interfaz, UX & Accesibilidad
- **Diseño ejecutivo adaptable**: tema claro y oscuro persistentes con variables CSS nativas.
- **Menú desplegable de perfil** (`ProfileDropdown`) desde el navbar (hacia abajo) y la barra lateral (hacia arriba) con cambio rápido de tema, acceso a administración y cierre de sesión con confirmación.
- **Preloader & Loader temático de perfumería**: frasco de vidrio animado con esencia líquida ondulante y rocío desde el atomizador, adaptado al nombre y color de acento de la marca.
- **Pantalla de Acceso Marca Blanca (`LoginPage`)**: muestra el logotipo o ícono personalizado configurado desde antes de iniciar sesión (tanto en el panel de escritorio como en el formulario y la cabecera móvil).
- **Accesibilidad**: modales renderizados con portal (`AccessibleModal`), cierre con `Escape`, restauración de foco, enlace `skip-link`, `focus-visible` y soporte para `prefers-reduced-motion`.
- **PWA Instalable**: `manifest.json`, iconos multi-resolución y `service-worker.js` con caché de assets estáticos sin interferir con Firestore.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología | Uso |
| :--- | :--- | :--- |
| **Frontend** | React 19.3 + Vite 8.4 | SPA modular rápida con code splitting (`vendor`, `firebase`, `chart`) |
| **Estilos** | Tailwind CSS v4.3 | Design system con tokens CSS dinámicos (`--accent-brand`, modo claro/oscuro) |
| **Enrutamiento** | React Router DOM v7.18 | Rutas protegidas por autenticación y rol (`adminOnly`) |
| **Base de Datos** | Firebase Cloud Firestore v13.5 | Sincronización en tiempo real y escrituras atómicas (`writeBatch`) |
| **Autenticación** | Firebase Authentication v13.5 | Inicio de sesión, registro y recuperación de contraseña |
| **Gráficos** | Chart.js v4.6 | Analítica visual del dashboard |
| **Iconos & Fuentes** | FontAwesome 6.5 + Plus Jakarta Sans / Inter | Iconografía vectorial y tipografía de alta legibilidad |

---

## 📂 Estructura del Proyecto

```text
src/
├── components/
│   ├── admin/           # AdminView, BrandSettingsPanel (marca blanca) y BackupPanel (respaldos JSON/Excel)
│   ├── auth/            # ProtectedRoute (autenticación y roles)
│   ├── cash/            # CashRegisterView (turnos, arqueos y gastos)
│   ├── catalog/         # CatalogView (fórmulas y mezclas de autor)
│   ├── clients/         # ClientsView (CRM olfativo)
│   ├── common/          # AccessibleModal, FilterSelect, ScentCoreLogo, ScentCoreLoader
│   ├── dashboard/       # DashboardView (KPIs y gráficas Chart.js)
│   ├── history/         # HistoryView (auditoría y anulaciones)
│   ├── inventory/       # RawMaterialsView (materia prima y Kardex)
│   ├── layout/          # AppLayout, Sidebar, Topbar, ProfileDropdown
│   ├── maceration/      # MacerationView (lotes y conteo de maduración)
│   ├── modals/          # Material, Restock, StockMovement, Formula, Maceration, Client, Receipt, WhatsApp
│   └── pos/             # PosView (dosificación, refill y facturación)
├── context/
│   ├── AuthContext.jsx      # Sesión y rol de usuario
│   ├── ConfirmContext.jsx   # Alertas y confirmaciones con portal
│   ├── DataContext.jsx      # Listeners de Firestore, CRUD y writeBatch
│   ├── SettingsContext.jsx  # Personalización de marca, tema de acento y moneda
│   ├── ThemeContext.jsx     # Modo claro/oscuro y prompt PWA
│   └── ToastContext.jsx     # Notificaciones toast flotantes
├── firebase/
│   └── config.js            # Configuración de Firebase Auth y Firestore
├── pages/
│   └── LoginPage.jsx        # Acceso, registro y recuperación de clave
├── utils/
│   ├── brandDefaults.js     # Defaults de marca, presets de moneda, colores e íconos
│   ├── csvExport.js         # Exportación CSV, JSON y libro Excel (.xls multi-hoja)
│   ├── formatters.js        # Formateo multi-moneda, fechas y umbrales de stock
│   └── whatsapp.js          # Generación de mensajes/plantillas con emojis
├── App.jsx                  # Definición de rutas
├── index.css                # Sistema de diseño, animaciones y estilos de impresión
└── main.jsx                 # Punto de entrada y registro de Service Worker
```

---

## 🚀 Instalación y Scripts

### Prerrequisitos
- **Node.js** v18+ (recomendado v20+)
- **npm**

### Pasos
1. **Entrar al directorio del proyecto**:
   ```bash
   cd "e:\Development\ScentCore Software"
   ```
2. **Instalar dependencias**:
   ```bash
   npm install
   ```
3. **Iniciar en desarrollo**:
   ```bash
   npm run dev
   ```
   Disponible en `http://localhost:5173`.
4. **Validar lint**:
   ```bash
   npm run lint
   ```
5. **Compilar para producción**:
   ```bash
   npm run build
   ```
   Ejecuta `vite build && node copy-404.js`, generando `dist/` y `dist/404.html` listo para Netlify, Vercel, Firebase Hosting o GitHub Pages.
6. **Previsualizar build**:
   ```bash
   npm run preview
   ```
7. **Publicar en GitHub Pages**:
   ```bash
   npm run deploy
   ```

---

## 🔒 Configuración y Reglas de Cloud Firestore

La configuración de Firebase se encuentra en `src/firebase/config.js` (proyecto **`sarom-88c83`**).  
Para habilitar todas las colecciones actuales (incluyendo personalización de marca), publica estas reglas en **Firebase Console → Firestore Database → Rules**:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAuthenticated() {
      return request.auth != null;
    }

    function isAdmin() {
      return isAuthenticated() &&
        exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin";
    }

    // Marca blanca pública (solo nombre, eslogan, logo y color para la pantalla de Login)
    match /settings/publicBranding {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Personalización privada y parámetros operativos (recibos, WhatsApp, moneda, refill)
    match /settings/{docId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }

    // Bodega de materia prima
    match /rawMaterials/{docId} {
      allow read: if isAuthenticated();
      allow update: if isAuthenticated();
      allow create, delete: if isAdmin();
    }

    // Catálogo de fórmulas y fragancias
    match /formulas/{docId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }

    // Ventas y facturación POS
    match /sales/{docId} {
      allow read, create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }

    // Clientes y CRM olfativo
    match /clients/{docId} {
      allow read, create, update: if isAuthenticated();
      allow delete: if isAdmin();
    }

    // Lotes en maceración
    match /macerationBatches/{docId} {
      allow read, create, update: if isAuthenticated();
      allow delete: if isAdmin();
    }

    // Kardex / movimientos de inventario
    match /stockMovements/{docId} {
      allow read, create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }

    // Turnos y arqueos de caja
    match /cashSessions/{docId} {
      allow read, create, update: if isAuthenticated();
      allow delete: if isAdmin();
    }

    // Gastos operativos
    match /expenses/{docId} {
      allow read, create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }

    // Perfiles y roles de usuarios
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() &&
        request.auth.uid == userId &&
        (!('role' in request.resource.data) || request.resource.data.role != "admin");
      allow update, delete: if isAdmin();
    }
  }
}
```

> **Nota:** si algún navegador muestra `net::ERR_BLOCKED_BY_CLIENT` sobre `firestore.googleapis.com/.../Write/channel`, desactiva el bloqueador de anuncios o escudos de privacidad para el dominio de la aplicación y recarga (`Ctrl + Shift + R`).

---

## 📄 Licencia

Desarrollado para la gestión integral de perfumerías artesanales, laboratorios de fragancias y tiendas boutique.  
Todos los derechos reservados a **ArkTech Labs**.
