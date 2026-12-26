import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 left-4 right-4 md:right-auto z-50 inline-flex items-center gap-2 rounded-xl bg-[#323232] text-white px-4 py-2.5 text-xs font-medium shadow-lg border border-white/20"
    >
      <WifiOff className="w-4 h-4 text-[#F8DC88] shrink-0" />
      <span>โหมดออฟไลน์ — แสดงแผนและข้อมูลที่แคชไว้ในเครื่อง</span>
    </div>
  );
}
