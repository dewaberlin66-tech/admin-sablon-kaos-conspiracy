import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { getWhatsAppUrl, STORE_INFO } from '../lib/constants';
import { ConspiracyLogo, PWAInstallButton } from './BrandMark';

type AuthTab = 'login' | 'register' | 'email' | 'forgot';
type ResetStep = 'identify' | 'verify' | 'email_otp' | 'new_password';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isValidEmailValue(val: string): boolean {
  return EMAIL_RE.test(val.trim());
}

function isValidPhoneValue(val: string): boolean {
  const digits = val.replace(/[^\d]/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

function isValidNameValue(val: string): boolean {
  return val.trim().length >= 2;
}

function isValidPasswordValue(val: string): boolean {
  return val.length >= 6;
}

function isValidIdentifierValue(val: string): boolean {
  const t = val.trim();
  if (!t) return false;
  return t.includes('@') ? isValidEmailValue(t) : isValidPhoneValue(t);
}

const ValidCheck: React.FC<{ show: boolean; offsetRight?: boolean }> = ({
  show,
  offsetRight = false,
}) => {
  if (!show) return null;
  return (
    <CheckCircle2
      aria-label="Valid"
      className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500 ${
        offsetRight ? 'right-11' : 'right-3.5'
      }`}
    />
  );
};

function getInputValidationClass(valid: boolean, base: string): string {
  if (valid) {
    return `${base} border-emerald-500 bg-emerald-50/40 focus:border-emerald-600 focus:ring-emerald-500/15`;
  }
  return `${base} border-zinc-200 bg-zinc-50 focus:border-zinc-950 focus:bg-white focus:ring-zinc-950/10`;
}

interface AuthGateProps {
  onLogin: (payload: { identifier: string; password: string }) => Promise<{
    ok: boolean;
    message: string;
  }>;
  onRegister: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    password: string;
    address?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onEmailLogin: (payload: { email: string; fullName?: string; phone?: string }) => Promise<{
    ok: boolean;
    requiresPassword?: boolean;
    message: string;
  }>;
  onRequestPasswordReset: (payload: {
    identifier: string;
    verifyPhone?: string;
    verifyEmail?: string;
    verifyName?: string;
  }) => Promise<{
    ok: boolean;
    mode?: 'email_otp' | 'verified_token';
    resetToken?: string;
    maskedEmail?: string;
    needsVerification?: boolean;
    identifierType?: 'email' | 'phone';
    hasEmail?: boolean;
    hasPhone?: boolean;
    message: string;
  }>;
  onResetPassword: (payload: {
    identifier: string;
    resetToken?: string;
    code?: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; message: string }>;
  initialError?: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onLogin,
  onRegister,
  onEmailLogin,
  onRequestPasswordReset,
  onResetPassword,
  initialError,
}) => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    initialError ? { type: 'err', text: initialError } : null
  );
  const [showPassword, setShowPassword] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Active Email quick login fields
  const [activeEmail, setActiveEmail] = useState('');
  const [emailName, setEmailName] = useState('');
  const [emailPhone, setEmailPhone] = useState('');

  // Forgot Password / Reset fields (no old password required!)
  const [resetStep, setResetStep] = useState<ResetStep>('identify');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetIdentifierType, setResetIdentifierType] = useState<'email' | 'phone'>('email');
  const [resetMaskedEmail, setResetMaskedEmail] = useState('');
  const [resetVerifyName, setResetVerifyName] = useState('');
  const [resetVerifyPhone, setResetVerifyPhone] = useState('');
  const [resetVerifyEmail, setResetVerifyEmail] = useState('');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Live validation flags (green checkmark when valid)
  const loginIdValid = isValidIdentifierValue(identifier);
  const loginPwdValid = isValidPasswordValue(loginPassword);

  const regNameValid = isValidNameValue(regName);
  const regPhoneValid = isValidPhoneValue(regPhone);
  const regEmailValid = regEmail.trim().length > 0 && isValidEmailValue(regEmail);
  const regPwdValid = isValidPasswordValue(regPassword);
  const regConfirmValid = isValidPasswordValue(regConfirmPassword) && regConfirmPassword === regPassword;

  const activeEmailValid = isValidEmailValue(activeEmail);
  const emailNameValid = isValidNameValue(emailName);
  const emailPhoneValid = emailPhone.trim().length > 0 && isValidPhoneValue(emailPhone);

  const resetIdValid = isValidIdentifierValue(resetIdentifier);
  const resetVerifyNameValid = isValidNameValue(resetVerifyName);
  const resetVerifyPhoneValid = resetVerifyPhone.trim().length > 0 && isValidPhoneValue(resetVerifyPhone);
  const resetVerifyEmailValid = resetVerifyEmail.trim().length > 0 && isValidEmailValue(resetVerifyEmail);
  const resetOtpValid = resetOtpCode.replace(/[^\d]/g, '').length === 6;
  const resetNewPwdValid = isValidPasswordValue(newPassword);
  const resetConfirmValid = isValidPasswordValue(confirmNewPassword) && confirmNewPassword === newPassword;

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setFeedback(null);
    setShowPassword(false);
    if (next === 'forgot') {
      setResetStep('identify');
      setResetToken('');
      setResetOtpCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResetVerifyName('');
      setResetVerifyPhone('');
      setResetVerifyEmail('');
      if (identifier.trim() && !resetIdentifier.trim()) {
        setResetIdentifier(identifier.trim());
      }
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!identifier.trim() || !loginPassword) {
      setFeedback({ type: 'err', text: 'Masukkan Nomor HP (Telepon/WA) atau Email dan password Anda.' });
      return;
    }
    setBusy(true);
    try {
      const res = await onLogin({ identifier: identifier.trim(), password: loginPassword });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Koneksi sedang terganggu. Silakan coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!regNameValid) {
      setFeedback({ type: 'err', text: 'Nama lengkap wajib diisi (minimal 2 karakter).' });
      return;
    }
    if (!regPhoneValid) {
      setFeedback({ type: 'err', text: 'Masukkan Nomor HP (Telepon/WA) yang valid.' });
      return;
    }
    if (!regPwdValid) {
      setFeedback({ type: 'err', text: 'Password wajib minimal 6 karakter.' });
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFeedback({ type: 'err', text: 'Konfirmasi password tidak sama dengan password.' });
      return;
    }

    setBusy(true);
    try {
      const res = await onRegister({
        fullName: regName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim() || undefined,
        password: regPassword,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal mendaftarkan akun. Periksa koneksi Anda.' });
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanedEmail = activeEmail.trim().toLowerCase();
    if (!isValidEmailValue(cleanedEmail)) {
      setFeedback({
        type: 'err',
        text: 'Masukkan atau pilih alamat email aktif yang valid dari HP/Laptop Anda.',
      });
      return;
    }

    setBusy(true);
    try {
      const res = await onEmailLogin({
        email: cleanedEmail,
        fullName: emailName.trim() || undefined,
        phone: emailPhone.trim() || undefined,
      });
      if (!res.ok) {
        if (res.requiresPassword) {
          setIdentifier(cleanedEmail);
          setResetIdentifier(cleanedEmail);
          setTab('login');
        }
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Koneksi sedang terganggu. Silakan coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetIdentifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!resetIdentifier.trim()) {
      setFeedback({ type: 'err', text: 'Masukkan Email atau Nomor HP (Telepon/WA) yang terdaftar.' });
      return;
    }

    setBusy(true);
    try {
      const res = await onRequestPasswordReset({
        identifier: resetIdentifier.trim(),
      });
      if (res.ok && res.mode === 'email_otp') {
        setResetMaskedEmail(res.maskedEmail || '');
        setResetStep('email_otp');
        setFeedback({ type: 'ok', text: res.message });
      } else if (res.ok && res.mode === 'verified_token' && res.resetToken) {
        setResetToken(res.resetToken);
        setResetMaskedEmail(res.maskedEmail || '');
        setResetStep('new_password');
        setFeedback({ type: 'ok', text: res.message });
      } else if (res.needsVerification) {
        setResetIdentifierType(res.identifierType || (resetIdentifier.includes('@') ? 'email' : 'phone'));
        setResetStep('verify');
        setFeedback({ type: 'ok', text: res.message });
      } else {
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Koneksi sedang terganggu. Silakan coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!resetVerifyName.trim() && !resetVerifyPhone.trim() && !resetVerifyEmail.trim()) {
      setFeedback({
        type: 'err',
        text: 'Isi salah satu data verifikasi (Nama Lengkap, Nomor HP, atau Email) yang terdaftar.',
      });
      return;
    }

    setBusy(true);
    try {
      const res = await onRequestPasswordReset({
        identifier: resetIdentifier.trim(),
        verifyName: resetVerifyName.trim() || undefined,
        verifyPhone: resetVerifyPhone.trim() || undefined,
        verifyEmail: resetVerifyEmail.trim() || undefined,
      });
      if (res.ok && res.resetToken) {
        setResetToken(res.resetToken);
        setResetMaskedEmail(res.maskedEmail || '');
        setResetStep('new_password');
        setFeedback({ type: 'ok', text: res.message });
      } else {
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Koneksi sedang terganggu. Silakan coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (resetStep === 'email_otp' && !resetOtpValid) {
      setFeedback({ type: 'err', text: 'Masukkan kode verifikasi 6 digit dari email Anda.' });
      return;
    }
    if (!resetNewPwdValid) {
      setFeedback({ type: 'err', text: 'Password baru wajib minimal 6 karakter.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFeedback({ type: 'err', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }

    setBusy(true);
    try {
      const res = await onResetPassword({
        identifier: resetIdentifier.trim(),
        resetToken: resetStep === 'new_password' ? resetToken : undefined,
        code: resetStep === 'email_otp' ? resetOtpCode.trim() : undefined,
        newPassword,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.message });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menyimpan password baru. Silakan coba lagi.' });
    } finally {
      setBusy(false);
    }
  };

  const baseInputH12 =
    'h-12 w-full rounded-xl border pl-10 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition';
  const baseInputH11 =
    'h-11 w-full rounded-xl border pl-10 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-950 lg:grid lg:grid-cols-2 lg:items-stretch">
      {/* Left Brand Editorial Panel (Desktop/Tablet) */}
      <div className="relative hidden overflow-hidden bg-black text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src={STORE_INFO.heroBannerSrc}
          alt="Studio sablon kaos"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/55"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <ConspiracyLogo size="md" className="ring-1 ring-white/20" />
          <p className="text-xs tracking-[0.22em] text-zinc-300">
            SCREEN PRINTING
          </p>
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <h1 className="font-display-heading text-4xl font-bold leading-[1.08] tracking-tight text-white xl:text-5xl">
            Masuk untuk Berbelanja Koleksi Resmi
          </h1>
          <p className="text-sm leading-relaxed text-zinc-300">
            Lihat katalog terbaru yang terhubung langsung ke toko resmi, pesan kaos dan layanan
            sablon dengan mudah, serta pantau status pesanan Anda dari mana saja.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-300">
            <span>Desa Tri Rukun, Wonosari</span>
            <span aria-hidden="true">·</span>
            <span>Kab. Boalemo, Gorontalo</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">WA {STORE_INFO.whatsappDisplay}</span>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-zinc-400">
          <span>© {new Date().getFullYear()} Toko Sablon Kaos</span>
          <a
            href={getWhatsAppUrl('Halo Admin, saya butuh bantuan masuk atau reset password akun.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-white hover:text-zinc-200 whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Bantuan WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Right Authentication Dashboard Panel */}
      <div className="flex min-h-screen flex-col justify-between bg-zinc-50 px-4 py-8 sm:px-8 lg:justify-center lg:px-12 xl:px-20">
        {/* Compact Mobile Brand Header (without duplicate CONSPIRACY text) */}
        <div className="mx-auto mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
          <div className="flex items-center gap-2.5">
            <ConspiracyLogo size="md" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900 truncate">
                Toko Sablon Kaos
              </p>
            </div>
          </div>
          <PWAInstallButton variant="header" />
        </div>

        {/* Main Auth Card */}
        <div className="mx-auto w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <h2 className="font-display-heading text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              {tab === 'login'
                ? 'Masuk ke Akun'
                : tab === 'register'
                  ? 'Daftar Akun Baru'
                  : tab === 'email'
                    ? 'Login Email Aktif'
                    : 'Lupa Password'}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              {tab === 'login'
                ? 'Gunakan akun terdaftar atau masuk langsung dengan email aktif Anda.'
                : tab === 'register'
                  ? 'Isi nama, nomor HP (Telepon/WA), dan password untuk membuat akun.'
                  : tab === 'email'
                    ? 'Pilih atau masukkan email aktif di HP atau Laptop Anda untuk langsung masuk.'
                    : 'Buat ulang password baru dengan Email atau Nomor HP tanpa memasukkan password lama.'}
            </p>
          </div>

          {/* Colorful 3D Segmented Tab Buttons */}
          {tab !== 'forgot' ? (
            <div
              role="tablist"
              aria-label="Pilihan autentikasi"
              className="mt-6 grid grid-cols-3 gap-2.5"
            >
              {(
                [
                  { id: 'login', label: 'Masuk', color: 'btn-3d-blue' },
                  { id: 'register', label: 'Daftar Akun', color: 'btn-3d-green' },
                  { id: 'email', label: 'Email Aktif', color: 'btn-3d-purple' },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => switchTab(item.id)}
                    className={`btn-3d ${item.color} min-h-[42px] rounded-xl px-2 text-xs font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-950 ${
                      active ? 'opacity-100 scale-[1.03]' : 'opacity-65 hover:opacity-95'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchTab('login')}
              className="btn-3d btn-3d-blue mt-5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Masuk</span>
            </button>
          )}

          {/* Feedback Alert */}
          {feedback && (
            <div
              role="alert"
              className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* TAB 1: LOGIN (Registered Account) */}
          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="mb-1.5 block text-xs font-semibold text-zinc-800"
                >
                  Nomor HP (Telepon/WA) atau Email
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Contoh: 0853xxxxxxxx atau nama@gmail.com"
                    className={getInputValidationClass(loginIdValid, baseInputH12)}
                  />
                  <ValidCheck show={loginIdValid} />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-zinc-800"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchTab('forgot')}
                    className="text-xs font-semibold text-orange-600 underline underline-offset-4 hover:text-orange-700 whitespace-nowrap"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan password akun Anda"
                    className={getInputValidationClass(
                      loginPwdValid,
                      'h-12 w-full rounded-xl border pl-10 pr-16 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                    )}
                  />
                  <ValidCheck show={loginPwdValid} offsetRight />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-3d btn-3d-blue flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
              >
                <span>{busy ? 'Memeriksa Akun...' : 'Masuk ke Menu Utama'}</span>
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>

              <div className="relative my-4 flex items-center justify-center">
                <div className="h-px w-full bg-zinc-200" />
                <span className="shrink-0 bg-white px-3 text-xs text-zinc-400">atau</span>
                <div className="h-px w-full bg-zinc-200" />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => switchTab('email')}
                  className="btn-3d btn-3d-purple flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Login Email Aktif</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('forgot')}
                  className="btn-3d btn-3d-orange flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Reset Password</span>
                </button>
              </div>

              <p className="pt-2 text-center text-xs text-zinc-600">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('register')}
                  className="font-bold text-emerald-700 underline underline-offset-4 hover:text-emerald-800"
                >
                  Daftar Akun Sekarang
                </button>
              </p>
            </form>
          )}

          {/* TAB 2: REGISTER (Nama, Nomor HP/WA, Password, Email optional) */}
          {tab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="reg-name"
                  className="mb-1.5 block text-xs font-semibold text-zinc-800"
                >
                  Nama Lengkap <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Masukkan nama lengkap Anda"
                    className={getInputValidationClass(regNameValid, baseInputH11)}
                  />
                  <ValidCheck show={regNameValid} />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="mb-1.5 block text-xs font-semibold text-zinc-800"
                >
                  Nomor HP (Telepon/WA) <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className={getInputValidationClass(regPhoneValid, baseInputH11)}
                  />
                  <ValidCheck show={regPhoneValid} />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-800"
                >
                  Email Aktif <span className="font-normal text-zinc-400">(opsional, untuk pemulihan)</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className={getInputValidationClass(regEmailValid, baseInputH11)}
                  />
                  <ValidCheck show={regEmailValid} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-xs font-semibold text-zinc-800"
                  >
                    Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min. 6 karakter"
                      className={getInputValidationClass(
                        regPwdValid,
                        'h-11 w-full rounded-xl border pl-9 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                      )}
                    />
                    <ValidCheck show={regPwdValid} />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="mb-1.5 block text-xs font-semibold text-zinc-800"
                  >
                    Ulangi Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang"
                      className={getInputValidationClass(
                        regConfirmValid,
                        'h-11 w-full rounded-xl border pl-3.5 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                      )}
                    />
                    <ValidCheck show={regConfirmValid} />
                  </div>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span>Tampilkan password</span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="btn-3d btn-3d-green flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
              >
                <span>{busy ? 'Mendaftarkan Akun...' : 'Daftar & Masuk Sekarang'}</span>
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>

              <p className="pt-1 text-center text-xs text-zinc-600">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="font-bold text-blue-700 underline underline-offset-4 hover:text-blue-800"
                >
                  Masuk di sini
                </button>
              </p>
            </form>
          )}

          {/* TAB 3: DIRECT LOGIN WITH ACTIVE EMAIL (Device Autofill Picker) */}
          {tab === 'email' && (
            <form onSubmit={handleEmailLoginSubmit} className="mt-5 space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-700">
                <p>
                  Ketuk kolom <strong>Email Aktif</strong> di bawah ini untuk memilih akun email
                  yang aktif di HP atau Laptop Anda secara otomatis (saran Chrome / Safari /
                  Google).
                </p>
              </div>

              <div>
                <label
                  htmlFor="active-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-800"
                >
                  Email Aktif di HP / Laptop <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="active-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoFocus
                    value={activeEmail}
                    onChange={(e) => setActiveEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className={getInputValidationClass(activeEmailValid, baseInputH12)}
                  />
                  <ValidCheck show={activeEmailValid} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="email-name"
                    className="mb-1.5 block text-xs font-semibold text-zinc-700"
                  >
                    Nama <span className="font-normal text-zinc-400">(opsional)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="email-name"
                      type="text"
                      autoComplete="name"
                      value={emailName}
                      onChange={(e) => setEmailName(e.target.value)}
                      placeholder="Nama Anda"
                      className={getInputValidationClass(
                        emailNameValid,
                        'h-11 w-full rounded-xl border pl-3.5 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                      )}
                    />
                    <ValidCheck show={emailNameValid} />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="email-phone"
                    className="mb-1.5 block text-xs font-semibold text-zinc-700"
                  >
                    No. WA <span className="font-normal text-zinc-400">(opsional)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="email-phone"
                      type="tel"
                      autoComplete="tel"
                      value={emailPhone}
                      onChange={(e) => setEmailPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className={getInputValidationClass(
                        emailPhoneValid,
                        'h-11 w-full rounded-xl border pl-3.5 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                      )}
                    />
                    <ValidCheck show={emailPhoneValid} />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-3d btn-3d-teal flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
              >
                <Mail className="h-4 w-4" />
                <span>{busy ? 'Memproses...' : 'Masuk dengan Email Ini'}</span>
              </button>

              <p className="pt-1 text-center text-xs text-zinc-600">
                Lupa password akun lama?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('forgot')}
                  className="font-bold text-orange-600 underline underline-offset-4 hover:text-orange-700"
                >
                  Buat Password Baru
                </button>
              </p>
            </form>
          )}

          {/* TAB 4: FORGOT PASSWORD & RESET (No Old Password Required!) */}
          {tab === 'forgot' && (
            <div className="mt-5 space-y-4">
              {resetStep === 'identify' && (
                <form onSubmit={handleResetIdentifySubmit} className="space-y-4">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-700">
                    Masukkan <strong>Email</strong> atau <strong>Nomor HP (Telepon/WA)</strong> yang
                    terdaftar. Anda dapat langsung membuat password baru tanpa diminta password lama.
                  </div>

                  <div>
                    <label
                      htmlFor="reset-identifier"
                      className="mb-1.5 block text-xs font-semibold text-zinc-800"
                    >
                      Email atau Nomor HP (Telepon/WA) Terdaftar
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        id="reset-identifier"
                        type="text"
                        required
                        autoComplete="email"
                        autoFocus
                        value={resetIdentifier}
                        onChange={(e) => setResetIdentifier(e.target.value)}
                        placeholder="nama@gmail.com atau 0853xxxxxxxx"
                        className={getInputValidationClass(resetIdValid, baseInputH12)}
                      />
                      <ValidCheck show={resetIdValid} />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-3d btn-3d-orange flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{busy ? 'Memeriksa Akun...' : 'Lanjutkan Reset Password'}</span>
                  </button>
                </form>
              )}

              {resetStep === 'verify' && (
                <form onSubmit={handleResetVerifySubmit} className="space-y-3.5">
                  <p className="text-xs text-zinc-600">
                    Akun: <strong className="text-zinc-950">{resetIdentifier}</strong>
                  </p>

                  <div>
                    <label
                      htmlFor="verify-name"
                      className="mb-1.5 block text-xs font-semibold text-zinc-800"
                    >
                      Nama Lengkap Terdaftar
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        id="verify-name"
                        type="text"
                        autoComplete="name"
                        value={resetVerifyName}
                        onChange={(e) => setResetVerifyName(e.target.value)}
                        placeholder="Masukkan nama saat mendaftar"
                        className={getInputValidationClass(resetVerifyNameValid, baseInputH11)}
                      />
                      <ValidCheck show={resetVerifyNameValid} />
                    </div>
                  </div>

                  {resetIdentifierType === 'email' ? (
                    <div>
                      <label
                        htmlFor="verify-phone"
                        className="mb-1.5 block text-xs font-semibold text-zinc-800"
                      >
                        Atau Nomor HP (Telepon/WA) Terdaftar
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <input
                          id="verify-phone"
                          type="tel"
                          autoComplete="tel"
                          value={resetVerifyPhone}
                          onChange={(e) => setResetVerifyPhone(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className={getInputValidationClass(resetVerifyPhoneValid, baseInputH11)}
                        />
                        <ValidCheck show={resetVerifyPhoneValid} />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="verify-email"
                        className="mb-1.5 block text-xs font-semibold text-zinc-800"
                      >
                        Atau Email Terdaftar
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <input
                          id="verify-email"
                          type="email"
                          autoComplete="email"
                          value={resetVerifyEmail}
                          onChange={(e) => setResetVerifyEmail(e.target.value)}
                          placeholder="nama@gmail.com"
                          className={getInputValidationClass(resetVerifyEmailValid, baseInputH11)}
                        />
                        <ValidCheck show={resetVerifyEmailValid} />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep('identify');
                        setFeedback(null);
                      }}
                      className="btn-3d btn-3d-purple min-h-[46px] rounded-xl px-4 text-xs font-bold whitespace-nowrap"
                    >
                      Ubah
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-3d btn-3d-orange flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
                    >
                      <span>{busy ? 'Memverifikasi...' : 'Verifikasi & Buat Password'}</span>
                    </button>
                  </div>
                </form>
              )}

              {(resetStep === 'email_otp' || resetStep === 'new_password') && (
                <form onSubmit={handleResetFinalSubmit} className="space-y-3.5">
                  {resetStep === 'email_otp' && (
                    <div>
                      <label
                        htmlFor="reset-otp"
                        className="mb-1.5 block text-xs font-semibold text-zinc-800"
                      >
                        Kode Verifikasi 6 Digit {resetMaskedEmail ? `(${resetMaskedEmail})` : ''}
                      </label>
                      <div className="relative">
                        <input
                          id="reset-otp"
                          type="text"
                          inputMode="numeric"
                          required
                          maxLength={6}
                          value={resetOtpCode}
                          onChange={(e) => setResetOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="Masukkan 6 digit kode"
                          className={getInputValidationClass(
                            resetOtpValid,
                            'h-12 w-full rounded-xl border px-10 font-mono text-center text-lg tracking-[0.35em] text-zinc-950 tabular-nums focus:outline-none focus:ring-2 transition'
                          )}
                        />
                        <ValidCheck show={resetOtpValid} />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="reset-new-password"
                      className="mb-1.5 block text-xs font-semibold text-zinc-800"
                    >
                      Password Baru <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        id="reset-new-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        autoFocus={resetStep === 'new_password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className={getInputValidationClass(
                          resetNewPwdValid,
                          'h-12 w-full rounded-xl border pl-10 pr-16 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                        )}
                      />
                      <ValidCheck show={resetNewPwdValid} offsetRight />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reset-confirm-password"
                      className="mb-1.5 block text-xs font-semibold text-zinc-800"
                    >
                      Ulangi Password Baru <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="reset-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Ketik ulang password baru"
                        className={getInputValidationClass(
                          resetConfirmValid,
                          'h-12 w-full rounded-xl border pl-3.5 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition'
                        )}
                      />
                      <ValidCheck show={resetConfirmValid} />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-3d btn-3d-green flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-60 whitespace-nowrap"
                  >
                    <span>{busy ? 'Menyimpan...' : 'Simpan Password Baru & Masuk'}</span>
                    {!busy && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              )}

              <div className="border-t border-zinc-100 pt-3 text-center">
                <a
                  href={getWhatsAppUrl(
                    `Halo Admin, mohon bantu reset password untuk akun: ${resetIdentifier || '(belum diisi)'}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Butuh bantuan? Hubungi Admin via WhatsApp</span>
                </a>
              </div>
            </div>
          )}

          {/* Subtle security note */}
          <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-zinc-100 pt-4 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <span>Password dienkripsi aman · Data pelanggan terlindungi</span>
          </div>
        </div>

        {/* Mobile Footer */}
        <div className="mx-auto mt-6 flex w-full max-w-md flex-col items-center gap-2 text-center text-[11px] text-zinc-500 lg:hidden">
          <div className="flex items-center gap-2">
            <span>{STORE_INFO.ownerName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">WA {STORE_INFO.whatsappDisplay}</span>
          </div>
          <a
            href={getWhatsAppUrl('Halo Admin, saya butuh bantuan masuk atau reset password akun.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-zinc-800 hover:underline"
          >
            <MessageCircle className="h-3 w-3" />
            <span>Bantuan via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
};
