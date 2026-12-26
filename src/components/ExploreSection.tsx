import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Camera,
  Upload,
  Plus,
  Check,
  MapPin,
  Clock,
  ArrowRight,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Image as ImageIcon,
  MessageSquareQuote,
} from 'lucide-react';
import {
  HERO_IMAGE_URL,
  PROVINCES,
  VIBE_TAGS,
  VERIFIED_PLACES,
  type VerifiedPlace,
} from '../data/thailandCatalog';
import {
  formatWholeBahtFromSatang,
  type DayStop,
  type VisionAnalysisResult,
} from '../types/travel';
import { VIBE_EMOJI } from '../data/vibeMeta';
import { ThailandMap } from './ThailandMap';

interface ExploreSectionProps {
  days: number;
  onDaysChange: (days: number) => void;
  stops: DayStop[];
  onAddPlaceToDay: (placeId: string, day: number) => void;
  onGoToPlanner: () => void;
  onAskAiAboutPlace: (question: string, province?: string) => void;
  compact?: boolean;
}

interface SearchPlaceResult extends VerifiedPlace {
  matchedTags?: string[];
  matchScore?: number;
}

const SAMPLE_MOOD_PHOTOS = [
  {
    label: 'คาเฟ่ป่าเขา',
    province: 'เชียงใหม่',
    url: '/src/assets/images/dest_chiangmai_cafe_1798263550086.jpg',
  },
  {
    label: 'ทะเลมรกต',
    province: 'กระบี่',
    url: '/src/assets/images/dest_krabi_lagoon_1798263550266.jpg',
  },
  {
    label: 'เมืองเก่าชิค',
    province: 'ภูเก็ต',
    url: '/src/assets/images/dest_phuket_oldtown_1798263552960.jpg',
  },
];

async function compressImageToJpegPayload(
  source: File | Blob
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(source);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 768;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('ไม่สามารถเตรียมภาพสำหรับส่งวิเคราะห์ได้'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
        URL.revokeObjectURL(objectUrl);
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ไฟล์ภาพนี้ไม่สามารถอ่านได้ กรุณาลองเลือกไฟล์ JPEG, PNG หรือ WebP'));
    };
    img.src = objectUrl;
  });
}

