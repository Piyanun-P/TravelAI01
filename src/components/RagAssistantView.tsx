import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Loader2,
  ExternalLink,
  BookOpen,
  AlertCircle,
  Sparkles,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { PROVINCES } from '../data/thailandCatalog';
import type { RagTurn } from '../types/travel';

const SAMPLE_QUESTIONS = [
  'กิ่วแม่ปาน ดอยอินทนนท์ เปิดช่วงเดือนไหน และค่าเข้าเท่าไร?',
  'เหมาเรือหางยาวไปเกาะห้อง กระบี่ งบประมาณเท่าไร และไปช่วงไหนดี?',
  'เที่ยวเขาใหญ่ 2 วัน 1 คืน แนะนำคาเฟ่กับงบประมาณหน่อย',
  'ไปเกาะล้าน พัทยา นั่งเรือจากไหน รอบกี่โมง และค่าเรือเท่าไร?',
  'จัดทริปเที่ยวหัวหินกับครอบครัว 2 วัน งบไม่เกิน 6,000 บาท',
];

interface RagAssistantViewProps {
  compact?: boolean;
  initialPrompt?: { id: number; question: string; province?: string } | null;
}

export function RagAssistantView({ compact = false, initialPrompt = null }: RagAssistantViewProps) {
  const [question, setQuestion] = useState('');
  const [province, setProvince] = useState('ทุกจังหวัด');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<RagTurn[]>([]);
  const handledPromptIdRef = useRef<number | null>(null);

  const submitQuestion = async (qText: string, overrideProvince?: string) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;

    const targetProvince =
      overrideProvince && PROVINCES.includes(overrideProvince) ? overrideProvince : province;
    if (overrideProvince && PROVINCES.includes(overrideProvince)) {
      setProvince(overrideProvince);
    }

    setLoading(true);
    setQuestion('');
    try {
      const res = await fetch('/api/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, province: targetProvince }),
      });
      const data = await res.json();

      const nextTurn: RagTurn = {
        id: `rag-${Date.now()}`,
        question: trimmed,
        answer: res.ok ? data.answer : undefined,
        error: !res.ok ? data.error || 'เกิดข้อผิดพลาดในการเรียกใช้ระบบ AI' : undefined,
        grounded: Boolean(data.grounded),
        abstained: Boolean(data.abstained),
        usedLlmFallback: Boolean(data.usedLlmFallback),
        sourceMode: data.sourceMode,
        sources: Array.isArray(data.sources) ? data.sources : [],
        createdAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setTurns((prev) => [nextTurn, ...prev]);
    } catch {
      setTurns((prev) => [
        {
          id: `rag-${Date.now()}`,
          question: trimmed,
          error: 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ /api/rag ได้ในขณะนี้',
          grounded: false,
          abstained: false,
          sources: [],
          createdAt: new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.id !== handledPromptIdRef.current) {
      handledPromptIdRef.current = initialPrompt.id;
      void submitQuestion(initialPrompt.question, initialPrompt.province);
    }
  }, [initialPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  return (
    <div className={`${compact ? 'space-y-5' : 'space-y-8 max-w-5xl mx-auto'}`}>
      {/* Header & Ask Form — Vivid Royal Violet, Berry Pink & Aqua Mint Q&A Studio */}
      <section className="glass-surface rounded-3xl overflow-hidden">
        <div
          className={`bg-gradient-to-r from-[#DCEEF4] via-[#FFFFFF] to-[#F9E3E3] border-b border-[#EFE6E4] ${
            compact ? 'p-4' : 'p-5 sm:p-6 lg:p-8'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 text-xs text-[#C46E6E] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ผู้ช่วยวางแผนเที่ยวไทย</span>
          </div>
          <h1
            className={`mt-1.5 font-display font-bold tracking-tight text-[#2F2F2F] ${
              compact ? 'text-lg' : 'text-xl sm:text-2xl lg:text-3xl'
            }`}
          >
            อยากไปไหน ถามได้ทุกเรื่องเที่ยวไทย
          </h1>
          {!compact && (
            <p className="mt-2 text-sm text-[#5C5C5C] leading-relaxed max-w-2xl">
              สอบถามเวลาเปิด-ปิด ช่วงน่าเที่ยว วิธีเดินทาง หรือขอช่วยจัดทริปตามงบได้ทันที
            </p>
          )}
        </div>

        <div className={compact ? 'p-4' : 'p-5 sm:p-6 lg:p-8'}>
          {/* Search / Ask Form — Lavender Rounded Input Bar */}
          <form
            onSubmit={handleSubmit}
            className={`flex gap-2.5 ${compact ? 'flex-col' : 'flex-col sm:flex-row sm:gap-3'}`}
          >
            <label
              htmlFor={compact ? 'rag-province-select-mobile' : 'rag-province-select'}
              className="sr-only"
            >
              กรองจังหวัด
            </label>
            <select
              id={compact ? 'rag-province-select-mobile' : 'rag-province-select'}
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className={`${
                compact ? 'w-full' : 'sm:w-40'
              } min-h-[46px] px-3.5 py-2.5 text-sm font-medium text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#323232]`}
            >
              {PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="พิมพ์คำถามเที่ยวไทย เช่น เกาะล้านไปยังไง, เที่ยวเขาใหญ่งบเท่าไร..."
              aria-label="คำถามท่องเที่ยวไทย"
              className="flex-1 min-h-[46px] px-4 py-2.5 text-sm text-[#2F2F2F] placeholder:text-[#737373] bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#323232] focus:bg-white transition-colors"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="btn-pop min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#323232] to-[#4A4A4A] disabled:opacity-50 rounded-2xl shadow-[0_8px_20px_rgba(50,50,50,0.16)] whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>ถามผู้ช่วย</span>
            </button>
          </form>

          {/* Suggested Prompts — Vivid Aqua Mint, Royal Lavender & Berry Pink Chips */}
          <div className="mt-5 pt-5 border-t border-[#DCEEF4]">
            <div className="text-xs text-[#5C5C5C] font-medium mb-2.5">
              ลองแตะคำถามยอดฮิต:
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_QUESTIONS.map((sample, idx) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => void submitQuestion(sample)}
                  disabled={loading}
                  className={`btn-pop px-3.5 py-2 text-xs font-semibold rounded-full border text-left disabled:opacity-60 ${
                    idx % 3 === 0
                      ? 'bg-[#E4F1EC] text-[#265245] border-[#BDDCD0] hover:bg-[#DCEEF4]'
                      : idx % 3 === 1
                      ? 'bg-[#DCEEF4] text-[#3D3D3D] border-[#E6D8D6] hover:bg-[#EFE6E4]'
                      : 'bg-[#F9E3E3] text-[#6E3A3A] border-[#F0CECE] hover:bg-[#F8DC88]'
                  }`}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Answer History — Vivid Violet/Berry/Mint Chat Bubbles & Clean Source Cards */}
      <section className="space-y-5">
        {loading && (
          <div className="glass-surface rounded-2xl p-5 flex items-center gap-3 text-sm font-medium text-[#3D3D3D] bg-[#FAF6F5] border-[#E6D8D6]">
            <Loader2 className="w-5 h-5 animate-spin text-[#323232] shrink-0" />
            <span>กำลังค้นคืนข้อมูลอ้างอิงและประมวลผลคำตอบด้วย Gemini Flash Lite...</span>
          </div>
        )}

        {turns.length === 0 && !loading ? (
          <div className="glass-surface rounded-3xl p-10 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#DCEEF4] to-[#F9E3E3] text-[#323232] border border-[#EFE6E4] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-[#2F2F2F]">
              เริ่มถามคำถามท่องเที่ยวไทยได้ทุกจังหวัด
            </div>
            <p className="text-xs text-[#5C5C5C] max-w-md mx-auto leading-relaxed">
              หากมีข้อมูลในฐานความรู้ยืนยัน ระบบจะอ้างอิงเอกสารตรงจุด และหากอยู่นอกฐานข้อมูล ระบบจะเรียกใช้ Gemini Flash Lite ช่วยหาคำตอบจริงให้ทันที
            </p>
          </div>
        ) : (
          turns.map((turn) => (
            <article key={turn.id} className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
              {/* User Question Bubble (Right-Aligned Vibrant Lavender) */}
              <div className="flex flex-col items-end">
                <div className="max-w-[92%] sm:max-w-[82%] px-4 py-3 rounded-2xl rounded-tr-sm bg-[#DCEEF4] border border-[#E6D8D6] text-sm font-medium text-[#2F2F2F] leading-relaxed">
                  {turn.question}
                </div>
                <span className="mt-1 text-[11px] font-mono text-[#737373]">
                  คุณ · {turn.createdAt}
                </span>
              </div>

              {/* AI Reply Bubble (Left-Aligned Soft Berry-Pink / Mint Tint — Zero Orange) */}
              <div className="space-y-4">
                {turn.error ? (
                  <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#F9E3E3] border border-[#E6B4B4] text-sm text-[#6E3A3A]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{turn.error}</span>
                  </div>
                ) : (
                  <div
                    className={`max-w-[96%] sm:max-w-[90%] p-4 sm:p-5 rounded-2xl rounded-tl-sm border space-y-2.5 ${
                      turn.sourceMode === 'verified_rag'
                        ? 'bg-[#F1F8F5] border-[#BDDCD0]'
                        : 'bg-[#FDF3D1] border-[#F0CECE]'
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        turn.sourceMode === 'verified_rag'
                          ? 'text-[#2F6655]'
                          : turn.sourceMode === 'gemini_llm_web'
                          ? 'text-[#3D3D3D]'
                          : 'text-[#9E5353]'
                      }`}
                    >
                      {turn.sourceMode === 'verified_rag' ? (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>ข้อมูลยืนยันพร้อมแหล่งอ้างอิง</span>
                        </>
                      ) : turn.sourceMode === 'gemini_llm_web' ? (
                        <>
                          <Globe className="w-4 h-4" />
                          <span>คำแนะนำจากผู้ช่วย AI</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>คำแนะนำจากผู้ช่วย AI</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm sm:text-[15px] text-[#2F2F2F] leading-relaxed whitespace-pre-line">
                      {turn.answer}
                    </p>
                  </div>
                )}

                {turn.sources.length > 0 && (
                  <div className="pt-3 border-t border-[#DCEEF4]">
                    <div className="text-xs font-semibold text-[#5C5C5C] mb-3">
                      {turn.usedLlmFallback
                        ? `แหล่งอ้างอิงเพิ่มเติม (${turn.sources.length} รายการ)`
                        : `แหล่งอ้างอิงยืนยันในฐานความรู้ (${turn.sources.length} รายการ)`}
                    </div>
                    <div
                      className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}
                    >
                      {turn.sources.map((src, idx) => (
                        <a
                          key={`${src.id}-${idx}`}
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-3.5 rounded-2xl border border-[#EFE6E4] bg-[#FFFFFF] hover:bg-[#DCEEF4] hover:border-[#323232] transition-colors block"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#3B7A67] font-bold">
                            <span className="truncate">
                              แหล่งที่ {idx + 1} · {src.province}
                            </span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </div>
                          <div className="mt-1 text-xs font-bold text-[#2F2F2F] leading-snug line-clamp-2">
                            {src.title}
                          </div>
                          <div className="mt-1.5 text-[11px] text-[#737373] truncate">
                            {src.sourceName} · {src.verifiedAt}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
