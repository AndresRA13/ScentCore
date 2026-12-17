// Registro de Service Worker y Manejo del Prompt de Instalación PWA
let deferredPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { scope: './' })
      .then((registration) => {
        console.log('[PWA] Service Worker registrado exitosamente con scope:', registration.scope);
      })
      .catch((error) => {
        console.error('[PWA] Falló el registro del Service Worker:', error);
      });
  });
}

// Capturar el evento de instalación nativa (Android, Chrome, Edge, etc.)
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevenir que el navegador muestre automáticamente el mini-banner por defecto
  e.preventDefault();
  deferredPrompt = e;
  console.log('[PWA] Evento beforeinstallprompt capturado. La app es instalable.');

  // Mostrar los botones o banners de instalación en la interfaz si existen
  showInstallPrompts();
});

// Escuchar cuando la app ha sido instalada con éxito
window.addEventListener('appinstalled', () => {
  console.log('[PWA] ¡La aplicación fue instalada con éxito!');
  deferredPrompt = null;
  hideInstallPrompts();
  if (typeof Swal !== 'undefined') {
    Swal.fire({
      icon: 'success',
      title: '¡Aplicación Instalada!',
      text: 'ScentCore ahora está disponible como aplicación nativa en tu dispositivo.',
      confirmButtonColor: '#0066ff'
    });
  }
});

// Función pública global para activar la instalación desde cualquier botón
window.installPWA = async function () {
  if (!deferredPrompt) {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        icon: 'info',
        title: 'Instalación PWA',
        text: 'La aplicación ya está instalada o tu navegador no requiere prompt de instalación. Puedes agregarla al inicio desde el menú de tu navegador.',
        confirmButtonColor: '#0066ff'
      });
    } else {
      alert('Para instalar la App, utiliza la opción "Agregar a la pantalla de inicio" o "Instalar aplicación" desde el menú de tu navegador.');
    }
    return;
  }

  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  console.log(`[PWA] Respuesta del usuario a la instalación: ${outcome}`);
  if (outcome === 'accepted') {
    deferredPrompt = null;
    hideInstallPrompts();
  }
};

function showInstallPrompts() {
  const installBtns = document.querySelectorAll('.pwa-install-btn');
  installBtns.forEach(btn => {
    btn.style.display = 'inline-flex';
  });
}

function hideInstallPrompts() {
  const installBtns = document.querySelectorAll('.pwa-install-btn');
  installBtns.forEach(btn => {
    btn.style.display = 'none';
  });
}
