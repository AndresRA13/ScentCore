export const DEFAULT_BRAND_SETTINGS = {
  // Identidad visual
  brandName: 'ScentCore',
  brandTagline: 'Alta Perfumería Artesanal',
  ticketPrefix: 'SC',
  logoType: 'default', // 'default' | 'icon' | 'monogram' | 'custom'
  logoIcon: 'fa-spray-can-sparkles',
  logoDataUrl: '',
  accentColor: '#0066ff',
  showTaglineInSidebar: true,

  // Datos comerciales (Tickets, Etiquetas & WhatsApp)
  storePhone: '',
  storeAddress: '',
  storeTaxId: '',
  storeSocial: '',
  receiptThankYou: '¡Gracias por elegir nuestro aroma!',
  receiptFooterNote: 'Trae tu frasco limpio para Refill / Recarga con tarifa especial.',
  careTip:
    'Guarda tu perfume en un lugar fresco y alejado de la luz directa para preservar su estela y fijación.',
  showNotesOnLabel: true,

  // WhatsApp & CRM
  whatsappCountryCode: '57',
  whatsappUseEmojis: true,
  whatsappIncludeNotes: true,
  whatsappIncludeStoreInfo: true,
  whatsappIncludeCareTip: true,
  whatsappFollowUpIntro:
    '¿Cómo te ha ido con tu fragancia? Recuerda que puedes traer tu frasco para *Refill / Recarga* con tarifa especial.',

  // País, Moneda & Reglas del Laboratorio
  currencyCode: 'COP',
  currencyLocale: 'es-CO',
  currencyDecimals: 0,
  premiumConcLabel: '70% (Premium Signature - Extra Concentrado)',
  defaultMacerationDays: 30,
  refillDiscountPct: 15,
};

export const CURRENCY_PRESETS = [
  { id: 'CO', label: 'Colombia — Peso (COP $)', currencyCode: 'COP', currencyLocale: 'es-CO', currencyDecimals: 0, whatsappCountryCode: '57' },
  { id: 'MX', label: 'México — Peso (MXN $)', currencyCode: 'MXN', currencyLocale: 'es-MX', currencyDecimals: 0, whatsappCountryCode: '52' },
  { id: 'CL', label: 'Chile — Peso (CLP $)', currencyCode: 'CLP', currencyLocale: 'es-CL', currencyDecimals: 0, whatsappCountryCode: '56' },
  { id: 'PE', label: 'Perú — Sol (PEN S/)', currencyCode: 'PEN', currencyLocale: 'es-PE', currencyDecimals: 2, whatsappCountryCode: '51' },
  { id: 'AR', label: 'Argentina — Peso (ARS $)', currencyCode: 'ARS', currencyLocale: 'es-AR', currencyDecimals: 0, whatsappCountryCode: '54' },
  { id: 'EC', label: 'Ecuador / EE.UU. — Dólar (USD $)', currencyCode: 'USD', currencyLocale: 'en-US', currencyDecimals: 2, whatsappCountryCode: '593' },
  { id: 'US', label: 'Estados Unidos / Panamá — Dólar (USD $)', currencyCode: 'USD', currencyLocale: 'en-US', currencyDecimals: 2, whatsappCountryCode: '1' },
  { id: 'ES', label: 'España / Europa — Euro (EUR €)', currencyCode: 'EUR', currencyLocale: 'es-ES', currencyDecimals: 2, whatsappCountryCode: '34' },
  { id: 'DO', label: 'República Dominicana — Peso (DOP $)', currencyCode: 'DOP', currencyLocale: 'es-DO', currencyDecimals: 0, whatsappCountryCode: '1' },
];

export const ACCENT_PRESETS = [
  { name: 'Azul Real', hex: '#0066ff' },
  { name: 'Oro Champán', hex: '#b7791f' },
  { name: 'Esmeralda Botánica', hex: '#0f766e' },
  { name: 'Borgoña Nocturno', hex: '#be123c' },
  { name: 'Violeta Oud', hex: '#6d28d9' },
  { name: 'Bronce Ámbar', hex: '#c2410c' },
];

export const LOGO_ICON_OPTIONS = [
  { id: 'fa-spray-can-sparkles', label: 'Frasco / Atomizador' },
  { id: 'fa-flask', label: 'Laboratorio' },
  { id: 'fa-gem', label: 'Diamante / Lujo' },
  { id: 'fa-leaf', label: 'Botánico' },
  { id: 'fa-crown', label: 'Corona VIP' },
  { id: 'fa-droplet', label: 'Esencia Pura' },
  { id: 'fa-wand-magic-sparkles', label: 'Autor / Destello' },
];

export function hexToRgb(hex) {
  const clean = String(hex || '#0066ff').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 102, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function darkenHex(hex, factor = 0.18) {
  const { r, g, b } = hexToRgb(hex);
  const scale = Math.max(0, Math.min(1, 1 - factor));
  const toHex = (v) => Math.round(v * scale).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getBrandInitials(name = 'ScentCore') {
  const parts = String(name || 'S')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function sanitizeTicketPrefix(prefix = 'SC') {
  const clean = String(prefix || 'SC')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  return clean || 'SC';
}

export const PUBLIC_BRAND_FIELDS = [
  'brandName',
  'brandTagline',
  'logoType',
  'logoIcon',
  'logoDataUrl',
  'accentColor',
  'showTaglineInSidebar',
];

export function extractPublicBranding(settings = DEFAULT_BRAND_SETTINGS) {
  const src = settings || DEFAULT_BRAND_SETTINGS;
  return {
    brandName: (src.brandName || DEFAULT_BRAND_SETTINGS.brandName).trim() || DEFAULT_BRAND_SETTINGS.brandName,
    brandTagline: String(src.brandTagline ?? DEFAULT_BRAND_SETTINGS.brandTagline).trim(),
    logoType: src.logoType || DEFAULT_BRAND_SETTINGS.logoType,
    logoIcon: src.logoIcon || DEFAULT_BRAND_SETTINGS.logoIcon,
    logoDataUrl: String(src.logoDataUrl || ''),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(src.accentColor)
      ? src.accentColor
      : DEFAULT_BRAND_SETTINGS.accentColor,
    showTaglineInSidebar: src.showTaglineInSidebar !== false,
  };
}


