'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { speakMandarin } from '@/lib/speech';
import HanziCanvas from '@/components/HanziCanvas';
import {
  PenTool,
  Headphones,
  Volume2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';

interface VocabItem {
  id: number;
  hsk_level: number;
  hanzi: string;
  pinyin: string;
  meaning_id: string;
}

export default function PracticePage() {
  const [mode, setMode] = useState<'write' | 'quiz'>('write');
  const [vocabs, setVocabs] = useState<VocabItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State Mode Menulis
  const [wordIndex, setWordIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);

  // State Mode Kuis
  const [quizQuestion, setQuizQuestion] = useState<VocabItem | null>(null);
  const [quizOptions, setQuizOptions] = useState<VocabItem[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    async function loadVocabs() {
      const { data } = await supabase
        .from('vocabularies')
        .select('id, hsk_level, hanzi, pinyin, meaning_id')
        .order('id', { ascending: true });

      setVocabs(data || []);
      setLoading(false);
    }
    loadVocabs();
  }, []);

  // Generator soal kuis listening acak
  const generateQuiz = useCallback(
    (list: VocabItem[]) => {
      if (list.length === 0) return;
      const shuffled = [...list].sort(() => Math.random() - 0.5);
      const target = shuffled[0];
      const choices = shuffled.slice(0, Math.min(4, shuffled.length)).sort(() => Math.random() - 0.5);

      setQuizQuestion(target);
      setQuizOptions(choices);
      setSelectedOptionId(null);

      // Putar audio soal otomatis setelah jeda singkat
      setTimeout(() => {
        speakMandarin(target.hanzi, 0.85);
      }, 250);
    },
    []
  );

  useEffect(() => {
    if (mode === 'quiz' && vocabs.length > 0 && !quizQuestion) {
      generateQuiz(vocabs);
    }
  }, [mode, vocabs, quizQuestion, generateQuiz]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="text-sm text-slate-500">Memuat modul latihan...</p>
      </div>
    );
  }

  if (vocabs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
        <p className="text-sm text-slate-500">Belum ada kosakata di database.</p>
      </div>
    );
  }

  const currentWord = vocabs[wordIndex];
  // Pecah kata (misal "你好" menjadi ['你', '好'])
  const characters = Array.from(currentWord.hanzi);
  const activeChar = characters[charIndex] || characters[0];

  const handleSelectWord = (newIdx: number) => {
    setWordIndex(newIdx);
    setCharIndex(0);
  };

  const handleAnswerQuiz = (option: VocabItem) => {
    if (selectedOptionId !== null || !quizQuestion) return;
    setSelectedOptionId(option.id);
    const isCorrect = option.id === quizQuestion.id;
    setQuizScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    speakMandarin(option.hanzi, 0.9);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Ruang Latihan</h1>
        <p className="text-xs text-slate-500">Asah urutan goresan Hanzi & pendengaran nada</p>
      </header>

      {/* Tab Switcher Mode Latihan */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/70 p-1">
        <button
          onClick={() => setMode('write')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === 'write'
              ? 'bg-white text-red-600 shadow-xs'
              : 'text-slate-600'
          }`}
        >
          <PenTool className="h-4 w-4" /> Tulis Hanzi
        </button>
        <button
          onClick={() => {
            setMode('quiz');
            if (!quizQuestion) generateQuiz(vocabs);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === 'quiz'
              ? 'bg-white text-red-600 shadow-xs'
              : 'text-slate-600'
          }`}
        >
          <Headphones className="h-4 w-4" /> Kuis Listening
        </button>
      </div>

      {/* MODE 1: LATIHAN MENULIS HANZI */}
      {mode === 'write' && (
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          {/* Navigasi Antar Kosakata */}
          <div className="flex items-center justify-between">
            <button
              onClick={() =>
                handleSelectWord((wordIndex - 1 + vocabs.length) % vocabs.length)
              }
              className="rounded-full bg-slate-100 p-2 text-slate-700 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <span className="text-lg font-bold text-red-600">{currentWord.pinyin}</span>
                <button
                  onClick={() => speakMandarin(currentWord.hanzi, 0.85)}
                  className="rounded-full bg-red-50 p-1.5 text-red-600"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm font-medium text-slate-700">{currentWord.meaning_id}</p>
            </div>

            <button
              onClick={() => handleSelectWord((wordIndex + 1) % vocabs.length)}
              className="rounded-full bg-slate-100 p-2 text-slate-700 active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Pemilih Karakter jika kata terdiri dari > 1 Hanzi */}
          <div className="flex justify-center gap-2">
            {characters.map((ch, idx) => (
              <button
                key={idx}
                onClick={() => setCharIndex(idx)}
                className={`h-11 w-11 rounded-xl text-xl font-bold transition-all ${
                  charIndex === idx
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          {/* Komponen Kanvas Goresan */}
          <HanziCanvas character={activeChar} />
        </div>
      )}

      {/* MODE 2: KUIS LISTENING */}
      {mode === 'quiz' && quizQuestion && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <span className="text-xs font-medium text-slate-500">
              Skor Sesi: <strong className="text-slate-900">{quizScore.correct}</strong> / {quizScore.total}
            </span>
            <button
              onClick={() => {
                setQuizScore({ correct: 0, total: 0 });
                generateQuiz(vocabs);
              }}
              className="flex items-center gap-1 text-xs font-semibold text-red-600"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Skor
            </button>
          </div>

          {/* Kartu Pemutar Soal */}
          <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Dengarkan & Pilih Hanzi yang Tepat
            </p>
            <button
              onClick={() => speakMandarin(quizQuestion.hanzi, 0.85)}
              className="mt-4 flex h-20 w-20 items-center justify-center rounded-full bg-red-600 text-white shadow-md active:scale-95"
            >
              <Volume2 className="h-9 w-9" />
            </button>
            <button
              onClick={() => speakMandarin(quizQuestion.hanzi, 0.55)}
              className="mt-3 text-xs font-medium text-slate-500 underline"
            >
              Putar versi lambat
            </button>
          </div>

          {/* Pilihan Jawaban */}
          <div className="grid grid-cols-1 gap-2.5">
            {quizOptions.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrect = opt.id === quizQuestion.id;
              const showResult = selectedOptionId !== null;

              let btnStyle = 'border-slate-200 bg-white text-slate-900';
              if (showResult) {
                if (isCorrect) {
                  btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                } else if (isSelected) {
                  btnStyle = 'border-rose-500 bg-rose-50 text-rose-900';
                } else {
                  btnStyle = 'border-slate-200 bg-white opacity-50';
                }
              }

              return (
                <button
                  key={opt.id}
                  onClick={() => handleAnswerQuiz(opt)}
                  className={`flex items-center justify-between rounded-2xl border-2 p-4 text-left transition-all ${btnStyle}`}
                >
                  <div>
                    <span className="text-2xl font-bold">{opt.hanzi}</span>
                    {showResult && (
                      <p className="mt-0.5 text-xs font-medium text-slate-600">
                        {opt.pinyin} — {opt.meaning_id}
                      </p>
                    )}
                  </div>
                  {showResult && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  )}
                  {showResult && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOptionId !== null && (
            <button
              onClick={() => generateQuiz(vocabs)}
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-sm active:scale-[0.99]"
            >
              Soal Berikutnya
            </button>
          )}
        </div>
      )}
    </div>
  );
}