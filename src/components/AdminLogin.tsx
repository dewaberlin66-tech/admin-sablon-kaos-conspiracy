import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { STORE_DEFAULTS } from '../lib/constants';
import type { AdminSession } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface AdminLoginProps {
  onSuccess: (session: AdminSession) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess }) => {
  const [accountName, setAccountName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [accountValid, setAccountValid] = useState(false);
  const [canLogin, setCanLogin] = useState(false);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const trimmedAccount = accountName.trim();
    if (!trimmedAccount || !password) {
      setAccountValid(false);
      setCanLogin(false);
      setChecking(false);
      return;
    }

    const controller = new AbortController();
    setChecking(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/auth/verify-inputs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accountName: trimmedAccount, password }),
          signal: controller.signal,
        });
        if (!res.ok) {
          setAccountValid(false);
          setCanLogin(false);
          return;
        }
        const data = (await res.json()) as {
          accountValid?: boolean;
          canLogin?: boolean;
        };
        setAccountValid(Boolean(data.accountValid));
        setCanLogin(Boolean(data.canLogin));
        if (data.canLogin) {
          setErrorMsg('');
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setAccountValid(false);
          setCanLogin(false);
        }
      } finally {
        setChecking(false);
      }
    }, 120);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [accountName, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canLogin || submitting) return;

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountName: accountName.trim(), password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        admin?: { accountName: string; name: string };
        message?: string;
      };
      if (!res.ok || !data.ok || !data.token || !data.admin) {
        setErrorMsg(data.message || 'Nama akun atau kata sandi admin tidak sesuai.');
        setCanLogin(false);
        return;
      }
      onSuccess({
        token: data.token,
        accountName: data.admin.accountName,
        name: data.admin.name,
      });
    } catch {
      setErrorMsg('Gagal menghubungi server autentikasi. Coba beberapa saat lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8F9FA] px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="flex items-center gap-3.5 border-b border-zinc-100 pb-6">
          <img
            src={STORE_DEFAULTS.logoSrc}
            alt="Logo Sablon Kaos Conspiracy"
            className="h-14 w-14 shrink-0 rounded-xl bg-black object-contain"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {STORE_DEFAULTS.brandName}
            </p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-950">
              Admin Sablon Kaos Conspiracy
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-account"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-700"
            >
              Nama Akun Admin
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="admin-account"
                type="text"
                required
                autoComplete="username"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Masukkan nama akun admin"
                className="h-11 w-full rounded-xl border border-zinc-300 bg-zinc-50 pl-10 pr-10 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
              {accountValid && (
                <CheckCircle2
                  aria-label="Nama akun sesuai"
                  className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                />
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-700"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi admin"
                className="h-11 w-full rounded-xl border border-zinc-300 bg-zinc-50 pl-10 pr-11 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              canLogin
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600'
            }`}
          >
            <ShieldCheck
              className={`h-4 w-4 shrink-0 ${canLogin ? 'text-emerald-600' : 'text-zinc-400'}`}
            />
            <span>
              {canLogin
                ? 'Nama akun & kata sandi benar — tombol Login sudah aktif.'
                : checking
                  ? 'Memeriksa akses admin...'
                  : 'Tombol Login hanya aktif jika nama akun dan kata sandi benar.'}
            </span>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!canLogin || submitting}
            className={`h-11 w-full rounded-xl text-sm font-semibold transition ${
              canLogin && !submitting
                ? 'bg-zinc-950 text-white hover:bg-zinc-800 cursor-pointer'
                : 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
            }`}
          >
            {submitting ? 'Memproses...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-zinc-100 pt-4 text-center">
          <p className="text-[11px] text-zinc-500">
            {STORE_DEFAULTS.address} {STORE_DEFAULTS.postalCode}
          </p>
          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
};
