import React from 'react';
import { useSettings } from '../../context/SettingsContext';

export default function ScentCoreLoader({ text }) {
  const { settings } = useSettings();
  const brand = (settings?.brandName || 'ScentCore').trim();
  const displayText = text || `Preparando esencia ${brand}...`;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050507] text-white overflow-hidden select-none"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="w-[340px] h-[340px] rounded-full absolute pointer-events-none sc-aura-breath"
        style={{
          background:
            'radial-gradient(circle, var(--accent-brand-ring) 0%, transparent 68%)',
          filter: 'blur(26px)',
        }}
      />

      {/* Animated Perfume Flacon */}
      <div className="relative z-10 mb-5 flex items-center justify-center">
        <svg
          width="132"
          height="142"
          viewBox="0 0 132 142"
          fill="none"
          aria-hidden="true"
          className="overflow-visible"
        >
          <defs>
            <clipPath id="sc-flacon-clip">
              <rect x="33" y="51" width="54" height="62" rx="11" />
            </clipPath>
            <linearGradient id="sc-essence-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="28%" stopColor="var(--accent-brand)" stopOpacity="0.92" />
              <stop offset="100%" stopColor="var(--accent-brand-hover)" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="sc-glass-sheen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="sc-cap-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#27272a" />
              <stop offset="40%" stopColor="#52525b" />
              <stop offset="75%" stopColor="#27272a" />
              <stop offset="100%" stopColor="#18181b" />
            </linearGradient>
          </defs>

          {/* Soft floor shadow */}
          <ellipse cx="60" cy="126" rx="28" ry="4.5" fill="var(--accent-brand)" fillOpacity="0.22" />

          {/* Spray mist particles drifting from atomizer */}
          <g>
            <circle
              cx="84"
              cy="28"
              r="2.2"
              fill="#ffffff"
              className="sc-mist-drop"
              style={{ '--mist-x': '18px', '--mist-y': '-16px', animationDelay: '0s' }}
            />
            <circle
              cx="84"
              cy="28"
              r="3.2"
              fill="var(--accent-brand)"
              className="sc-mist-drop"
              style={{ '--mist-x': '26px', '--mist-y': '-6px', animationDelay: '0.25s' }}
            />
            <circle
              cx="84"
              cy="28"
              r="1.9"
              fill="#e4e4e7"
              className="sc-mist-drop"
              style={{ '--mist-x': '22px', '--mist-y': '-24px', animationDelay: '0.55s' }}
            />
            <circle
              cx="84"
              cy="28"
              r="2.8"
              fill="var(--accent-brand)"
              className="sc-mist-drop"
              style={{ '--mist-x': '32px', '--mist-y': '-14px', animationDelay: '0.8s' }}
            />
            <circle
              cx="84"
              cy="28"
              r="1.6"
              fill="#ffffff"
              className="sc-mist-drop"
              style={{ '--mist-x': '16px', '--mist-y': '4px', animationDelay: '1.15s' }}
            />
            <circle
              cx="84"
              cy="28"
              r="2"
              fill="var(--accent-brand)"
              className="sc-mist-drop"
              style={{ '--mist-x': '28px', '--mist-y': '6px', animationDelay: '1.45s' }}
            />
          </g>

          {/* Luxury Cap / Atomizer */}
          <rect
            x="45"
            y="18"
            width="30"
            height="19"
            rx="5"
            fill="url(#sc-cap-grad)"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.2"
          />
          <line x1="52" y1="18" x2="52" y2="37" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          <line x1="68" y1="18" x2="68" y2="37" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />

          {/* Atomizer Spray Nozzle */}
          <rect x="75" y="25" width="4.5" height="5.5" rx="1.5" fill="#d4d4d8" />

          {/* Metallic Collar */}
          <rect
            x="49"
            y="37"
            width="22"
            height="9"
            rx="2.5"
            fill="#18181b"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.2"
          />

          {/* Glass Flacon Body */}
          <rect
            x="29"
            y="46"
            width="62"
            height="72"
            rx="14"
            fill="rgba(255,255,255,0.03)"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1.8"
          />

          {/* Inner Dip Tube */}
          <line
            x1="60"
            y1="46"
            x2="60"
            y2="110"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Animated Liquid Essence Inside Clipped Flacon */}
          <g clipPath="url(#sc-flacon-clip)">
            <g className="sc-liquid-rise">
              <path
                className="sc-liquid-wave"
                d="M -20 56 C -6 48, 8 48, 22 56 C 36 64, 50 64, 64 56 C 78 48, 92 48, 106 56 C 120 64, 134 64, 148 56 C 162 48, 176 48, 190 56 C 204 64, 218 64, 232 56 L 232 138 L -20 138 Z"
                fill="url(#sc-essence-grad)"
              />
              {/* Tiny essence shimmer bubbles */}
              <circle
                cx="47"
                cy="98"
                r="1.8"
                fill="#ffffff"
                className="sc-bubble"
                style={{ animationDelay: '0s' }}
              />
              <circle
                cx="68"
                cy="103"
                r="1.4"
                fill="#ffffff"
                className="sc-bubble"
                style={{ animationDelay: '0.9s' }}
              />
              <circle
                cx="56"
                cy="106"
                r="1.2"
                fill="#ffffff"
                className="sc-bubble"
                style={{ animationDelay: '1.6s' }}
              />
            </g>
          </g>

          {/* Subtle Glass Sheen & Designer Label Outline */}
          <rect
            x="31"
            y="48"
            width="58"
            height="68"
            rx="12"
            fill="url(#sc-glass-sheen)"
            pointerEvents="none"
          />
          <path
            d="M 38 61 C 38 56 41 54 46 54"
            stroke="#ffffff"
            strokeOpacity="0.55"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect
            x="43"
            y="72"
            width="34"
            height="20"
            rx="4"
            fill="rgba(5,5,7,0.42)"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1"
          />
          <line
            x1="50"
            y1="80"
            x2="70"
            y2="80"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <line
            x1="54"
            y1="85"
            x2="66"
            y2="85"
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Brand Wordmark */}
      <div className="relative z-10 text-[13px] font-extrabold tracking-[0.3em] uppercase text-white mb-2.5">
        {brand}
      </div>

      {/* Slim Shimmer Bar */}
      <div className="relative z-10 w-36 h-[2px] rounded-full bg-white/12 overflow-hidden mb-3">
        <div
          className="h-full w-1/2 rounded-full sc-shimmer-bar"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--accent-brand), #ffffff, transparent)',
          }}
        />
      </div>

      <div className="relative z-10 text-xs text-zinc-400 font-medium tracking-wide">
        {displayText}
      </div>
    </div>
  );
}
