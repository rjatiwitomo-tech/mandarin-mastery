'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { speakMandarin } from '@/lib/speech';
import { pinyin } from 'pinyin-pro';
import {
  Volume2,
  Snail,
  Eye,
  EyeOff,
  Plus,
  Check,
  BookOpen,
  X,
} from 'lucide-react';

interface ReadingMaterial {
  id: number;
  hsk_level: number;
  title_hanzi: string;
  title_pinyin: string | null;
  title_id: string;
  content_hanzi: string;
  content_translation_id: string | null;
}

interface VocabMatch {
  id: number;
  hanzi: string;
  pinyin: string;
  meaning_id: string;
}

interface InspectedWord {
  hanzi: string;
  pinyinText: string;
  meaning: string | null;
  inDatabase: boolean;
}

interface TextToken {
  text: string;
  isWord: boolean;
}

type VocabDictionary = Record<string, VocabMatch>;

function segmentMandarinText(text: string): TextToken[] {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const IntlAny = Intl as any;
    if (IntlAny.Segmenter) {
      const segmenter = new IntlAny.Segmenter('zh-CN', { granularity: 'word' });
      const result: TextToken[] = [];
      for (const item of segmenter.segment(text)) {
        result.push({
          text: item.segment,
          isWord: Boolean(item.isWordLike),
        });
      }
      return result;
    }
  } catch {
    // Fallback jika browser tidak mendukung Intl.Segmenter
  }

  return Array.from(text).map((ch) => ({
    text: ch,
    isWord: /[\u4e00-\u9fa5]/.test(ch),
  }));
}

