'use client';

import { useEffect, useState } from 'react';
import { Lock, Delete } from 'lucide-react';

export default function PinGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState(false);

  const requiredPin = process.env.NEXT_PUBLIC_APP_PIN || '123456';

  useEffect(() => {
    const saved = localStorage.getItem('mandarin_app_unlocked');
    if (saved === requiredPin) {
      setUnlocked(true);
    }
    setChecking(false);
  }, [requiredPin]);

  const handleDigit = (digit: string) => {
    if (pinInput.length >= requiredPin.length) return;
    const next = pinInput + digit;
    setPinInput(next);
    setError(false);

    if (next.length === requiredPin.length) {
      if (next === requiredPin) {
        localStorage.setItem('mandarin_app_unlocked', next);
        setUnlocked(true);
      } else {
        setError(true);
        setTimeout(() => setPinInput(''), 400);
      }
    }
  };

  const handleDelete = () => {
    setPinInput((prev) => prev.slice(0, -1));
    setError(false);
  };

  if (checking) return null;
  if (unlocked) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 px-6 text-white">
      <div className="rounded-full bg-red-600/20 p-4 text-red-500">
        <Lock className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-xl font-bold">Mandarin Mastery</h1>
      <p className="mt-1 text-xs text-slate-400">Masukkan PIN Pribadi Anda</p>

      {/* Indikator Titik PIN */}
      <div className="mt-6 flex gap-3">
        {Array.from({ length: requiredPin.length }).map((_, idx) => (
          <div
            key={idx}
            className={`h-3.5 w-3.5 rounded-full transition-all ${
              error
                ? 'bg-rose-500 scale-110'
                : idx < pinInput.length
                ? 'bg-red-500'
                : 'bg-slate-700'
            }`}
          />
        ))}
      </div>

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-400">PIN salah, coba lagi</p>
      )}

      {/* Keypad Numerik */}
      <div className="mt-8 grid w-full max-w-[260px] grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            onClick={() => handleDigit(num)}
            className="flex h-16 items-center justify-center rounded-2xl bg-slate-800 text-xl font-bold active:bg-red-600"
          >
            {num}
          </button>
        ))}
        <div />
        <button
          onClick={() => handleDigit('0')}
          className="flex h-16 items-center justify-center rounded-2xl bg-slate-800 text-xl font-bold active:bg-red-600"
        >
          0
        </button>
        <button
          onClick={handleDelete}
          className="flex h-16 items-center justify-center rounded-2xl bg-slate-800/60 text-slate-300 active:bg-slate-700"
        >
          <Delete className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}