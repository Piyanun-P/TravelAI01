import { Compass, CalendarRange, MessageSquareQuote, CheckCircle2 } from 'lucide-react';

export type AppView = 'explore' | 'planner' | 'rag' | 'approved';

interface MobileBottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  stopsCount: number;
  approvedCount: number;
  fixed?: boolean;
}

const MOBILE_TABS: {
  id: AppView;
  label: string;
  Icon: typeof Compass;
}[] = [
  { id: 'explore', label: 'สำรวจ', Icon: Compass },
  { id: 'planner', label: 'แผนทริป', Icon: CalendarRange },
  { id: 'rag', label: 'ผู้ช่วย AI', Icon: MessageSquareQuote },
  { id: 'approved', label: 'ทริปของฉัน', Icon: CheckCircle2 },
];

export function MobileBottomNav({
  activeView,
  onNavigate,
  stopsCount,
  approvedCount,
  fixed = true,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="แถบนำทางแอปมือถือ"
      className={`${
        fixed ? 'md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe' : 'shrink-0'
      } bg-[#323232] rounded-t-[26px] border-t border-white/10 shadow-[0_-8px_24px_rgba(50,50,50,0.18)]`}
    >
      <div className="grid grid-cols-4 items-center h-14 px-1.5 gap-1">
        {MOBILE_TABS.map(({ id, label, Icon }) => {
          const active = activeView === id;
          const count = id === 'planner' ? stopsCount : id === 'approved' ? approvedCount : 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all relative ${
                active
                  ? 'text-[#F8DC88] bg-white/15'
                  : 'text-[#DCEEF4]/75 hover:text-white'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.75]'}`} />
                {count > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-bold leading-4 text-center tabular-nums ${
                      active
                        ? 'bg-[#4A4A4A] text-white'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