export default function ReadPage() {
  const [readings, setReadings] = useState([] as ReadingMaterial[]);
  const [vocabDict, setVocabDict] = useState({} as VocabDictionary);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [activeStory, setActiveStory] = useState(null as ReadingMaterial | null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showInlinePinyin, setShowInlinePinyin] = useState(false);
  const [loading, setLoading] = useState(true);

  const [inspectedWord, setInspectedWord] = useState(null as InspectedWord | null);
  const [addingWord, setAddingWord] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    async function loadContent() {
      setLoading(true);
      const [{ data: readData }, { data: vocabData }] = await Promise.all([
        supabase
          .from('reading_materials')
          .select('*')
          .order('hsk_level', { ascending: true }),
        supabase.from('vocabularies').select('id, hanzi, pinyin, meaning_id'),
      ]);

      const list: ReadingMaterial[] = readData || [];
      setReadings(list);

      const dict: VocabDictionary = {};
      (vocabData || []).forEach((v: VocabMatch) => {
        dict[v.hanzi] = v;
      });
      setVocabDict(dict);

      const firstInLevel =
        list.find((r) => r.hsk_level === selectedLevel) || list[0] || null;
      setActiveStory(firstInLevel);
      setLoading(false);
    }

    loadContent();
  }, [selectedLevel]);

  const segmentedTokens = useMemo(() => {
    if (!activeStory) return [];
    return segmentMandarinText(activeStory.content_hanzi);
  }, [activeStory]);

  const handleTapWord = (word: string) => {
    speakMandarin(word, 0.85);
    const match = vocabDict[word];
    setAddedSuccess(false);
    setInspectedWord({
      hanzi: word,
      pinyinText: match?.pinyin || pinyin(word),
      meaning: match?.meaning_id || null,
      inDatabase: Boolean(match),
    });
  };

  const handleSaveNewWord = async () => {
    if (!inspectedWord || addingWord) return;
    setAddingWord(true);

    const { data, error } = await supabase
      .from('vocabularies')
      .insert({
        hsk_level: activeStory?.hsk_level || 1,
        hanzi: inspectedWord.hanzi,
        pinyin: inspectedWord.pinyinText,
        meaning_id: inspectedWord.meaning || '(Kosakata dari bacaan)',
        part_of_speech: 'bacaan',
      })
      .select('id, hanzi, pinyin, meaning_id')
      .single();

    if (!error && data) {
      const savedItem = data as VocabMatch;
      setVocabDict((prev) => ({
        ...prev,
        [savedItem.hanzi]: savedItem,
      }));
      setInspectedWord((prev) =>
        prev ? { ...prev, inDatabase: true } : null
      );
      setAddedSuccess(true);
    }
    setAddingWord(false);
  };

  const storiesInLevel = readings.filter((r) => r.hsk_level === selectedLevel);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Graded Reading</h1>
        <p className="text-xs text-slate-500">
          Ketuk kata Hanzi mana pun untuk dengar suara &amp; cek Pinyin
        </p>
      </header>

      {/* Filter Level HSK */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[1, 2, 3, 4, 5, 6].map((lvl) => (
          <button
            key={lvl}
            onClick={() => {
              setSelectedLevel(lvl);
              setInspectedWord(null);
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedLevel === lvl
                ? 'bg-red-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            HSK {lvl}
          </button>
        ))}
      </div>

      {/* Pilihan Judul Cerita jika lebih dari 1 */}
      {storiesInLevel.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {storiesInLevel.map((story) => (
            <button
              key={story.id}
              onClick={() => {
                setActiveStory(story);
                setInspectedWord(null);
              }}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs ${
                activeStory?.id === story.id
                  ? 'border-red-500 bg-red-50 font-bold text-red-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {story.title_hanzi} ({story.title_id})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Memuat bacaan...</p>
      ) : !activeStory ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm text-slate-500">
            Belum ada cerita untuk HSK {selectedLevel}.
          </p>
        </div>
      ) : (
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          {/* Judul & Kontrol Audio */}
          <div className="border-b border-slate-100 pb-4">
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-600">
              HSK {activeStory.hsk_level}
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {activeStory.title_hanzi}
            </h2>
            {activeStory.title_pinyin && (
              <p className="text-xs font-medium text-red-600">{activeStory.title_pinyin}</p>
            )}
            <p className="text-sm text-slate-500">{activeStory.title_id}</p>

            {/* Tombol Audio & Bantuan Baca */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => speakMandarin(activeStory.content_hanzi, 0.85)}
                className="flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white active:scale-95"
              >
                <Volume2 className="h-3.5 w-3.5" /> Dengarkan Semua
              </button>
              <button
                onClick={() => speakMandarin(activeStory.content_hanzi, 0.55)}
                className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 active:scale-95"
              >
                <Snail className="h-3.5 w-3.5" /> Lambat
              </button>
              <button
                onClick={() => setShowInlinePinyin(!showInlinePinyin)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  showInlinePinyin
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Pinyin: {showInlinePinyin ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Isi Cerita Interaktif */}
          <div className="leading-loose">
            <div className="flex flex-wrap items-end gap-y-2 text-xl text-slate-900">
              {segmentedTokens.map((token, idx) => {
                if (!token.isWord) {
                  return (
                    <span key={idx} className="mr-1 text-slate-500">
                      {token.text}
                    </span>
                  );
                }

                const isSelected = inspectedWord?.hanzi === token.text;
                return (
                  <button
                    key={idx}
                    onClick={() => handleTapWord(token.text)}
                    className={`mx-0.5 flex flex-col items-center rounded-lg px-1 py-0.5 transition-colors ${
                      isSelected
                        ? 'bg-red-100 text-red-700'
                        : 'hover:bg-slate-100 active:bg-red-50'
                    }`}
                  >
                    {showInlinePinyin && (
                      <span className="text-[10px] font-medium leading-none text-red-600">
                        {pinyin(token.text)}
                      </span>
                    )}
                    <span className="font-medium">{token.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Terjemahan Indonesia */}
          {activeStory.content_translation_id && (
            <div className="border-t border-slate-100 pt-3">
              <button
                onClick={() => setShowTranslation(!showTranslation)}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                {showTranslation ? (
                  <>
                    <EyeOff className="h-4 w-4" /> Sembunyikan Terjemahan
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" /> Lihat Terjemahan Indonesia
                  </>
                )}
              </button>
              {showTranslation && (
                <p className="mt-2 rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                  {activeStory.content_translation_id}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Kartu Kamus Mini saat Kata Diketuk */}
      {inspectedWord && (
        <div className="fixed bottom-20 left-0 right-0 z-40 mx-auto max-w-md px-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-xl">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold">{inspectedWord.hanzi}</span>
                <span className="text-sm font-semibold text-rose-400">
                  {inspectedWord.pinyinText}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                {inspectedWord.meaning || 'Belum ada arti di kamus pribadi'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => speakMandarin(inspectedWord.hanzi, 0.8)}
                className="rounded-full bg-white/10 p-2.5 text-white active:scale-95"
              >
                <Volume2 className="h-4 w-4" />
              </button>

              {!inspectedWord.inDatabase ? (
                <button
                  disabled={addingWord}
                  onClick={handleSaveNewWord}
                  className="flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" /> Simpan
                </button>
              ) : (
                <span className="flex items-center gap-1 rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                  <Check className="h-3.5 w-3.5" /> {addedSuccess ? 'Tersimpan' : 'Di Kamus'}
                </span>
              )}

              <button
                onClick={() => setInspectedWord(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}