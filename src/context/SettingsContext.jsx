import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';
import {
  DEFAULT_BRAND_SETTINGS,
  extractPublicBranding,
  hexToRgb,
  darkenHex,
  sanitizeTicketPrefix,
} from '../utils/brandDefaults';
import { setCurrencyFormatterConfig } from '../utils/formatters';

const STORAGE_KEY = 'scentcore-brand-settings';

function readCachedSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_SETTINGS;
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_BRAND_SETTINGS, ...parsed };
    setCurrencyFormatterConfig({
      locale: merged.currencyLocale,
      currency: merged.currencyCode,
      decimals: merged.currencyDecimals,
    });
    return merged;
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}

function writeCachedSettings(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('Could not persist settings locally:', err);
  }
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(readCachedSettings);
  const [settingsSyncError, setSettingsSyncError] = useState(null);
  const [publicSyncError, setPublicSyncError] = useState(null);

  // Sync CSS variables, document title, and currency formatter whenever settings change
  useEffect(() => {
    const accent = /^#[0-9a-fA-F]{6}$/.test(settings.accentColor)
      ? settings.accentColor
      : DEFAULT_BRAND_SETTINGS.accentColor;
    const hover = darkenHex(accent, 0.16);
    const { r, g, b } = hexToRgb(accent);

    const root = document.documentElement;
    root.style.setProperty('--accent-brand', accent);
    root.style.setProperty('--accent-brand-hover', hover);
    root.style.setProperty('--accent-brand-dim', `rgba(${r}, ${g}, ${b}, 0.12)`);
    root.style.setProperty('--accent-brand-ring', `rgba(${r}, ${g}, ${b}, 0.22)`);
    root.style.setProperty('--accent-blue', accent);
    root.style.setProperty('--accent-blue-dim', `rgba(${r}, ${g}, ${b}, 0.12)`);
    root.style.setProperty('--gold', accent);
    root.style.setProperty('--gold-glow', hover);
    root.style.setProperty('--gold-dim', `rgba(${r}, ${g}, ${b}, 0.1)`);

    setCurrencyFormatterConfig({
      locale: settings.currencyLocale,
      currency: settings.currencyCode,
      decimals: settings.currencyDecimals,
    });

    const titleName = (settings.brandName || 'ScentCore').trim() || 'ScentCore';
    const titleTagline = (settings.brandTagline || '').trim();
    document.title = titleTagline ? `${titleName} | ${titleTagline}` : titleName;

    const appTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appTitleMeta) {
      appTitleMeta.setAttribute('content', titleName);
    }
  }, [settings]);

  // Public visual branding (safe for Login screen without authentication)
  useEffect(() => {
    const publicRef = doc(db, 'settings', 'publicBranding');
    const unsubPublic = onSnapshot(
      publicRef,
      (snap) => {
        setPublicSyncError(null);
        if (!snap.exists()) return;
        const pub = extractPublicBranding(snap.data());
        setSettings((prev) => {
          const merged = { ...prev, ...pub };
          writeCachedSettings(merged);
          return merged;
        });
      },
      (err) => {
        setPublicSyncError(err.message || 'Sin permisos de lectura pública');
      }
    );

    return () => unsubPublic();
  }, []);

  // Full private operational settings (authenticated users only)
  useEffect(() => {
    if (!user) return undefined;

    const ref = doc(db, 'settings', 'branding');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setSettingsSyncError(null);
        if (!snap.exists()) return;
        const remote = snap.data();
        const merged = {
          ...DEFAULT_BRAND_SETTINGS,
          ...remote,
          ticketPrefix: sanitizeTicketPrefix(remote.ticketPrefix || DEFAULT_BRAND_SETTINGS.ticketPrefix),
        };
        setSettings(merged);
        writeCachedSettings(merged);
      },
      (err) => {
        console.warn('Sync settings:', err.message);
        setSettingsSyncError(err.message || 'Sin permisos');
      }
    );

    return () => unsub();
  }, [user]);

  const updateSettings = useCallback(
    async (partialOrFull) => {
      const next = {
        ...DEFAULT_BRAND_SETTINGS,
        ...settings,
        ...partialOrFull,
        ticketPrefix: sanitizeTicketPrefix(
          partialOrFull?.ticketPrefix ?? settings.ticketPrefix ?? DEFAULT_BRAND_SETTINGS.ticketPrefix
        ),
        updatedAt: new Date().toISOString(),
        updatedBy: user?.email || 'Sistema',
      };

      // Update currency formatter immediately before React re-renders consumers
      setCurrencyFormatterConfig({
        locale: next.currencyLocale,
        currency: next.currencyCode,
        decimals: next.currencyDecimals,
      });

      setSettings(next);
      writeCachedSettings(next);

      if (!user) {
        return { cloudSynced: false };
      }

      try {
        const publicPayload = {
          ...extractPublicBranding(next),
          updatedAt: next.updatedAt,
        };
        await setDoc(doc(db, 'settings', 'branding'), next, { merge: true });
        setSettingsSyncError(null);

        try {
          await setDoc(doc(db, 'settings', 'publicBranding'), publicPayload, { merge: true });
          setPublicSyncError(null);
          return { cloudSynced: true, publicSynced: true };
        } catch (pubErr) {
          console.warn('Could not sync publicBranding:', pubErr.message);
          setPublicSyncError(pubErr.message || 'Publica la regla para settings/publicBranding');
          return { cloudSynced: true, publicSynced: false, publicError: pubErr };
        }
      } catch (err) {
        console.warn('Could not save settings to Firestore:', err.message);
        setSettingsSyncError(err.message || 'Sin permisos en Firestore');
        return { cloudSynced: false, error: err };
      }
    },
    [settings, user]
  );

  const resetSettings = useCallback(async () => {
    return updateSettings(DEFAULT_BRAND_SETTINGS);
  }, [updateSettings]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        settingsSyncError,
        publicSyncError,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}

