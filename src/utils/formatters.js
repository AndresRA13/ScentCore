let currencyConfig = {
  locale: 'es-CO',
  currency: 'COP',
  decimals: 0,
};

let cachedFormatter = null;

function getCurrencyFormatter() {
  if (cachedFormatter) return cachedFormatter;
  try {
    cachedFormatter = new Intl.NumberFormat(currencyConfig.locale || 'es-CO', {
      style: 'currency',
      currency: currencyConfig.currency || 'COP',
      minimumFractionDigits: currencyConfig.decimals ? currencyConfig.decimals : 0,
      maximumFractionDigits: currencyConfig.decimals ? currencyConfig.decimals : 0,
    });
  } catch {
    cachedFormatter = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    });
  }
  return cachedFormatter;
}

export function setCurrencyFormatterConfig({ locale = 'es-CO', currency = 'COP', decimals = 0 }) {
  const safeDecimals = Math.min(2, Math.max(0, Number(decimals) || 0));
  if (
    currencyConfig.locale === locale &&
    currencyConfig.currency === currency &&
    currencyConfig.decimals === safeDecimals
  ) {
    return;
  }
  currencyConfig = { locale, currency, decimals: safeDecimals };
  cachedFormatter = null;
}

export const formatCOP = (val) => {
  const num = Number(val) || 0;
  const rounded = currencyConfig.decimals === 0 ? Math.round(num) : num;
  return getCurrencyFormatter().format(rounded);
};

export const formatMoney = formatCOP;

export const formatShortDate = (isoString) => {
  if (!isoString) return '--/--/----';
  return new Date(isoString).toLocaleString(currencyConfig.locale || 'es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateOnly = (isoString) => {
  if (!isoString) return '--/--/----';
  return new Date(isoString).toLocaleDateString(currencyConfig.locale || 'es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatTimeOnly = (isoString) => {
  if (!isoString) return '--:--';
  return new Date(isoString).toLocaleTimeString(currencyConfig.locale || 'es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getLocalDateStr = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getDefaultMinStock = (item) => {
  const custom = Number(item?.minStock);
  if (Number.isFinite(custom) && custom > 0) return custom;
  return item?.unit === 'ml' ? 250 : 20;
};

export const isMaterialLowStock = (item) => {
  const stock = Number(item?.stock || 0);
  const min = getDefaultMinStock(item);
  return stock <= min;
};

export const isMaterialCriticalStock = (item) => {
  const stock = Number(item?.stock || 0);
  const custom = Number(item?.minStock);
  if (Number.isFinite(custom) && custom > 0) {
    return stock <= Math.max(1, custom * 0.4);
  }
  return (item?.unit === 'ml' && stock < 100) || (item?.unit !== 'ml' && stock < 5);
};

export const getFormulaEssences = (formula) => {
  if (!formula) return [];
  if (Array.isArray(formula.essenceBlend) && formula.essenceBlend.length > 0) {
    return formula.essenceBlend.filter((b) => b.essenceId && Number(b.pct) > 0);
  }
  if (formula.essenceId) {
    return [{ essenceId: formula.essenceId, pct: 100 }];
  }
  return [];
};
