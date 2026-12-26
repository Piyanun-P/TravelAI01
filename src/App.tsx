import { useEffect, useState } from 'react';
import { ExploreSection } from './components/ExploreSection';
import { PlannerWorkspace } from './components/PlannerWorkspace';
import { RagAssistantView } from './components/RagAssistantView';
import { ApprovedTripsView } from './components/ApprovedTripsView';
import { MobileBottomNav, type AppView } from './components/MobileBottomNav';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { VERIFIED_PLACES } from './data/thailandCatalog';
import type { TripPreset } from './data/vibeMeta';
import type {
  ApprovedTripRecord,
  CustomExpense,
  DayStop,
  PlanEvaluation,
} from './types/travel';

const APPROVED_STORAGE_KEY = 'tiewtamfeel_approved_trips_v2';

const INITIAL_STOPS: DayStop[] = [
  { day: 1, placeId: 'cnx-maekampong' },
  { day: 2, placeId: 'cnx-baankangwat' },
];

const INITIAL_CUSTOM_EXPENSES: CustomExpense[] = [
  {
    id: 'exp-hotel-1',
    label: 'ที่พักเชียงใหม่ (1 คืน)',
    costSatang: 240000,
    basis: 'PER_GROUP',
  },
  {
    id: 'exp-car-1',
    label: 'เช่ารถ & น้ำมัน (2 วัน)',
    costSatang: 180000,
    basis: 'PER_GROUP',
  },
];

const NAV_LINKS: { id: AppView; label: string }[] = [
  { id: 'explore', label: 'สำรวจ' },
  { id: 'planner', label: 'แผนทริป' },
  { id: 'rag', label: 'ผู้ช่วย AI' },
  { id: 'approved', label: 'ทริปของฉัน' },
];

