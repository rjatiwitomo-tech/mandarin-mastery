'use client';

import { useState, useRef, useEffect } from 'react';
import { speakMandarin } from '@/lib/speech';
import {
  Send,
  Volume2,
  Snail,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  hanzi: string;
  pinyin?: string;
  translation?: string;
  correction?: string | null;
}

const TOPICS = [
  'Obrolan Bebas',
  'Perkenalan Diri',
  'Pesan Makanan & Minuman',
  'Belanja & Harga',
  'Perjalanan & Arah',
  'Pekerjaan & Bisnis',
];

export default function TutorPage() {
  const [hskLevel, setHskLevel] = useState(1);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'ai',
      hanzi: '你好！今天你想聊什么？',
      pinyin: 'Nǐ hǎo! Jīntiān nǐ xiǎng liáo shénme?',
      translation: 'Halo! Hari ini kamu ingin mengobrol tentang apa?',
      correction: null,
    },
  ] as ChatMessage[]);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      hanzi: trimmed,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          hskLevel,
          topic,
          history: updatedMessages.map((m) => ({
            role: m.role,
            text: m.hanzi,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-err`,
            role: 'ai',
            hanzi: '抱歉，出错了。',
            pinyin: 'Bàoqiàn, chūcuò le.',
            translation: data.error || 'Gagal mendapatkan balasan AI.',
          },
        ]);
      } else {
        const aiMsg: ChatMessage = {
          id: `${Date.now()}-ai`,
          role: 'ai',
          hanzi: data.reply_hanzi || '',
          pinyin: data.reply_pinyin || '',
          translation: data.reply_id || '',
          correction: data.correction || null,
        };
        setMessages((prev) => [...prev, aiMsg]);
        if (aiMsg.hanzi) {
          speakMandarin(aiMsg.hanzi, 0.85);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-net`,
          role: 'ai',
          hanzi: '网络错误',
          pinyin: 'Wǎngluò cuòwù',
          translation: 'Koneksi terputus. Coba kirim ulang.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] flex-col justify-between space-y-3">
      {/* Header */}
      <div className="space-y-2.5 border-b border-slate-200 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full bg-white p-1.5 text-slate-600 shadow-xs"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-900">
                AI Tutor Mandarin <Sparkles className="h-4 w-4 text-red-600" />
              </h1>
              <p className="text-[11px] text-slate-500">
                Ketik Mandarin (atau Indonesia) untuk berlatih &amp; koreksi grammar
              </p>
            </div>
          </div>

          <select
            value={hskLevel}
            onChange={(e) => setHskLevel(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-600"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
              <option key={lvl} value={lvl}>
                HSK {lvl}
              </option>
            ))}
          </select>
        </div>

        {/* Pilihan Topik */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                topic === t
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Area Chat */}
      <div className="flex-1 space-y-3 overflow-y-auto py-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[88%] rounded-2xl p-3.5 shadow-xs ${
                msg.role === 'user'
                  ? 'bg-red-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-900'
              }`}
            >
              <p className="text-base font-bold leading-relaxed">{msg.hanzi}</p>

              {msg.pinyin && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {msg.pinyin}
                </p>
              )}

              {msg.translation && (
                <p className="mt-1 text-xs text-slate-600">{msg.translation}</p>
              )}

              {msg.role === 'ai' && (
                <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2">
                  <button
                    onClick={() => speakMandarin(msg.hanzi, 0.85)}
                    className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                  >
                    <Volume2 className="h-3 w-3" /> Dengarkan
                  </button>
                  <button
                    onClick={() => speakMandarin(msg.hanzi, 0.55)}
                    className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                  >
                    <Snail className="h-3 w-3" /> Lambat
                  </button>
                </div>
              )}
            </div>

            {/* Kotak Koreksi Grammar jika ada */}
            {msg.correction && (
              <div className="mt-1.5 max-w-[88%] rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="flex items-center gap-1 font-bold text-amber-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Koreksi &amp; Saran Guru:
                </p>
                <p className="mt-1 leading-relaxed">{msg.correction}</p>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="inline-block rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
            Guru sedang mengetik...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Pesan */}
      <div className="flex items-center gap-2 pt-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Tulis pesan Mandarin / Indonesia..."
          className="flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-red-500"
        />
        <button
          disabled={loading || !input.trim()}
          onClick={handleSend}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white shadow-sm disabled:opacity-50 active:scale-95"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}