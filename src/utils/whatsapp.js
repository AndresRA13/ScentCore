import { formatCOP, formatShortDate } from './formatters';
import { DEFAULT_BRAND_SETTINGS } from './brandDefaults';

export const WHATSAPP_EMOJI_BAR = ['✨', '🌸', '🧴', '💎', '🌿', '🎁', '🎂', '♻️', '💫', '🛍️', '👑', '❤️'];

export const WHATSAPP_CRM_TEMPLATES = [
  { id: 'refill', label: 'Seguimiento & Refill', icon: 'fa-arrows-rotate' },
  { id: 'birthday', label: 'Cumpleaños / VIP', icon: 'fa-cake-candles' },
  { id: 'launch', label: 'Nuevas Esencias', icon: 'fa-wand-magic-sparkles' },
  { id: 'vip', label: 'Agradecimiento VIP', icon: 'fa-crown' },
];

export function formatWhatsAppPhone(phone = '', countryCode = '57') {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) return '';
  const cc = String(countryCode || '57').replace(/\D/g, '') || '57';
  if (cleanPhone.startsWith(cc) && cleanPhone.length > cc.length + 6) {
    return cleanPhone;
  }
  if (cleanPhone.length === 10 && !cleanPhone.startsWith(cc)) {
    return `${cc}${cleanPhone}`;
  }
  return cleanPhone;
}

export function buildWhatsAppSendUrl(phone = '', message = '', countryCode = '57') {
  const formattedPhone = formatWhatsAppPhone(phone, countryCode);
  const encoded = encodeURIComponent(message || '');
  return formattedPhone
    ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encoded}`
    : `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildSaleWhatsAppMessage({
  clientName = '',
  items = [],
  total = 0,
  discount = 0,
  paymentMethod = 'Efectivo',
  timestamp = null,
  ticketCode = 'SC-0000',
  formulas = [],
  settings = DEFAULT_BRAND_SETTINGS,
}) {
  const cfg = { ...DEFAULT_BRAND_SETTINGS, ...settings };
  const e = cfg.whatsappUseEmojis !== false;
  const brand = (cfg.brandName || 'ScentCore').trim();
  const tagline = (cfg.brandTagline || '').trim();
  const dateStr = formatShortDate(timestamp || new Date().toISOString());

  const greeting = clientName
    ? e
      ? `✨ *¡Hola ${clientName}!* ✨`
      : `*Hola ${clientName},*`
    : e
      ? '✨ *¡Hola!* ✨'
      : '*Hola,*';

  const introLine = e
    ? `🌸 Muchas gracias por tu compra en *${brand}*`
    : `Gracias por tu compra en *${brand}*`;

  const itemLines = items
    .map((it, i) => {
      const matched = formulas.find(
        (f) => f.fbId === it.formulaId || (it.desc || '').startsWith(f.name || '__')
      );
      const qtyLabel = (it.qty || 1) > 1 ? `${it.qty}x ` : '';
      const notesStr =
        cfg.whatsappIncludeNotes !== false &&
        matched &&
        (matched.topNotes || matched.heartNotes || matched.baseNotes)
          ? [matched.topNotes, matched.heartNotes, matched.baseNotes].filter(Boolean).join(' · ')
          : '';

      if (e) {
        const concLine = `   ✨ _Concentración:_ ${it.conc || 'Extrait'} · 💵 *${formatCOP(it.price)}*`;
        const notesLine = notesStr ? `\n   🌿 _Notas:_ ${notesStr}` : '';
        return `${i + 1}. 🧴 *${qtyLabel}${it.desc}*\n${concLine}${notesLine}`;
      }
      const notesLine = notesStr ? `\n   _Notas:_ ${notesStr}` : '';
      return `${i + 1}. *${qtyLabel}${it.desc}* (${it.conc || 'Extrait'}) — *${formatCOP(it.price)}*${notesLine}`;
    })
    .join('\n');

  const lines = [
    greeting,
    introLine,
    tagline ? `_${tagline}_` : null,
    '',
    e ? `🧾 *Comprobante:* #${ticketCode}` : `*Comprobante:* #${ticketCode}`,
    e ? `📅 *Fecha:* ${dateStr}` : `*Fecha:* ${dateStr}`,
    e ? `💳 *Pago:* ${paymentMethod}` : `*Pago:* ${paymentMethod}`,
    '',
    e ? `🛍️ *Detalle de tus fragancias:*` : `*Detalle de tus fragancias:*`,
    itemLines,
    discount > 0
      ? e
        ? `🏷️ *Descuento aplicado:* -${formatCOP(discount)}`
        : `*Descuento aplicado:* -${formatCOP(discount)}`
      : null,
    '',
    e ? `💎 *TOTAL PAGADO:* ${formatCOP(total)}` : `*TOTAL PAGADO:* ${formatCOP(total)}`,
  ];

  const storeBits = [];
  if (cfg.whatsappIncludeStoreInfo !== false) {
    if (cfg.storeAddress?.trim()) {
      storeBits.push(e ? `📍 ${cfg.storeAddress.trim()}` : `Dirección: ${cfg.storeAddress.trim()}`);
    }
    if (cfg.storePhone?.trim()) {
      storeBits.push(e ? `📞 ${cfg.storePhone.trim()}` : `Tel: ${cfg.storePhone.trim()}`);
    }
    if (cfg.storeSocial?.trim()) {
      storeBits.push(e ? `📸 ${cfg.storeSocial.trim()}` : `Redes: ${cfg.storeSocial.trim()}`);
    }
  }

  if (storeBits.length > 0) {
    lines.push('', ...storeBits);
  }

  if (cfg.whatsappIncludeCareTip !== false && cfg.careTip?.trim()) {
    lines.push(
      '',
      e
        ? `🌿 _Tip de conservación:_ ${cfg.careTip.trim()}`
        : `_Tip de conservación:_ ${cfg.careTip.trim()}`
    );
  }

  if (cfg.receiptFooterNote?.trim()) {
    lines.push(
      e ? `♻️ _${cfg.receiptFooterNote.trim()}_` : `_${cfg.receiptFooterNote.trim()}_`
    );
  }

  if (cfg.receiptThankYou?.trim()) {
    lines.push(
      '',
      e ? `💫 *${cfg.receiptThankYou.trim()}*` : `*${cfg.receiptThankYou.trim()}*`
    );
  }

  return lines.filter((l) => l !== null && l !== undefined).join('\n');
}