const VIEW_TITLES: Record<AppView, string> = {
  explore: 'สำรวจ',
  planner: 'แผนทริป',
  rag: 'ผู้ช่วย AI',
  approved: 'ทริปของฉัน',
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('explore');
  const [pendingRagPrompt, setPendingRagPrompt] = useState<{
    id: number;
    question: string;
    province?: string;
  } | null>(null);

  // Trip Draft State
  const [tripTitle, setTripTitle] = useState('เชียงใหม่สโลว์ไลฟ์ 2 วัน 1 คืน');
  const [days, setDays] = useState<number>(2);
  const [travelers, setTravelers] = useState<number>(2);
  const [budgetLimitBaht, setBudgetLimitBaht] = useState<number>(7500);
  const [stops, setStops] = useState<DayStop[]>(INITIAL_STOPS);
  const [customExpenses, setCustomExpenses] = useState<CustomExpense[]>(INITIAL_CUSTOM_EXPENSES);

  // Silent internal versioning (kept out of consumer-facing copy)
  const [versionNo, setVersionNo] = useState<number>(1);
  const [workflowStatus, setWorkflowStatus] = useState<'DRAFT' | 'BUDGET_OK' | 'APPROVED'>('DRAFT');
  const [evaluation, setEvaluation] = useState<PlanEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [guardFeedback, setGuardFeedback] = useState<{
    type: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const [approvedTrips, setApprovedTrips] = useState<ApprovedTripRecord[]>(() => {
    try {
      const saved = localStorage.getItem(APPROVED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(APPROVED_STORAGE_KEY, JSON.stringify(approvedTrips));
    } catch {
      // Ignore storage errors
    }
  }, [approvedTrips]);

  // Live server-side plan & route evaluation
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsEvaluating(true);
      try {
        const res = await fetch('/api/trips/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            days,
            travelers,
            budgetLimitSatang: Math.round(budgetLimitBaht * 100),
            stops,
            customExpenses,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data: PlanEvaluation = await res.json();
          setEvaluation(data);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          // Keep previous evaluation on transient error
        }
      } finally {
        setIsEvaluating(false);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [days, travelers, budgetLimitBaht, stops, customExpenses]);

  const markPlanEdited = (message?: string) => {
    setVersionNo((v) => v + 1);
    setWorkflowStatus('DRAFT');
    if (message) {
      setGuardFeedback({ type: 'info', message });
    } else {
      setGuardFeedback(null);
    }
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAiAboutPlace = (question: string, province?: string) => {
    setPendingRagPrompt({ id: Date.now(), question, province });
    handleNavigate('rag');
  };

  // Smart add: group same-province places together automatically instead of causing conflicts on Day 1
  const handleAddPlaceToDay = (placeId: string, preferredDay: number) => {
    const placeMap = new Map(VERIFIED_PLACES.map((p) => [p.id, p]));
    const targetPlace = placeMap.get(placeId);
    if (!targetPlace) return;

    if (stops.some((s) => s.placeId === placeId)) {
      setGuardFeedback({
        type: 'info',
        message: `"${targetPlace.nameTh}" อยู่ในแผนแล้ว`,
      });
      return;
    }

    let chosenDay = Math.max(1, Math.min(14, preferredDay));

    // Check if preferred day has a different province
    const stopsOnPreferred = stops.filter((s) => s.day === chosenDay);
    const preferredProvinces = new Set(
      stopsOnPreferred.map((s) => placeMap.get(s.placeId)?.province).filter(Boolean)
    );

    if (preferredProvinces.size > 0 && !preferredProvinces.has(targetPlace.province)) {
      // Find an existing day with the same province (with < 3 stops)
      let matchedDay: number | null = null;
      for (let d = 1; d <= Math.max(days, 14); d++) {
        const dayStops = stops.filter((s) => s.day === d);
        if (dayStops.length === 0) {
          matchedDay = d;
          break;
        }
        const dayProvs = new Set(
          dayStops.map((s) => placeMap.get(s.placeId)?.province).filter(Boolean)
        );
        if (dayProvs.size === 1 && dayProvs.has(targetPlace.province) && dayStops.length < 3) {
          matchedDay = d;
          break;
        }
      }
      if (matchedDay !== null) {
        chosenDay = Math.min(14, matchedDay);
      }
    }

    if (chosenDay > days) {
      setDays(chosenDay);
    }
    setStops((prev) => [...prev, { day: chosenDay, placeId }]);
    markPlanEdited(`เพิ่ม "${targetPlace.nameTh}" ลงวันที่ ${chosenDay} ให้แล้ว`);
  };

  const handleAutoOrganizeByProvince = () => {
    const placeMap = new Map(VERIFIED_PLACES.map((p) => [p.id, p]));
    const uniquePlaceIds = Array.from(new Set(stops.map((s) => s.placeId)));
    const byProvince = new Map<string, string[]>();

    for (const pid of uniquePlaceIds) {
      const place = placeMap.get(pid);
      const prov = place?.province || 'อื่นๆ';
      const list = byProvince.get(prov) || [];
      list.push(pid);
      byProvince.set(prov, list);
    }

    const nextStops: DayStop[] = [];
    let currentDay = 1;
    for (const [, placeIds] of byProvince) {
      for (let i = 0; i < placeIds.length; i += 2) {
        const chunk = placeIds.slice(i, i + 2);
        for (const pid of chunk) {
          nextStops.push({ day: Math.min(14, currentDay), placeId: pid });
        }
        currentDay += 1;
      }
    }

    const requiredDays = Math.max(1, Math.min(14, currentDay - 1));
    setDays(requiredDays);
    setStops(nextStops);
    markPlanEdited(`จัดแยกสถานที่ตามจังหวัดให้เป็น ${requiredDays} วันเรียบร้อยแล้ว ✨`);
  };

  const handleRemoveStop = (day: number, placeId: string) => {
    setStops((prev) => prev.filter((s) => !(s.day === day && s.placeId === placeId)));
    markPlanEdited();
  };

  const handleMoveStopDay = (fromDay: number, toDay: number, placeId: string) => {
    if (fromDay === toDay) return;
    const safeToDay = Math.max(1, Math.min(14, toDay));
    if (safeToDay > days) {
      setDays(safeToDay);
    }
    setStops((prev) => {
      const filtered = prev.filter((s) => !(s.day === fromDay && s.placeId === placeId));
      if (filtered.some((s) => s.day === safeToDay && s.placeId === placeId)) {
        return filtered;
      }
      return [...filtered, { day: safeToDay, placeId }];
    });
    markPlanEdited();
  };

  const handleDaysChange = (nextDays: number) => {
    const safeDays = Math.max(1, Math.min(14, nextDays));
    setDays(safeDays);
    setStops((prev) => prev.map((s) => (s.day > safeDays ? { ...s, day: safeDays } : s)));
    markPlanEdited();
  };

  const handleTravelersChange = (nextTravelers: number) => {
    setTravelers(nextTravelers);
    markPlanEdited();
  };

  const handleBudgetLimitChange = (nextBaht: number) => {
    setBudgetLimitBaht(nextBaht);
    markPlanEdited();
  };

  const handleAddCustomExpense = (exp: Omit<CustomExpense, 'id'>) => {
    setCustomExpenses((prev) => [...prev, { ...exp, id: `exp-${Date.now()}` }]);
    markPlanEdited();
  };

  const handleRemoveCustomExpense = (id: string) => {
    setCustomExpenses((prev) => prev.filter((e) => e.id !== id));
    markPlanEdited();
  };

  const handleApplyPreset = (preset: TripPreset) => {
    setTripTitle(preset.title);
    setDays(preset.days);
    setTravelers(preset.travelers);
    setBudgetLimitBaht(preset.budgetLimitBaht);
    setStops(preset.stops.map((s) => ({ ...s })));
    setCustomExpenses(
      preset.customExpenses.map((e, idx) => ({
        ...e,
        id: `exp-${preset.id}-${Date.now()}-${idx}`,
      }))
    );
    markPlanEdited(`โหลดทริป "${preset.title}" ให้เรียบร้อยแล้ว`);
  };

  // Single seamless 1-click Save flow (validates route + budget + saves behind the scenes)
  const handleSaveTrip = async () => {
    if (stops.length === 0) {
      setGuardFeedback({ type: 'error', message: 'เพิ่มสถานที่อย่างน้อย 1 แห่งก่อนบันทึกทริปนะ' });
      return;
    }

    const payload = {
      days,
      travelers,
      budgetLimitSatang: Math.round(budgetLimitBaht * 100),
      stops,
      customExpenses,
    };

    try {
      const budgetRes = await fetch('/api/budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const budgetData = await budgetRes.json();
      if (!budgetRes.ok) {
        setGuardFeedback({
          type: 'error',
          message: budgetData.error || 'ยังบันทึกไม่ได้ กรุณาปรับเส้นทางหรืองบประมาณอีกนิด',
        });
        return;
      }

      const approveRes = await fetch('/api/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          tripTitle,
          versionNo,
          snapshotHash: budgetData.snapshotHash,
          disclaimerAccepted: true,
        }),
      });
      const approveData = await approveRes.json();
      if (!approveRes.ok) {
        setGuardFeedback({
          type: 'error',
          message: approveData.error || 'ไม่สามารถบันทึกทริปได้ในขณะนี้',
        });
        return;
      }

      const savedRecord: ApprovedTripRecord = {
        ...approveData,
        days,
        travelers,
      };
      setEvaluation(budgetData);
      setApprovedTrips((prev) => [savedRecord, ...prev]);
      setWorkflowStatus('APPROVED');
      setGuardFeedback({
        type: 'success',
        message: `บันทึกทริป "${savedRecord.tripTitle}" เรียบร้อยแล้ว! ดูได้ที่หน้าทริปของฉัน`,
      });
    } catch {
      setGuardFeedback({
        type: 'error',
        message: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ชั่วคราว กรุณาลองอีกครั้ง',
      });
    }
  };

  const handleDeleteApprovedTrip = (approvalId: string) => {
    setApprovedTrips((prev) => prev.filter((t) => t.approvalId !== approvalId));
  };

  return (
    <div className="min-h-screen text-[#2F2F2F] flex flex-col relative overflow-x-clip">
      {/* Soft Editorial Pastel Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 w-80 h-80 rounded-full bg-[#F3C6C6]/28 blur-3xl animate-float-slow -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -right-28 w-80 h-80 rounded-full bg-[#CBE5EE]/36 blur-3xl animate-float-slow-delay -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#F8DC88]/22 blur-3xl animate-float-slow -z-10"
      />

      {/* Clean Curved White Masthead Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EFE6E4] rounded-b-[28px] shadow-[0_8px_28px_rgba(50,50,50,0.05)]">
        {/* Mobile Bar */}
        <div className="md:hidden px-4 h-12 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNavigate('explore')}
            className="inline-flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#2F2F2F] whitespace-nowrap shrink-0"
          >
            <img src="/icon.svg" alt="" className="w-6 h-6 rounded-lg shadow-2xs" />
            <span>VibeTrip</span>
          </button>

          <span className="px-2.5 py-0.5 rounded-full bg-[#F9E3E3] text-[11px] font-semibold text-[#2F2F2F] truncate">
            {VIEW_TITLES[activeView]}
          </span>

          <PWAInstallButton variant="compact" />
        </div>

        {/* Desktop Bar */}
        <div className="hidden md:flex max-w-[1200px] mx-auto px-6 lg:px-8 h-16 items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('explore')}
            className="group inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#2F2F2F] whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt=""
              className="w-8 h-8 rounded-xl shadow-xs ring-1 ring-[#F0CECE] transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105"
            />
            <span className="flex items-baseline gap-1.5">
              <span>VibeTrip</span>
              <span className="text-xs font-medium text-[#737373]">เที่ยวตามฟีล</span>
            </span>
          </button>

          <nav className="flex items-center gap-1.5" aria-label="เมนูหลัก">
            {NAV_LINKS.map((link) => {
              const active = activeView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavigate(link.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-full transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#F3C6C6] text-[#2F2F2F] font-semibold'
                      : 'text-[#5C5C5C] hover:bg-[#FAF6F5] hover:text-[#2F2F2F]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="toolbar" />
            <button
              type="button"
              onClick={() => handleNavigate('planner')}
              className="btn-pop inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2F2F2F] hover:bg-[#444444] rounded-full shadow-xs whitespace-nowrap shrink-0"
            >
              <span>แผนทริป</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#F8DC88] text-[#2F2F2F] text-[10px] font-bold leading-[18px] text-center tabular-nums">
                {stops.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-9 pb-24 md:pb-12">
        {activeView === 'explore' && (
          <ExploreSection
            days={days}
            onDaysChange={handleDaysChange}
            stops={stops}
            onAddPlaceToDay={handleAddPlaceToDay}
            onGoToPlanner={() => handleNavigate('planner')}
            onAskAiAboutPlace={handleAskAiAboutPlace}
          />
        )}

        {activeView === 'planner' && (
          <PlannerWorkspace
            tripTitle={tripTitle}
            onTripTitleChange={(t) => {
              setTripTitle(t);
              if (workflowStatus === 'APPROVED') {
                markPlanEdited();
              }
            }}
            days={days}
            onDaysChange={handleDaysChange}
            travelers={travelers}
            onTravelersChange={handleTravelersChange}
            budgetLimitBaht={budgetLimitBaht}
            onBudgetLimitChange={handleBudgetLimitChange}
            stops={stops}
            onRemoveStop={handleRemoveStop}
            onMoveStopDay={handleMoveStopDay}
            onAutoOrganizeByProvince={handleAutoOrganizeByProvince}
            customExpenses={customExpenses}
            onAddCustomExpense={handleAddCustomExpense}
            onRemoveCustomExpense={handleRemoveCustomExpense}
            onApplyPreset={handleApplyPreset}
            workflowStatus={workflowStatus}
            evaluation={evaluation}
            isEvaluating={isEvaluating}
            guardFeedback={guardFeedback}
            onSaveTrip={handleSaveTrip}
            onGoToExplore={() => handleNavigate('explore')}
            onGoToApproved={() => handleNavigate('approved')}
          />
        )}

        {activeView === 'rag' && <RagAssistantView initialPrompt={pendingRagPrompt} />}

        {activeView === 'approved' && (
          <ApprovedTripsView
            approvedTrips={approvedTrips}
            onDeleteApprovedTrip={handleDeleteApprovedTrip}
            onGoToPlanner={() => handleNavigate('planner')}
          />
        )}
      </main>

      {/* Clean Minimal Consumer Footer */}
      <footer className="bg-[#2F2F2F] text-[#EAE4E2] rounded-t-[32px] mt-8 md:mt-14 pb-20 md:pb-0">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="font-medium text-white/90">
            VibeTrip · เที่ยวตามฟีล — วางแผนเที่ยวไทยง่ายๆ ตามบรรยากาศที่ชอบ
          </div>
          <div className="text-white/60">
            ราคาและเวลาเปิด-ปิดเป็นค่าประมาณการ โปรดตรวจสอบอีกครั้งก่อนเดินทาง
          </div>
        </div>
      </footer>

      <MobileBottomNav
        activeView={activeView}
        onNavigate={handleNavigate}
        stopsCount={stops.length}
        approvedCount={approvedTrips.length}
        fixed={true}
      />

      <OfflineIndicator />
    </div>
  );
}
