import { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'primary' | 'compact';
}

export function PWAInstallButton({ variant = 'toolbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#323232] to-[#4A4A4A] hover:brightness-110 rounded-xl shadow-[0_8px_20px_rgba(50,50,50,0.14)] transition-all whitespace-nowrap'
      : variant === 'compact'
      ? 'min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap shrink-0'
      : 'min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#265245] bg-[#E4F1EC] hover:bg-[#DCEEF4] border border-[#BDDCD0] rounded-xl transition-colors whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          {isInstallable
            ? 'ติดตั้งแอปทันที'
            : variant === 'compact'
            ? 'ติดตั้งแอป'
            : 'ติดตั้งเป็นแอปมือถือ'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2F2F2F]/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl border border-[#EFE6E4] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile bottom-sheet grab handle */}
            <div className="sm:hidden pt-3 pb-1">
              <div className="w-10 h-1.5 bg-[#E6D8D6] rounded-full mx-auto" />
            </div>

            <div className="px-6 pt-5 pb-4 bg-gradient-to-r from-[#DCEEF4] via-[#FFFFFF] to-[#F9E3E3] border-b border-[#EFE6E4] flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icon.svg"
                  alt="ไอคอนแอป เที่ยวตามฟีล"
                  className="w-12 h-12 rounded-2xl shadow-xs shrink-0"
                />
                <div>
                  <h3 id="pwa-install-title" className="font-display text-base font-bold text-[#2F2F2F]">
                    ติดตั้งแอป เที่ยวตามฟีล
                  </h3>
                  <p className="text-xs text-[#5C5C5C] mt-0.5">
                    ใช้งานแบบแอปเต็มจอ (PWA) บน iOS, Android และเดสก์ท็อป
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="ปิดหน้าต่างวิธีติดตั้งแอป"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5C5C] hover:text-[#2F2F2F] hover:bg-white/80 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm text-[#5C5C5C]">
              {/* iOS Safari */}
              <div
                className={`p-4 rounded-2xl border ${
                  isIOS
                    ? 'bg-[#DCEEF4] border-[#E6D8D6]'
                    : 'bg-white border-[#EFE6E4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2F2F2F]">
                    iPhone / iPad (Safari)
                  </span>
                  {isIOS && (
                    <span className="text-[11px] font-bold text-[#323232]">
                      อุปกรณ์ของคุณ
                    </span>
                  )}
                </div>
                <ol className="mt-2.5 space-y-2 text-xs text-[#5C5C5C] leading-relaxed">
                  <li className="flex items-start gap-2">
                    <Share className="w-3.5 h-3.5 text-[#323232] shrink-0 mt-0.5" />
                    <span>
                      1. แตะปุ่ม <strong className="text-[#2F2F2F]">แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <PlusSquare className="w-3.5 h-3.5 text-[#323232] shrink-0 mt-0.5" />
                    <span>
                      2. เลื่อนลงแล้วเลือก <strong className="text-[#2F2F2F]">เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
                    </span>
                  </li>
                </ol>
              </div>

              {/* Android / Desktop Chrome */}
              <div className="p-4 rounded-2xl bg-[#F1F8F5] border border-[#BDDCD0]">
                <div className="text-xs font-bold text-[#2F2F2F]">
                  Android (Chrome) / เดสก์ท็อป (Chrome, Edge)
                </div>
                <ol className="mt-2.5 space-y-2 text-xs text-[#5C5C5C] leading-relaxed">
                  <li className="flex items-start gap-2">
                    <Download className="w-3.5 h-3.5 text-[#3B7A67] shrink-0 mt-0.5" />
                    <span>
                      1. เปิดเมนูเบราว์เซอร์ (⋮) หรือคลิกไอคอน <strong className="text-[#2F2F2F]">ติดตั้งแอป</strong> บนแถบที่อยู่เว็บ
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#3B7A67] shrink-0 mt-0.5" />
                    <span>
                      2. แตะ <strong className="text-[#2F2F2F]">ติดตั้ง (Install)</strong> เพื่อเปิดใช้งานแบบเต็มจอโดยไม่มีแถบเบราว์เซอร์
                    </span>
                  </li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#323232] to-[#C46E6E] hover:brightness-110 rounded-xl transition-all"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
