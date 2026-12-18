import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useConfirm } from '../context/ConfirmContext';
import { ScentCoreLogo } from '../components/common/ScentCoreLogo';
import ScentCoreLoader from '../components/common/ScentCoreLoader';

export default function LoginPage() {
  const { user, loading, login, register, resetPassword } = useAuth();
  const { canInstallPWA, triggerInstallPWA } = useTheme();
  const { settings } = useSettings();
  const { showAlert } = useConfirm();
  const brand = settings.brandName || 'ScentCore';
  const tagline = settings.brandTagline || 'Alta Perfumería Artesanal';
  const isDefaultLogo = !settings.logoType || settings.logoType === 'default';
  const customPillIcon =
    settings.logoType === 'icon' && settings.logoIcon ? settings.logoIcon : 'fa-flask';

  const [view, setView] = useState('login'); // 'login' | 'register' | 'forgot'
  const [submitting, setSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');

  if (loading) {
    return <ScentCoreLoader text={`Conectando con ${brand}...`} />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await login(loginEmail.trim(), loginPassword);
    if (!res.success) {
      await showAlert({
        icon: 'error',
        title: 'Error de Login',
        text: res.error,
      });
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await register(regEmail.trim(), regPassword);
    if (res.success) {
      await showAlert({
        icon: 'success',
        title: 'Cuenta Creada',
        text: `Te has registrado exitosamente en ${brand}.`,
      });
    } else {
      await showAlert({
        icon: 'error',
        title: 'Error de Registro',
        text: res.error,
      });
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await resetPassword(forgotEmail.trim());
    setSubmitting(false);
    if (res.success) {
      await showAlert({
        icon: 'success',
        title: 'Enlace Enviado',
        text: 'Acércate a tu correo institucional para restablecer tu clave segura.',
      });
      setView('login');
    } else {
      await showAlert({
        icon: 'error',
        title: 'Error',
        text: res.error,
      });
    }
  };

  return (
    <div className="flex min-h-dvh w-full bg-black">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex flex-[1.1] bg-black flex-col justify-between p-12 xl:p-14 relative overflow-hidden text-white">
        <div
          className="absolute -top-28 -right-28 w-[420px] h-[420px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, var(--accent-brand-ring) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-36 -left-24 w-[380px] h-[380px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, var(--accent-brand-dim) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <ScentCoreLogo size={42} variant="blue" />
          <span className="text-[22px] font-extrabold tracking-tight text-white">{brand}</span>
        </div>

        <div className="relative z-10 text-white max-w-[520px]">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 border rounded-full text-[11px] font-bold text-white uppercase tracking-wider mb-5"
            style={{
              backgroundColor: 'var(--accent-brand-dim)',
              borderColor: 'var(--accent-brand)',
            }}
          >
            <i
              className={`fa-solid ${customPillIcon}`}
              style={{ color: 'var(--accent-brand)' }}
              aria-hidden="true"
            />{' '}
            {tagline}
          </div>
          <h1 className="text-5xl font-extrabold mb-4 leading-[1.08] text-white! tracking-tight">
            {brand}
          </h1>
          <p className="text-base font-normal leading-relaxed text-gray-300">
            Software de química inteligente, cálculo inventarial exacto y control comercial para
            alta perfumería artesanal.
          </p>
        </div>

        <div className="relative z-10 text-xs text-gray-400">
          Control de Laboratorio · Inventario · Punto de Venta
        </div>
      </div>

      {/* Right Forms Panel (Always Crisp Light Surface with High-Contrast Text) */}
      <main className="w-full lg:max-w-[500px] bg-white text-[#0a0a0a] flex flex-col justify-center px-5 py-8 sm:px-11 lg:border-l lg:border-gray-200 relative z-10 min-h-dvh">
        {/* Compact Brand Bar for Mobile & Tablet */}
        <div className="flex lg:hidden items-center justify-between mb-8 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3 min-w-0">
            {isDefaultLogo ? (
              <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center shrink-0">
                <ScentCoreLogo size={24} variant="blue" />
              </div>
            ) : (
              <ScentCoreLogo size={40} variant="blue" />
            )}
            <div className="min-w-0">
              <span className="text-lg font-extrabold tracking-tight text-[#0a0a0a] block leading-none truncate">
                {brand}
              </span>
              <span className="text-[11px] font-semibold text-gray-600 block truncate">
                {tagline}
              </span>
            </div>
          </div>
          {canInstallPWA && (
            <button
              type="button"
              onClick={triggerInstallPWA}
              className="inline-flex items-center gap-2 bg-[#0a0a0a] text-white px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              <i className="fa-solid fa-download" aria-hidden="true" /> Instalar
            </button>
          )}
        </div>

        {/* LOGIN VIEW */}
        {view === 'login' && (
          <div className="animate-fadeIn w-full max-w-md mx-auto">
            <div className="mb-8 flex justify-between items-start gap-3">
              <div className="min-w-0">
                {isDefaultLogo ? (
                  <div className="w-[48px] h-[48px] rounded-xl bg-[#0a0a0a] flex items-center justify-center mb-4 shadow-sm">
                    <ScentCoreLogo size={28} variant="blue" />
                  </div>
                ) : (
                  <div className="mb-4 inline-flex items-center justify-center">
                    <ScentCoreLogo size={52} variant="blue" />
                  </div>
                )}
                <h2 className="text-[28px] font-extrabold mb-1.5 text-[#0a0a0a]!">
                  Bienvenido de nuevo
                </h2>
                <p className="text-sm text-gray-600">
                  Accede al portal productivo de {brand}.
                </p>
              </div>
              {canInstallPWA && (
                <button
                  type="button"
                  onClick={triggerInstallPWA}
                  className="hidden lg:inline-flex items-center gap-2 bg-[#0a0a0a] text-white px-3.5 py-2 rounded-full cursor-pointer text-xs font-bold shrink-0"
                >
                  <i className="fa-solid fa-download" aria-hidden="true" /> Instalar App
                </button>
              )}
            </div>

            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label
                  htmlFor="login-email"
                  className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                >
                  Correo Corporativo
                </label>
                <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15">
                  <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ejemplo: admin@scentcore.com"
                    className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="mb-5">
                <label
                  htmlFor="login-password"
                  className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                >
                  Clave de Acceso
                </label>
                <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15">
                  <i className="fa-solid fa-lock text-gray-500" aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Tu contraseña privada"
                    className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((v) => !v)}
                    aria-label={showLoginPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="p-2 text-gray-500 hover:text-[#0a0a0a] cursor-pointer"
                  >
                    <i className={`fa-regular ${showLoginPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center mb-6 gap-2 flex-wrap">
                <label className="flex items-center gap-2 text-[13px] text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4"
                    style={{ accentColor: 'var(--accent-brand)' }}
                  />
                  Mantenerme conectado
                </label>
                <button
                  type="button"
                  onClick={() => setView('forgot')}
                  className="text-[13px] text-[#0052cc] font-bold hover:underline cursor-pointer bg-transparent border-none p-1"
                >
                  ¿Olvidaste tu código?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="sc-btn-primary w-full h-12 text-[15px] rounded-xl"
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Conectando...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-arrow-right-to-bracket" aria-hidden="true" /> Conectar
                    Terminal
                  </>
                )}
              </button>

              <div className="text-center mt-5">
                <p className="text-sm text-gray-600">
                  ¿Eres un cliente nuevo?{' '}
                  <button
                    type="button"
                    onClick={() => setView('register')}
                    className="text-[#0052cc] underline font-bold cursor-pointer bg-transparent border-none p-1"
                  >
                    Crea una credencial
                  </button>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* REGISTER VIEW */}
        {view === 'register' && (
          <div className="animate-fadeIn w-full max-w-md mx-auto">
            <div className="mb-8">
              <div className="w-[46px] h-[46px] bg-[#0033a0] rounded-xl flex items-center justify-center mb-4 text-white">
                <i className="fa-solid fa-id-badge text-xl" aria-hidden="true" />
              </div>
              <h2 className="text-[28px] font-extrabold mb-1.5 text-[#0a0a0a]!">Crear Cuenta</h2>
              <p className="text-sm text-gray-600">
                Regístrate para acceder al sistema {brand}.
              </p>
            </div>

            <form onSubmit={handleRegister}>
              <div className="mb-4">
                <label
                  htmlFor="reg-email"
                  className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                >
                  Tu Correo
                </label>
                <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15">
                  <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="mb-6">
                <label
                  htmlFor="reg-password"
                  className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                >
                  Crear Contraseña (Min 6 Caracteres)
                </label>
                <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15">
                  <i className="fa-solid fa-key text-gray-500" aria-hidden="true" />
                  <input
                    id="reg-password"
                    type={showRegPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tu nueva contraseña"
                    className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass((v) => !v)}
                    aria-label={showRegPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="p-2 text-gray-500 hover:text-[#0a0a0a] cursor-pointer"
                  >
                    <i className={`fa-regular ${showRegPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="sc-btn-primary w-full h-12 text-[15px] rounded-xl"
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Creando...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-user-plus" aria-hidden="true" /> Generar Credencial
                  </>
                )}
              </button>

              <div className="text-center mt-5">
                <button
                  type="button"
                  onClick={() => setView('login')}
                  className="text-sm text-[#0a0a0a] font-semibold inline-flex items-center gap-2 cursor-pointer bg-transparent border-none p-2 hover:underline"
                >
                  <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Volver al Login
                </button>
              </div>
            </form>
          </div>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {view === 'forgot' && (
          <div className="animate-fadeIn w-full max-w-md mx-auto">
            <div className="mb-8">
              <div className="w-[46px] h-[46px] bg-[#0a0a0a] rounded-xl flex items-center justify-center mb-4 text-white">
                <i className="fa-solid fa-shield-halved text-xl" aria-hidden="true" />
              </div>
              <h2 className="text-[28px] font-extrabold mb-1.5 text-[#0a0a0a]!">
                Restablecer Clave
              </h2>
              <p className="text-sm text-gray-600">
                Enviaremos directrices seguras a tu sistema para restaurarla.
              </p>
            </div>

            <form onSubmit={handleForgot}>
              <div className="mb-6">
                <label
                  htmlFor="forgot-email"
                  className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                >
                  Correo Corporativo Registrado
                </label>
                <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#0066ff] focus-within:ring-2 focus-within:ring-[#0066ff]/15">
                  <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="ejemplo: admin@scentcore.com"
                    className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="sc-btn-primary w-full h-12 text-[15px] rounded-xl"
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Enviando...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-paper-plane" aria-hidden="true" /> Enviar Enlace de
                    Reseteo
                  </>
                )}
              </button>

              <div className="text-center mt-5">
                <button
                  type="button"
                  onClick={() => setView('login')}
                  className="text-sm text-[#0a0a0a] font-semibold inline-flex items-center gap-2 cursor-pointer bg-transparent border-none p-2 hover:underline"
                >
                  <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Volver al Login
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
