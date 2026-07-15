'use client';

export const dynamic = 'force-dynamic';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Eye, EyeOff, Lock } from 'lucide-react';

const BRAND = (process.env.NEXT_PUBLIC_CRM_BRAND || 'CRM').trim() || 'CRM';

function SignInInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/crm';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Veuillez renseigner votre email et votre mot de passe.');
      return;
    }
    setLoading(true);
    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        callbackUrl,
        redirect: false,
      });
      if (result?.error) {
        setError('Identifiants invalides.');
      } else {
        router.push(callbackUrl);
      }
    } catch {
      setError('Identifiants invalides.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F1EA] p-4">
      <form
        noValidate
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"
      >
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2A201A] text-white">
            <Lock size={22} />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#2A201A]">{BRAND}</h1>
          <p className="text-sm text-[#8A8A8A]">Connexion administrateur</p>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium text-[#2A201A]">
              Email
            </label>
            <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white px-4 py-3 transition-colors focus-within:border-[#C7A67A]">
              <input
                id="email"
                name="email"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full bg-transparent text-base text-[#2A201A] outline-none placeholder:text-[#A3A3A3]"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-[#2A201A]">
              Mot de passe
            </label>
            <div className="flex items-center overflow-hidden rounded-lg border border-[#E5E5E5] bg-white px-4 py-3 transition-colors focus-within:border-[#C7A67A]">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-base text-[#2A201A] outline-none placeholder:text-[#A3A3A3]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="ml-2 text-[#8A8A8A] transition-colors hover:text-[#2A201A]"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-[#DC2626]/20 bg-[#DC2626]/5 p-3 text-sm text-[#DC2626]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#2A201A] px-4 py-3 text-base font-semibold text-white transition-all hover:bg-[#3A2B23] disabled:opacity-50"
          >
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F1EA] text-[#2A201A]">
          Chargement…
        </div>
      }
    >
      <SignInInner />
    </Suspense>
  );
}
