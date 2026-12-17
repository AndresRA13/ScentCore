import React from 'react';
import { useSettings } from '../../context/SettingsContext';

export default function ScentCoreLoader({ text }) {
  const { settings } = useSettings();
  const brand = settings?.brandName || 'ScentCore';
  const displayText = text || `Sincronizando laboratorio ${brand}...`;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black text-white">
      <div className="relative w-24 h-24 flex items-center justify-center mb-5">
        <div
          className="absolute inset-0 rounded-full border-2 border-dashed animate-spin"
          style={{ animationDuration: '4s', borderColor: 'var(--accent-brand-ring)' }}
        />
        <div
          className="w-16 h-16 rounded-full bg-[#0a0a0a] border flex items-center justify-center"
          style={{
            borderColor: 'var(--accent-brand)',
            boxShadow: '0 0 28px var(--accent-brand-ring)',
          }}
        >
          <i className="fa-solid fa-flask text-2xl" style={{ color: 'var(--accent-brand)' }} />
        </div>
      </div>
      <div
        className="text-xs font-extrabold tracking-[0.22em] uppercase mb-1.5"
        style={{ color: 'var(--accent-brand)' }}
      >
        {brand}
      </div>
      <div className="text-sm text-gray-400 font-medium">{displayText}</div>
    </div>
  );
}
