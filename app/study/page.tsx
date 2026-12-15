'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { speakMandarin } from '@/lib/speech';
import { calculateSM2, Rating, SRSState } from '@/lib/srs';
import { Volume2, Snail, Eye, EyeOff, CheckCircle2, RotateCcw } from 'lucide-react';
import Link from 'next/link';

interface StudyCard {
  id: number;
  hsk_level: number;
  hanzi: string;
  pinyin: string;
  meaning_id: string;
  part_of_speech: string | null;
  example_hanzi: string | null;
  example_pinyin: string | null;
  example_meaning_id: string | null;
  progress?: SRSState & { id?: number };
}

export default function StudyPage() {
  const [queue, setQueue] = useState([] as StudyCard[]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showPinyinHint, setShowPinyinHint] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sessionStats, setSessionStats] = useState({ reviewed: 0, newLearned: 0 });

  const loadStudyQueue = useCallback(async () => {
    setLoading(true);
    const nowIso = new Date().toISOString();

    const [{ data: vocabs }, { data: progressList }] = await Promise.all([
      supabase.from('vocabularies').select('*').order('id', { ascending: true }),
      supabase.from('user_progress').select('*'),
    ]);

    if (!vocabs) {
      setLoading(false);
      return;
    }

    const progressMap: Record<number, SRSState & { next_review_date: string }> = {};
    (progressList || []).forEach((p) => {
      progressMap[p.vocab_id] = p;
    });

    const dueCards: StudyCard[] = [];
    const newCards: StudyCard[] = [];

    for (const v of vocabs) {
      const prog = progressMap[v.id];
      if (!prog) {
        newCards.push({ ...v });
      } else if (new Date(prog.next_review_date) <= new Date(nowIso)) {
        dueCards.push({ ...v, progress: prog });
      }
    }

    const combined = [...dueCards, ...newCards.slice(0, 10)];
    setQueue(combined);
    setCurrentIndex(0);
    setIsFlipped(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadStudyQueue();
  }, [loadStudyQueue]);

  const currentCard = queue[currentIndex];

  const handleReveal = () => {
    setIsFlipped(true);
    if (currentCard) {
      speakMandarin(currentCard.hanzi, 0.9);
    }
  };

  const handleRate = async (rating: Rating) => {
    if (!currentCard || saving) return;
    setSaving(true);

    const isNewCard = !currentCard.progress;
    const nextSRS = calculateSM2(rating, currentCard.progress);

    await supabase.from('user_progress').upsert(
      {
        vocab_id: currentCard.id,
        status: nextSRS.status,
        ease_factor: nextSRS.ease_factor,
        interval_days: nextSRS.interval_days,
        repetitions: nextSRS.repetitions,
        next_review_date: nextSRS.next_review_date,
        last_reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'vocab_id' }
    );

    const today = new Date().toLocaleDateString('en-CA');
    const { data: existingLog } = await supabase
      .from('study_logs')
      .select('*')
      .eq('study_date', today)
      .maybeSingle();

    await supabase.from('study_logs').upsert(
      {
        study_date: today,
        cards_reviewed: (existingLog?.cards_reviewed ?? 0) + 1,
        new_cards_learned: (existingLog?.new_cards_learned ?? 0) + (isNewCard ? 1 : 0),
        minutes_spent: (existingLog?.minutes_spent ?? 0) + 1,
      },
      { onConflict: 'study_date' }
    );

    setSessionStats((prev) => ({
      reviewed: prev.reviewed + 1,
      newLearned: prev.newLearned + (isNewCard ? 1 : 0),
    }));

    if (rating === 1) {
      setQueue((prev) => [...prev, { ...currentCard, progress: nextSRS }]);
    }

    setIsFlipped(false);
    setShowPinyinHint(false);
    setCurrentIndex((prev) => prev + 1);
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="text-sm font-semibold text-slate-500">Menyiapkan kartu hafalan...</p>
      </div>
    );
  }

  if (!currentCard) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center text-center">
        <div className="rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 p-5 text-emerald-600 shadow-sm">
          <CheckCircle2 className="h-14 w-14" />
        </div>
        <p className="font-hanzi mt-4 text-2xl font-bold text-emerald-700">太棒了！</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Target Hari Ini Selesai!</h1>
        <p className="mt-2 text-sm text-slate-600">
          Semua antrean kosakata jatuh tempo sudah Anda selesaikan.
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Kartu Diulas</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{sessionStats.reviewed}</p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Kosakata Baru</p>
            <p className="mt-1 text-2xl font-extrabold text-red-600">{sessionStats.newLearned}</p>
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-2.5">
          <Link
            href="/"
            className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 py-3.5 text-sm font-extrabold text-white shadow-md"
          >
            Kembali ke Beranda
          </Link>
          <button
            onClick={loadStudyQueue}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700"
          >
            <RotateCcw className="h-4 w-4" /> Cek Antrean Lagi
          </button>
        </div>
      </div>
    );
  }

  const remaining = queue.length - currentIndex;

  return (
    <div className="flex min-h-[80vh] flex-col justify-between space-y-4">
      {/* Progress Bar Atas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span className="rounded-full bg-white px-3 py-1 shadow-2xs">
            {currentCard.progress ? 'Ulasan' : 'Kata Baru'} • HSK {currentCard.hsk_level}
          </span>
          <span>Sisa {remaining} kartu</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-300"
            style={{ width: `${(currentIndex / queue.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Kartu Utama */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-md shadow-slate-900/5">
        <div className="flex flex-col items-center text-center">
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            {currentCard.part_of_speech || 'kosakata'}
          </span>

          <h2 className="font-hanzi mt-6 text-6xl font-bold tracking-wide text-slate-900">
            {currentCard.hanzi}
          </h2>

          {!isFlipped && (
            <button
              onClick={() => setShowPinyinHint(!showPinyinHint)}
              className="mt-4 flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-600 active:scale-95"
            >
              {showPinyinHint ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> {currentCard.pinyin}
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Intip Pinyin
                </>
              )}
            </button>
          )}

          <div className="mt-5 flex items-center gap-3">
            <button
              onClick={() => speakMandarin(currentCard.hanzi, 0.9)}
              className="flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-2 text-xs font-bold text-red-600 active:scale-95"
            >
              <Volume2 className="h-4 w-4" /> Normal
            </button>
            <button
              onClick={() => speakMandarin(currentCard.hanzi, 0.55)}
              className="flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 active:scale-95"
            >
              <Snail className="h-4 w-4" /> Lambat
            </button>
          </div>
        </div>

        {isFlipped && (
          <div className="mt-6 border-t border-slate-100 pt-5 text-center transition-all duration-200">
            <p className="text-xl font-extrabold text-red-600">{currentCard.pinyin}</p>
            <p className="mt-1 text-lg font-bold text-slate-800">{currentCard.meaning_id}</p>

            {currentCard.example_hanzi && (
              <div className="mt-5 rounded-2xl border border-amber-100 bg-[#FAF8F5] p-4 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                    Contoh Kalimat
                  </span>
                  <button
                    onClick={() => speakMandarin(currentCard.example_hanzi!, 0.85)}
                    className="rounded-full bg-white p-1.5 text-red-600 shadow-xs"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="font-hanzi mt-1.5 text-base font-bold text-slate-900">
                  {currentCard.example_hanzi}
                </p>
                <p className="text-xs font-semibold text-red-600">
                  {currentCard.example_pinyin}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {currentCard.example_meaning_id}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tombol Bawah Taktil */}
      <div className="pt-1">
        {!isFlipped ? (
          <button
            onClick={handleReveal}
            className="w-full rounded-2xl bg-slate-900 py-4 text-base font-extrabold text-white shadow-md transition-transform active:translate-y-0.5"
          >
            Lihat Jawaban
          </button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            <button
              disabled={saving}
              onClick={() => handleRate(1)}
              className="flex flex-col items-center rounded-2xl border-b-4 border-rose-300 bg-rose-100 py-3 text-rose-800 active:translate-y-0.5"
            >
              <span className="text-sm font-extrabold">Lupa</span>
              <span className="text-[10px] font-semibold">10 mnt</span>
            </button>
            <button
              disabled={saving}
              onClick={() => handleRate(2)}
              className="flex flex-col items-center rounded-2xl border-b-4 border-amber-300 bg-amber-100 py-3 text-amber-900 active:translate-y-0.5"
            >
              <span className="text-sm font-extrabold">Sulit</span>
              <span className="text-[10px] font-semibold">
                {calculateSM2(2, currentCard.progress).interval_days} hr
              </span>
            </button>
            <button
              disabled={saving}
              onClick={() => handleRate(3)}
              className="flex flex-col items-center rounded-2xl border-b-4 border-emerald-300 bg-emerald-100 py-3 text-emerald-900 active:translate-y-0.5"
            >
              <span className="text-sm font-extrabold">Ingat</span>
              <span className="text-[10px] font-semibold">
                {calculateSM2(3, currentCard.progress).interval_days} hr
              </span>
            </button>
            <button
              disabled={saving}
              onClick={() => handleRate(4)}
              className="flex flex-col items-center rounded-2xl border-b-4 border-sky-300 bg-sky-100 py-3 text-sky-900 active:translate-y-0.5"
            >
              <span className="text-sm font-extrabold">Mudah</span>
              <span className="text-[10px] font-semibold">
                {calculateSM2(4, currentCard.progress).interval_days} hr
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}