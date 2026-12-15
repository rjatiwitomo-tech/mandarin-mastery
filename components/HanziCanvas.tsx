'use client';

import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { Play, PenTool, Eye, EyeOff, RotateCcw, CheckCircle2 } from 'lucide-react';

interface HanziCanvasProps {
  character: string;
}

export default function HanziCanvas({ character }: HanziCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [showOutline, setShowOutline] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    if (!containerRef.current || !character) return;

    // Bersihkan kanvas sebelum memuat karakter baru
    containerRef.current.innerHTML = '';
    setIsCompleted(false);
    setMistakes(0);

    const writer = HanziWriter.create(containerRef.current, character, {
      width: 240,
      height: 240,
      padding: 15,
      showOutline: true,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 250,
      strokeColor: '#0f172a', // slate-900
      radicalColor: '#dc2626', // red-600 (menandai radikal utama)
      outlineColor: '#cbd5e1', // slate-300
      drawingColor: '#dc2626', // red-600
      drawingWidth: 16,
      showHintAfterMisses: 2,
      highlightOnComplete: true,
    });

    writerRef.current = writer;

    // Langsung aktifkan mode latihan menulis
    writer.quiz({
      onMistake: () => {
        setMistakes((prev) => prev + 1);
      },
      onComplete: () => {
        setIsCompleted(true);
      },
    });
  }, [character]);

  const handleAnimate = () => {
    setIsCompleted(false);
    writerRef.current?.animateCharacter({
      onComplete: () => {
        // Setelah animasi selesai, kembali ke mode menulis
        handleResetQuiz();
      },
    });
  };

  const handleResetQuiz = () => {
    setIsCompleted(false);
    setMistakes(0);
    writerRef.current?.quiz({
      onMistake: () => setMistakes((prev) => prev + 1),
      onComplete: () => setIsCompleted(true),
    });
  };

  const toggleOutline = () => {
    if (!writerRef.current) return;
    if (showOutline) {
      writerRef.current.hideOutline();
    } else {
      writerRef.current.showOutline();
    }
    setShowOutline(!showOutline);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Kotak Kanvas Tianzige (Grid Latihan Mandarin) */}
      <div className="relative flex h-[244px] w-[244px] items-center justify-center rounded-2xl border-2 border-slate-300 bg-white shadow-inner touch-none select-none">
        {/* Garis bantu silang & diagonal khas buku tulis Hanzi */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full text-slate-200"
          viewBox="0 0 240 240"
        >
          <line x1="120" y1="0" x2="120" y2="240" stroke="currentColor" strokeDasharray="4 4" />
          <line x1="0" y1="120" x2="240" y2="120" stroke="currentColor" strokeDasharray="4 4" />
          <line x1="0" y1="0" x2="240" y2="240" stroke="currentColor" strokeDasharray="4 4" />
          <line x1="240" y1="0" x2="0" y2="240" stroke="currentColor" strokeDasharray="4 4" />
        </svg>

        {/* Target render HanziWriter */}
        <div ref={containerRef} className="relative z-10" />
      </div>

      {/* Status & Umpan Balik */}
      <div className="mt-3 flex h-6 items-center justify-center">
        {isCompleted ? (
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
            <CheckCircle2 className="h-4 w-4" /> Goresan Tepat! ({mistakes} salah)
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <PenTool className="h-3.5 w-3.5 text-red-500" />
            Gores langsung di kotak • Salah: {mistakes}
          </span>
        )}
      </div>

      {/* Tombol Kontrol Kanvas */}
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={handleAnimate}
          className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 active:scale-95"
        >
          <Play className="h-3.5 w-3.5" /> Contoh Urutan
        </button>
        <button
          onClick={toggleOutline}
          className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 active:scale-95"
        >
          {showOutline ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showOutline ? 'Sembunyi Bayangan' : 'Tampil Bayangan'}
        </button>
        <button
          onClick={handleResetQuiz}
          className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Ulang
        </button>
      </div>
    </div>
  );
}