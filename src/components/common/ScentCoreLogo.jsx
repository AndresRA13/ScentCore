import React from 'react';
import { useSettings } from '../../context/SettingsContext';
import { getBrandInitials } from '../../utils/brandDefaults';

export function ScentCoreLogo({ size = 42, variant = 'blue', overrideSettings = null }) {
  const ctx = useSettings();
  const cfg = overrideSettings || ctx.settings;
  const accent = cfg?.accentColor || '#0066ff';
  const logoType = cfg?.logoType || 'default';
  const isSidebar = variant === 'sidebar';

  if (logoType === 'custom' && cfg?.logoDataUrl) {
    return (
      <img
        src={cfg.logoDataUrl}
        alt={`Logotipo de ${cfg.brandName || 'la perfumería'}`}
        style={{ width: size, height: size }}
        className="object-contain rounded-xl shrink-0"
      />
    );
  }

  if (logoType === 'icon') {
    return (
      <div
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          backgroundColor: isSidebar ? '#ffffff' : accent,
          color: isSidebar ? '#0a0a0a' : '#ffffff',
          fontSize: Math.max(14, Math.round(size * 0.46)),
        }}
        className="rounded-xl flex items-center justify-center shrink-0 shadow-sm"
      >
        <i className={`fa-solid ${cfg?.logoIcon || 'fa-spray-can-sparkles'}`} />
      </div>
    );
  }

  if (logoType === 'monogram') {
    return (
      <div
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          backgroundColor: isSidebar ? '#ffffff' : accent,
          color: isSidebar ? '#0a0a0a' : '#ffffff',
          fontSize: Math.max(12, Math.round(size * 0.38)),
        }}
        className="rounded-xl flex items-center justify-center font-extrabold tracking-tight shrink-0 shadow-sm"
      >
        {getBrandInitials(cfg?.brandName || 'ScentCore')}
      </div>
    );
  }

  if (isSidebar) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M32 6C17.64 6 6 17.64 6 32C6 39.2 8.92 45.72 13.64 50.44L50.44 13.64C45.72 8.92 39.2 6 32 6Z"
          fill="#FFFFFF"
        />
        <path
          d="M50.36 13.56L13.56 50.36C18.28 55.08 24.8 58 32 58C46.36 58 58 46.36 58 32C58 24.8 55.08 18.28 50.36 13.56Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <line x1="12" y1="52" x2="52" y2="12" stroke="#000000" strokeWidth="5" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M32 6C17.64 6 6 17.64 6 32C6 39.2 8.92 45.72 13.64 50.44L50.44 13.64C45.72 8.92 39.2 6 32 6Z"
        fill="#FFFFFF"
      />
      <path
        d="M50.36 13.56L13.56 50.36C18.28 55.08 24.8 58 32 58C46.36 58 58 46.36 58 32C58 24.8 55.08 18.28 50.36 13.56Z"
        fill={accent}
      />
    </svg>
  );
}