export function ExploreSection({
  days,
  onDaysChange,
  stops,
  onAddPlaceToDay,
  onGoToPlanner,
  onAskAiAboutPlace,
  compact = false,
}: ExploreSectionProps) {
  const [selectedProvince, setSelectedProvince] = useState<string>('ทุกจังหวัด');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [places, setPlaces] = useState<SearchPlaceResult[]>(VERIFIED_PLACES);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedDayMap, setSelectedDayMap] = useState<Record<string, number>>({});
  const [surpriseMessage, setSurpriseMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'map'>('cards');

  // Hero-Centered Gemini Vision Photo Search State (PDPA opt-in: default unchecked)
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(
    null
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [visionLoading, setVisionLoading] = useState<boolean>(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<VisionAnalysisResult | null>(null);
  const [editableVisionTags, setEditableVisionTags] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);
  const visionResultRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch('/api/places/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            province: selectedProvince,
            tags: selectedTags,
            query: searchQuery,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setPlaces(data.places || []);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          // Keep current results if offline
        }
      } finally {
        setIsSearching(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedProvince, selectedTags, searchQuery]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleEditableVisionTag = (tag: string) => {
    setEditableVisionTags((prev) => {
      const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag];
      setSelectedTags(next);
      return next;
    });
  };

  const runVisionAnalysis = async (payload: { base64: string; mimeType: string }) => {
    if (!consentAccepted) {
      setVisionError('กรุณาติ๊กยืนยันความยินยอม Zero-Retention PDPA ด้านล่างก่อนเริ่มวิเคราะห์ภาพ');
      return;
    }

    setVisionLoading(true);
    setVisionError(null);
    try {
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentAccepted: true,
          imageBase64: payload.base64,
          mimeType: payload.mimeType,
        }),
      });
      const rawBody = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        setVisionError(
          (typeof data.error === 'string' && data.error) ||
            `บริการวิเคราะห์ภาพตอบกลับสถานะ ${res.status} กรุณาลองใหม่อีกครั้ง`
        );
        return;
      }

      const typedResult = data as unknown as VisionAnalysisResult;
      setVisionResult(typedResult);
      setEditableVisionTags(typedResult.suggestedTags || []);

      // Immediately sync catalog below using suggested tags across all Thailand (avoids empty 0-result state)
      setSelectedProvince('ทุกจังหวัด');
      setSelectedTags(typedResult.suggestedTags || []);
      setSearchQuery('');

      setTimeout(() => {
        visionResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    } catch (err) {
      setVisionError(
        err instanceof Error
          ? `ไม่สามารถเชื่อมต่อบริการ Gemini Vision ได้ (${err.message})`
          : 'ไม่สามารถเชื่อมต่อบริการ Gemini Vision ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setVisionLoading(false);
    }
  };

  const processSelectedFile = async (file: File) => {
    setVisionError(null);
    setVisionResult(null);

    if (!file.type.startsWith('image/')) {
      setVisionError('กรุณาเลือกไฟล์รูปภาพเท่านั้น (รองรับ JPEG, PNG, WebP หรือภาพจากกล้องมือถือ)');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setVisionError('ขนาดไฟล์ภาพใหญ่เกิน 20 MB กรุณาเลือกภาพที่เล็กลง');
      return;
    }

    try {
      const compressed = await compressImageToJpegPayload(file);
      setPreviewUrl(compressed.dataUrl);
      const nextPayload = { base64: compressed.base64, mimeType: compressed.mimeType };
      setImagePayload(nextPayload);
      if (consentAccepted) {
        await runVisionAnalysis(nextPayload);
      }
    } catch (err) {
      setVisionError(
        err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ภาพได้ กรุณาลองภาพอื่น'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleSamplePhotoClick = async (sampleUrl: string) => {
    setVisionError(null);
    setVisionResult(null);
    setVisionLoading(true);
    try {
      const response = await fetch(sampleUrl);
      const blob = await response.blob();
      const compressed = await compressImageToJpegPayload(blob);
      setPreviewUrl(compressed.dataUrl);
      const nextPayload = { base64: compressed.base64, mimeType: compressed.mimeType };
      setImagePayload(nextPayload);
      if (consentAccepted) {
        await runVisionAnalysis(nextPayload);
      } else {
        setVisionLoading(false);
        setVisionError('โหลดภาพตัวอย่างแล้ว กรุณาติ๊กยืนยันความยินยอม PDPA ด้านล่างก่อนกดวิเคราะห์ภาพ');
      }
    } catch {
      setVisionLoading(false);
      setVisionError('ไม่สามารถโหลดภาพตัวอย่างได้ กรุณาอัปโหลดภาพจากเครื่องของคุณ');
    }
  };

  const clearFilters = () => {
    setSelectedProvince('ทุกจังหวัด');
    setSelectedTags([]);
    setSearchQuery('');
    setSurpriseMessage(null);
  };

  const handleSurpriseVibe = () => {
    const candidates = VIBE_TAGS.filter((t) => !(selectedTags.length === 1 && selectedTags[0] === t));
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || VIBE_TAGS[0];
    setSelectedProvince('ทุกจังหวัด');
    setSearchQuery('');
    setSelectedTags([pick]);
    setSurpriseMessage(`${VIBE_EMOJI[pick] || '✨'} ฟีลสุ่มวันนี้: "${pick}"`);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getAddedDays = (placeId: string) =>
    stops.filter((s) => s.placeId === placeId).map((s) => s.day);

  const getRegionAccentClass = (region: VerifiedPlace['region']) => {
    if (region === 'ภาคเหนือ') return 'text-[#3B7A67]';
    if (region === 'ภาคใต้') return 'text-[#2563EB]';
    return 'text-[#C46E6E]';
  };

  return (
    <div className={compact ? 'space-y-6' : 'space-y-10 md:space-y-12'}>
      {/* HERO SPOTLIGHT: Pastel Editorial Asymmetric Curved Bento (Blush Pink + Powder Sky) */}
      <section
        aria-label="ค้นหาที่เที่ยวไทยจากภาพถ่ายด้วย Gemini Vision"
        className={`grid items-stretch gap-5 ${
          compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12 lg:gap-6'
        }`}
      >
        {/* Left Blush Pink Editorial Story Card with Arched Photo Window */}
        <div
          className={`${
            compact ? 'p-5' : 'lg:col-span-6 p-6 sm:p-8'
          } editorial-card-blush rounded-[36px] flex flex-col justify-between gap-5 overflow-hidden`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[11px] font-semibold text-[#2F2F2F] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#C46E6E]" />
                <span>ค้นหาที่เที่ยวจากภาพ</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FDF3D1] border border-[#F3E0A4] text-[11px] font-semibold text-[#4A3F20]">
                ✨ เที่ยวไทย
              </span>
            </div>

            <h1
              className={`font-display font-bold text-[#2F2F2F] leading-[1.18] tracking-tight ${
                compact ? 'text-2xl' : 'text-2xl sm:text-3xl lg:text-[34px]'
              }`}
            >
              โยนภาพฟีลที่ชอบ แล้วหาที่เที่ยวไทยที่ใช่ให้ทันที
            </h1>

            <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed">
              ไม่ต้องนึกคำค้นหาเอง อัปโหลดภาพวิว คาเฟ่ หรือทะเลที่ชอบ
              เราช่วยจับคู่สถานที่ในไทยที่บรรยากาศคล้ายกันพร้อมงบประมาณให้เลย
            </p>
          </div>

          <div className="relative rounded-t-[120px] rounded-b-[28px] overflow-hidden border-4 border-white shadow-[0_14px_30px_rgba(50,50,50,0.12)] aspect-[16/10] bg-white">
            <img
              src={HERO_IMAGE_URL}
              alt="ทะเลหมอกยามเช้าเหนือขุนเขาภาคเหนือ ประเทศไทย"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
            />
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#323232]/88 text-[#FDF3D1] text-[11px] font-bold whitespace-nowrap shadow-sm">
              🌫️ ดอยอินทนนท์ · เชียงใหม่
            </div>
          </div>
        </div>

        {/* Right Powder Sky Blue Plush Photo Search Dropzone */}
        <div
          className={`${
            compact ? 'p-4' : 'lg:col-span-6 p-6 sm:p-8'
          } editorial-card-sky rounded-[36px] flex flex-col justify-between gap-4`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#323232]">
                <Camera className="w-4 h-4 text-[#4A4A4A]" />
                <span>ค้นหาด้วยรูปภาพ</span>
              </div>
              <span className="text-[11px] font-medium text-[#3B7A67]">ไม่บันทึกภาพของคุณ</span>
            </div>

            <h2
              className={`mt-1.5 font-display font-bold text-[#2F2F2F] ${
                compact ? 'text-base' : 'text-lg sm:text-xl'
              }`}
            >
              อัปโหลดภาพบรรยากาศ หรือแตะภาพตัวอย่างเพื่อค้นหาทันที
            </h2>

            {/* Interactive Vivid Violet-Berry-Mint Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              className={`mt-3.5 relative rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center ${
                compact ? 'min-h-[168px] p-4' : 'min-h-[200px] sm:min-h-[220px] p-5'
              } ${
                isDragging
                  ? 'border-[#4A4A4A] bg-[#F9E3E3] scale-[1.01]'
                  : 'border-[#CBE5EE] bg-gradient-to-br from-[#F5FAFC] via-[#FFFFFF] to-[#F9E3E3] hover:border-[#323232] hover:from-[#DCEEF4] hover:to-[#DCEEF4]/55'
              }`}
            >
              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="ภาพอ้างอิงบรรยากาศที่อัปโหลด"
                    className="w-full h-44 sm:h-48 object-cover rounded-xl shadow-xs"
                  />
                  <div className="mt-2.5 text-xs font-semibold text-[#323232]">
                    แตะเพื่อเปลี่ยนภาพอื่น หรือลากภาพใหม่มาวางที่นี่
                  </div>
                </>
              ) : (
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#323232] to-[#4A4A4A] text-white flex items-center justify-center mx-auto shadow-[0_8px_20px_rgba(50,50,50,0.16)]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-bold text-[#2F2F2F]">
                    แตะเพื่อเลือกรูปจากเครื่อง / ถ่ายรูป หรือลากวางที่นี่
                  </div>
                  <div className="text-xs text-[#5C5C5C]">
                    รองรับรูปทุกขนาด (ย่ออัตโนมัติก่อนวิเคราะห์ ตอบไวใน ~2 วิ ด้วยโมเดลฟรี)
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* 1-Tap Sample Mood Photos to Try Live Vision Immediately */}
            <div className="mt-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C5C5C] mb-2">
                <ImageIcon className="w-3.5 h-3.5 text-[#323232]" />
                <span>หรือลองแตะภาพตัวอย่างเพื่อทดสอบค้นหาจริงทันที:</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SAMPLE_MOOD_PHOTOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={visionLoading}
                    onClick={() => void handleSamplePhotoClick(sample.url)}
                    className="group relative rounded-xl overflow-hidden border border-[#EFE6E4] shadow-2xs text-left focus:outline-none focus:ring-2 focus:ring-[#323232] disabled:opacity-60"
                  >
                    <div className="aspect-[16/10] bg-[#DCEEF4] overflow-hidden">
                      <img
                        src={sample.url}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div className="px-2 py-1.5 bg-white text-[11px] font-semibold text-[#2F2F2F] truncate group-hover:text-[#323232]">
                      {sample.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-2.5 text-[11px] text-[#5C5C5C] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#E6D8D6] accent-[#323232]"
              />
              <span>
                ยินยอมส่งภาพนี้ให้ Gemini Vision วิเคราะห์ฟีลชั่วคราวโดยไม่บันทึกภาพลงเซิร์ฟเวอร์ (PDPA)
              </span>
            </label>

            <button
              type="button"
              onClick={() => {
                if (imagePayload) {
                  void runVisionAnalysis(imagePayload);
                } else {
                  fileInputRef.current?.click();
                }
              }}
              disabled={visionLoading}
              className="btn-pop w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#323232] to-[#4A4A4A] disabled:opacity-65 rounded-2xl shadow-[0_10px_24px_rgba(50,50,50,0.16)]"
            >
              {visionLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gemini Flash Lite กำลังวิเคราะห์ภาพและจับคู่ที่เที่ยวไทย...</span>
                </>
              ) : imagePayload ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>วิเคราะห์ภาพนี้อีกครั้งด้วย Gemini Vision</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>เลือกรูปภาพแล้วค้นหาที่เที่ยวทันที</span>
                </>
              )}
            </button>

            {visionError && (
              <div className="p-3 rounded-xl border border-[#EDB8BD] bg-[#FCEBEC] text-xs text-[#A43942] leading-relaxed">
                {visionError}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* LIVE GEMINI VISION PHOTO SEARCH RESULTS PANEL */}
      {visionResult && (
        <section
          ref={visionResultRef}
          aria-label="ผลลัพธ์การค้นหาจากภาพถ่าย"
          className="glass-surface rounded-3xl overflow-hidden scroll-mt-24"
        >
          <div className="p-5 sm:p-6 bg-gradient-to-r from-[#DCEEF4] via-[#FFFFFF] to-[#F9E3E3] border-b border-[#EFE6E4]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#323232]">
                <ShieldCheck className="w-4 h-4 text-[#3B7A67]" />
                <span>ผลการค้นหาจากรูปภาพ (Gemini Flash Lite Vision)</span>
              </div>
              <span className="text-xs font-bold text-[#9E5353]">
                จังหวัดในไทยที่เข้าฟีลที่สุด: {visionResult.suggestedProvince}
              </span>
            </div>

            <h2 className={`mt-2 font-display font-bold text-[#2F2F2F] ${compact ? 'text-base' : 'text-xl'}`}>
              {visionResult.detectedScene}
            </h2>
            <p className="mt-1.5 text-sm text-[#5C5C5C] leading-relaxed">
              {visionResult.moodSummary}
            </p>

            {/* Editable AI Vibe Tags */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#5C5C5C] mb-2">
                แท็กฟีลที่ AI สกัดได้ (แตะเพิ่ม/เอาออกเพื่อปรับผลลัพธ์ด้านล่างได้ทันที):
              </div>
              <div className="flex flex-wrap gap-2">
                {VIBE_TAGS.map((tag) => {
                  const active = editableVisionTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleEditableVisionTag(tag)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-r from-[#323232] to-[#4A4A4A] text-white border-transparent shadow-xs'
                          : 'bg-white text-[#5C5C5C] border-[#EFE6E4] hover:bg-[#DCEEF4] hover:border-[#CBE5EE] hover:text-[#3D3D3D]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-6`}>
            {/* 1. Gemini AI Real-World Thailand Recommendations (Any Province in Thailand!) */}
            {visionResult.aiRecommendedPlaces.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-[#323232]">
                  สถานที่จริงทั่วไทยที่ Gemini AI แนะนำว่าตรงกับภาพนี้ (กดดูข้อมูลจริง + งบได้ทันที)
                </div>
                <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
                  {visionResult.aiRecommendedPlaces.map((rec, idx) => (
                    <div
                      key={`${rec.nameTh}-${idx}`}
                      className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#EFE6E4] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#C46E6E]">{rec.province}</div>
                        <div className="mt-0.5 text-sm font-bold text-[#2F2F2F]">{rec.nameTh}</div>
                        <p className="mt-1 text-xs text-[#5C5C5C] leading-relaxed">{rec.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAskAiAboutPlace(
                            `ขอข้อมูลจริงสำหรับไปเที่ยว ${rec.nameTh} จังหวัด${rec.province} ทั้งเวลาเปิด-ปิด วิธีเดินทาง และงบประมาณโดยประมาณ`,
                            rec.province
                          )
                        }
                        className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#3D3D3D] bg-[#DCEEF4] hover:bg-[#EFE6E4] border border-[#E6D8D6] rounded-xl transition-colors whitespace-nowrap"
                      >
                        <MessageSquareQuote className="w-3.5 h-3.5 shrink-0" />
                        <span>หาข้อมูลจริง + งบด้วย AI</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Top Matched Verified Places Ready to Add Straight to Trip */}
            {visionResult.matchedPlaces.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#EFE6E4]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#3B7A67]">
                    สถานที่ในแคตตาล็อกที่ตรงฟีลมากที่สุด (เพิ่มลงแผนและคำนวณงบสตางค์ได้ทันที)
                  </div>
                  <button
                    type="button"
                    onClick={onGoToPlanner}
                    className="text-xs font-bold text-[#323232] hover:underline inline-flex items-center gap-1"
                  >
                    <span>ไปหน้าวางแผน ({stops.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                  {visionResult.matchedPlaces.map((place) => {
                    const added = getAddedDays(place.id).includes(1);
                    return (
                      <div
                        key={place.id}
                        className="p-3 rounded-2xl bg-white border border-[#EFE6E4] flex items-center gap-3.5"
                      >
                        <img
                          src={place.imageUrl}
                          alt={place.nameTh}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#DCEEF4]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 text-[11px] text-[#737373]">
                            <span className={`font-semibold ${getRegionAccentClass(place.region)}`}>
                              {place.province}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-bold text-[#3B7A67] tabular-nums">
                              ตรงฟีล {place.matchScore}%
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[#2F2F2F] truncate">
                            {place.nameTh}
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#C46E6E] tabular-nums">
                              ฿{formatWholeBahtFromSatang(place.estCostSatang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddPlaceToDay(place.id, 1)}
                              className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                                added
                                  ? 'bg-[#E4F1EC] text-[#265245] border border-[#BDDCD0]'
                                  : 'bg-gradient-to-r from-[#323232] to-[#4A4A4A] text-white hover:brightness-110'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>เพิ่มแล้ว</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>ลงวันที่ 1</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Secondary Catalog Browse + Keyword/Province/Days Filter */}
      <section ref={catalogRef} className="space-y-5 scroll-mt-24">
        <div
          className={`flex justify-between gap-3 border-b border-[#EFE6E4] pb-4 ${
            compact ? 'flex-col items-start' : 'flex-col md:flex-row md:items-end'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5C5C]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#323232]" />
              <span>เลือกชมหรือกรองสถานที่เพิ่มเติม</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#C46E6E] font-bold">
                พบ {places.length} สถานที่
              </span>
            </div>
            <h2
              className={`mt-1.5 font-display font-bold text-[#2F2F2F] ${
                compact ? 'text-lg' : 'text-xl sm:text-2xl'
              }`}
            >
              สถานที่ท่องเที่ยวไทยคัดสรรตามบรรยากาศ
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex items-center gap-1 p-1 bg-white/90 rounded-xl border border-[#E6D8D6] shadow-2xs"
              role="group"
              aria-label="สลับมุมมองการ์ดและแผนที่"
            >
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                  viewMode === 'cards'
                    ? 'bg-[#323232] text-white shadow-2xs'
                    : 'text-[#5C5C5C] hover:text-[#2F2F2F]'
                }`}
              >
                🃏 การ์ด
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-[#323232] text-white shadow-2xs'
                    : 'text-[#5C5C5C] hover:text-[#2F2F2F]'
                }`}
              >
                🗺️ แผนที่
              </button>
            </div>

            <button
              type="button"
              onClick={handleSurpriseVibe}
              className="btn-pop min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#323232] to-[#4A4A4A] rounded-xl shadow-[0_6px_16px_rgba(50,50,50,0.14)] whitespace-nowrap"
            >
              <span aria-hidden="true">🎲</span>
              <span>สุ่มฟีลวันนี้</span>
            </button>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C5C5C] bg-white/90 border border-[#E6D8D6] rounded-xl px-3 py-1.5">
              <span>ทริป:</span>
              <select
                aria-label="กำหนดจำนวนวันทริป (1-14 วัน)"
                value={days}
                onChange={(e) => onDaysChange(Number(e.target.value))}
                className="font-mono font-bold text-[#3D3D3D] bg-transparent focus:outline-none"
              >
                {Array.from({ length: 14 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} วัน
                  </option>
                ))}
              </select>
            </label>

            {(selectedProvince !== 'ทุกจังหวัด' || selectedTags.length > 0 || searchQuery) && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[36px] text-xs font-semibold text-[#C84B55] hover:text-[#7D2830] whitespace-nowrap"
              >
                ล้างตัวกรอง
              </button>
            )}
            {stops.length > 0 && (
              <button
                type="button"
                onClick={onGoToPlanner}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#265245] bg-[#E4F1EC] hover:bg-[#DCEEF4] border border-[#BDDCD0] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>ไปจัดแผน ({stops.length} จุด)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Quiet Compact Text & Province Filter Bar */}
        <div
          className={`glass-surface rounded-2xl p-3 grid gap-2.5 items-center ${
            compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
          }`}
        >
          <div className={`${compact ? '' : 'md:col-span-8'} relative`}>
            <Search className="w-4 h-4 text-[#323232] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาเสริมด้วยคำหรือชื่อสถานที่ เช่น แม่กำปอง, เกาะห้อง, คาเฟ่..."
              aria-label="ค้นหาสถานที่เพิ่มเติม"
              className="w-full min-h-[44px] pl-10 pr-3 py-2 text-sm text-[#2F2F2F] placeholder:text-[#737373] bg-[#FAF6F5] border border-[#EFE6E4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#323232] focus:bg-white transition-colors"
            />
          </div>
          <div className={compact ? '' : 'md:col-span-4'}>
            <label
              htmlFor={compact ? 'catalog-province-mobile' : 'catalog-province'}
              className="sr-only"
            >
              เลือกจังหวัด
            </label>
            <select
              id={compact ? 'catalog-province-mobile' : 'catalog-province'}
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#323232]"
            >
              {PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Fun Surprise Vibe Banner */}
        {surpriseMessage && (
          <div className="animate-pop-in flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#DCEEF4] via-[#FDF3D1] to-[#DCEEF4] border border-[#E6D8D6] text-xs sm:text-sm font-bold text-[#2F2F2F]">
            <span>{surpriseMessage} — เลือกสถานที่ที่ถูกใจด้านล่างได้เลย!</span>
            <button
              type="button"
              onClick={() => setSurpriseMessage(null)}
              className="text-xs font-semibold text-[#323232] hover:text-[#2F2F2F] whitespace-nowrap"
            >
              ซ่อน
            </button>
          </div>
        )}

        {/* Interactive Vibe Tag Controls — Playful Emoji Pill Chips */}
        <div
          className={
            compact
              ? 'flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1'
              : 'flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible'
          }
          role="group"
          aria-label="เลือกแท็กฟีลท่องเที่ยว"
        >
          {VIBE_TAGS.map((tag, idx) => {
            const active = selectedTags.includes(tag);
            const softChip = [
              'bg-[#E4F1EC] text-[#265245] border-[#BDDCD0] hover:bg-[#DCEEF4]',
              'bg-[#DCEEF4] text-[#3D3D3D] border-[#E6D8D6] hover:bg-[#EFE6E4]',
              'bg-[#F9E3E3] text-[#6E3A3A] border-[#F0CECE] hover:bg-[#F8DC88]',
              'bg-[#DBEAFE] text-[#3D3D3D] border-[#93C5FD] hover:bg-[#BFDBFE]',
            ][idx % 4];
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`btn-pop min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-[#323232] to-[#4A4A4A] text-white border-transparent shadow-[0_6px_16px_rgba(50,50,50,0.14)]'
                    : softChip
                }`}
              >
                <span aria-hidden="true">{VIBE_EMOJI[tag] || '✨'}</span>
                <span>{tag}</span>
              </button>
            );
          })}
        </div>

        {/* Destination Cards Grid OR Live Interactive Thailand Map */}
        {viewMode === 'map' ? (
          <div className="animate-pop-in space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FDF3D1] border border-[#F3E0A4] text-xs font-semibold text-[#4A3F20]">
              <span>🗺️ แตะที่หมุดอิโมจิบนแผนที่ประเทศไทย เพื่อดูรูป ราคา และกด “เพิ่มลงวันที่ 1” ได้ทันที</span>
              <span className="font-mono">{places.length} หมุด</span>
            </div>
            <ThailandMap
              mode="explore"
              places={places}
              heightClass={compact ? 'h-[360px]' : 'h-[480px]'}
              onAddPlaceToDay={onAddPlaceToDay}
            />
          </div>
        ) : isSearching ? (
          <div
            className={`grid gap-5 ${
              compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 lg:gap-6'
            }`}
          >
            {Array.from({ length: compact ? 3 : 6 }).map((_, idx) => (
              <div key={idx} className="glass-surface rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#DCEEF4]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#DCEEF4] rounded" />
                  <div className="h-5 w-3/4 bg-[#DCEEF4] rounded" />
                  <div className="h-12 w-full bg-[#FAF6F5] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="glass-surface rounded-2xl p-8 sm:p-12 text-center space-y-3">
            <div className="text-base font-bold text-[#2F2F2F]">
              ไม่พบสถานที่ในแคตตาล็อกที่ตรงเงื่อนไขทั้งหมด
            </div>
            <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
              คุณสามารถกดถาม Gemini AI เพื่อค้นหาสถานที่จริงทั่วไทย หรือกดล้างตัวกรองเพื่อดูสถานที่ทั้งหมดได้
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    onAskAiAboutPlace(
                      `แนะนำที่เที่ยวไทยและงบประมาณสำหรับ "${searchQuery.trim()}"`,
                      selectedProvince
                    )
                  }
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#323232] to-[#4A4A4A] rounded-xl shadow-xs transition-all"
                >
                  ให้ Gemini AI ค้นหา "{searchQuery.trim()}" ทันที
                </button>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#3D3D3D] bg-[#DCEEF4] hover:bg-[#EFE6E4] rounded-xl transition-colors"
              >
                แสดงสถานที่ทั้งหมด
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 lg:gap-6'
            }`}
          >
            {places.map((place, idx) => {
              const addedDays = getAddedDays(place.id);
              const chosenDay = Math.min(14, selectedDayMap[place.id] || 1);
              const cardTheme = [
                'glass-surface',
                'editorial-card-blush',
                'editorial-card-sky',
                'editorial-card-butter',
              ][idx % 4];

              return (
                <article
                  key={place.id}
                  className={`${cardTheme} rounded-[32px] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:rotate-[0.4deg]`}
                >
                  <div className="p-3.5 pb-0">
                    <div className="relative aspect-[4/3] rounded-[24px] bg-white overflow-hidden shadow-xs">
                      <img
                        src={place.imageUrl}
                        alt={place.nameTh}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.07]"
                      />
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[11px] font-bold text-[#2F2F2F] shadow-xs flex items-center gap-1">
                        <span aria-hidden="true">{VIBE_EMOJI[place.vibeTags[0]] || '📍'}</span>
                        <span>{place.province}</span>
                      </div>
                      <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#323232]/88 backdrop-blur-xs text-[11px] font-mono font-bold text-[#F8DC88] shadow-xs tabular-nums">
                        ฿{formatWholeBahtFromSatang(place.estCostSatang)}
                      </div>
                    </div>

                    <div className="p-2.5 pt-4">
                      <div className="flex items-center gap-2 text-xs text-[#737373]">
                        <span className={`font-bold ${getRegionAccentClass(place.region)}`}>
                          {place.province}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{place.region}</span>
                        <span aria-hidden="true">·</span>
                        <span>{place.bestSeason}</span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold text-[#2F2F2F] leading-snug">
                        {place.nameTh}
                      </h3>

                      <p className="mt-2 text-sm text-[#5C5C5C] leading-relaxed">
                        {place.moodSummary}
                      </p>

                      <div className="mt-3 text-xs text-[#737373] leading-relaxed">
                        {place.vibeTags.join(' · ')}
                      </div>

                      <div className="mt-4 pt-4 border-t border-[#DCEEF4] space-y-1.5 text-xs text-[#5C5C5C]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[#5C5C5C]">
                            <Clock className="w-3.5 h-3.5 text-[#323232] shrink-0" />
                            <span>{place.openingHoursText}</span>
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 pt-1">
                          <span className="text-[#5C5C5C]">
                            ประมาณการ ({place.costBasis === 'PER_PERSON' ? 'ต่อคน' : 'เหมาจ่ายกลุ่ม'})
                          </span>
                          <span className="font-mono font-bold text-sm text-[#C46E6E] tabular-nums">
                            ฿{formatWholeBahtFromSatang(place.estCostSatang)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-[#737373]">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            ที่มา: {place.sourceName} ({place.verifiedAt})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Add to Day Action Footer (Consistent 1-14 Days across Explore & Planner!) */}
                  <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                    <label
                      htmlFor={`day-select-${compact ? 'm-' : ''}${place.id}`}
                      className="sr-only"
                    >
                      เลือกวันที่ต้องการเพิ่ม {place.nameTh}
                    </label>
                    <select
                      id={`day-select-${compact ? 'm-' : ''}${place.id}`}
                      value={chosenDay}
                      onChange={(e) =>
                        setSelectedDayMap((prev) => ({
                          ...prev,
                          [place.id]: Number(e.target.value),
                        }))
                      }
                      className="min-h-[44px] px-2.5 py-2 text-xs font-semibold text-[#2F2F2F] bg-[#FAF6F5] border border-[#E6D8D6] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#323232]"
                    >
                      {Array.from({ length: 14 }, (_, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          วันที่ {idx + 1}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onAddPlaceToDay(place.id, chosenDay)}
                      className={`btn-pop flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-full whitespace-nowrap ${
                        addedDays.includes(chosenDay)
                          ? 'bg-[#E4F1EC] text-[#265245] border border-[#BDDCD0]'
                          : 'bg-[#323232] text-white hover:bg-[#4A4A4A] shadow-xs'
                      }`}
                    >
                      {addedDays.includes(chosenDay) ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>อยู่ในวันที่ {chosenDay} แล้ว</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>เพิ่มลงวันที่ {chosenDay}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Cute Charcoal Editorial "more places..." Thumbnail Strip (from magazine layout) */}
      <section className="rounded-[32px] bg-[#323232] text-white p-5 sm:p-6 shadow-[0_14px_34px_rgba(50,50,50,0.16)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-display font-bold tracking-wide text-[#F3C6C6]">
              more vibes...
            </span>
            <span className="text-xs text-white/75">แตะรูปเพื่อเพิ่มลงแผนวันที่ 1 ได้ทันที</span>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className="btn-pop px-3.5 py-1.5 rounded-full bg-[#F8DC88] text-[#2F2F2F] text-xs font-bold"
          >
            🗺️ เปิดดูแผนที่รวม
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {VERIFIED_PLACES.slice(0, 6).map((p, idx) => {
            const bgRing = ['bg-[#F3C6C6]', 'bg-[#CBE5EE]', 'bg-[#F8DC88]'][idx % 3];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onAddPlaceToDay(p.id, 1)}
                title={`เพิ่ม ${p.nameTh} ลงวันที่ 1`}
                className="group text-left space-y-1.5"
              >
                <div className={`p-1 rounded-2xl ${bgRing} transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-1`}>
                  <img
                    src={p.imageUrl}
                    alt={p.nameTh}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-square object-cover rounded-xl"
                  />
                </div>
                <div className="text-[11px] font-semibold text-white/90 truncate text-center">
                  {VIBE_EMOJI[p.vibeTags[0]] || '📍'} {p.province}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