export function buildSaleWhatsAppUrl(params) {
  const cfg = { ...DEFAULT_BRAND_SETTINGS, ...(params?.settings || {}) };
  const message = buildSaleWhatsAppMessage(params);
  return buildWhatsAppSendUrl(params?.phone, message, cfg.whatsappCountryCode);
}

export function buildClientWhatsAppMessage({
  client,
  lastFragance = '',
  templateId = 'refill',
  settings = DEFAULT_BRAND_SETTINGS,
}) {
  const cfg = { ...DEFAULT_BRAND_SETTINGS, ...settings };
  const e = cfg.whatsappUseEmojis !== false;
  const brand = (cfg.brandName || 'ScentCore').trim();
  const tagline = (cfg.brandTagline || '').trim();
  const name = (client?.name || '').trim();
  const favNotes = (client?.favoriteNotes || '').trim();
  const hi = name ? `*${name}*` : '';

  const footer = [
    cfg.storeAddress?.trim() ? (e ? `📍 ${cfg.storeAddress.trim()}` : cfg.storeAddress.trim()) : null,
    cfg.storeSocial?.trim() ? (e ? `📸 ${cfg.storeSocial.trim()}` : cfg.storeSocial.trim()) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  let body;

  if (templateId === 'birthday') {
    body = e
      ? [
          `🎂✨ *¡Feliz cumpleaños${name ? `, ${name}` : ''}!* 🎉💐`,
          '',
          `En *🌸 ${brand}* queremos celebrar tu día especial con un obsequio en tu próxima fragancia o *Refill* de cumpleaños 🎁💎.`,
          favNotes ? `🌿 Sabemos que amas las notas de _${favNotes}_ y tenemos opciones ideales para ti.` : null,
          '💫 ¡Escríbenos para reservar tu detalle personalizado!',
        ]
          .filter((x) => x !== null)
          .join('\n')
      : [
          `*Feliz cumpleaños${name ? `, ${name}` : ''}.*`,
          '',
          `En *${brand}* queremos celebrar contigo con un beneficio especial en tu próxima fragancia o Refill.`,
        ].join('\n');
  } else if (templateId === 'launch') {
    body = e
      ? [
          `🌟 *¡Hola${hi ? ` ${hi}` : ''}!* ✨`,
          '',
          `Te saludamos desde *🧪 ${brand}*${tagline ? ` (_${tagline}_)` : ''}.`,
          `🌸 Acaban de llegar nuevas esencias exclusivas listas para dosificar en laboratorio a tu concentración favorita (EDT, EDP o Extrait 💎).`,
          favNotes ? `🌿 Como disfrutas de *${favNotes}*, creemos que te van a encantar.` : null,
          '💬 ¿Te gustaría conocer las novedades disponibles hoy?',
        ]
          .filter((x) => x !== null)
          .join('\n')
      : [
          `Hola${hi ? ` ${hi}` : ''}, te saludamos desde *${brand}*.`,
          `Llegaron nuevas esencias exclusivas a nuestro laboratorio${favNotes ? `, ideales para tus gustos en ${favNotes}` : ''}.`,
        ].join('\n');
  } else if (templateId === 'vip') {
    body = e
      ? [
          `👑✨ *¡Hola${hi ? ` ${hi}` : ''}!* ✨`,
          '',
          `Queremos agradecerte por ser parte de los clientes especiales de *💎 ${brand}*.`,
          lastFragance
            ? `🧴 Esperamos que estés disfrutando al máximo tu *${lastFragance}* 🌟.`
            : null,
          '🎁 Recuerda que cuentas con atención preferencial para pedidos personalizados, concentraciones altas y *Refill / Recarga* ♻️.',
        ]
          .filter((x) => x !== null)
          .join('\n')
      : [
          `Hola${hi ? ` ${hi}` : ''}, gracias por tu preferencia en *${brand}*.`,
          lastFragance ? `Esperamos que sigas disfrutando tu ${lastFragance}.` : null,
        ]
          .filter(Boolean)
          .join('\n');
  } else {
    // Default: Seguimiento & Refill
    const customIntro = (cfg.whatsappFollowUpIntro || '').trim();
    if (e) {
      body = [
        `👋✨ *¡Hola${hi ? ` ${hi}` : ''}!*`,
        '',
        `Te saludamos con mucho gusto desde *🌸 ${brand}*.`,
        lastFragance
          ? `🧴 ¿Cómo te ha ido con tu fragancia *${lastFragance}*? ${customIntro || 'Recuerda que puedes traer tu frasco para *Refill / Recarga* con tarifa especial ♻️.'}`
          : customIntro ||
            '🧪 Tenemos esencias exclusivas listas para formular en tu concentración ideal y servicio de *Refill / Recarga* ♻️.',
        favNotes ? `🌿 Notas que te gustan: _${favNotes}_` : null,
        '💫 ¡Quedamos atentos para asesorarte!',
      ]
        .filter((x) => x !== null)
        .join('\n');
    } else {
      body = lastFragance
        ? `Hola ${name}, te saludamos desde *${brand}*. ¿Cómo te ha ido con tu fragancia *${lastFragance}*? ${customIntro}`
        : `Hola ${name}, te saludamos desde *${brand}*${tagline ? ` (${tagline})` : ''}. ${customIntro}`;
    }
  }

  return footer ? `${body}\n\n${footer}` : body;
}

export function buildClientFollowUpUrl(
  client,
  lastFragance = '',
  settings = DEFAULT_BRAND_SETTINGS,
  templateId = 'refill'
) {
  const cfg = { ...DEFAULT_BRAND_SETTINGS, ...settings };
  const text = buildClientWhatsAppMessage({
    client,
    lastFragance,
    templateId,
    settings: cfg,
  });
  return buildWhatsAppSendUrl(client?.phone, text, cfg.whatsappCountryCode);
}
