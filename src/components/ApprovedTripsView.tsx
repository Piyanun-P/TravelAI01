import { CheckCircle2, Download, Printer, Trash2, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  formatBahtFromSatang,
  type ApprovedTripRecord,
} from '../types/travel';

interface ApprovedTripsViewProps {
  approvedTrips: ApprovedTripRecord[];
  onDeleteApprovedTrip: (approvalId: string) => void;
  onGoToPlanner: () => void;
  compact?: boolean;
}

export function ApprovedTripsView({
  approvedTrips,
  onDeleteApprovedTrip,
  onGoToPlanner,
  compact = false,
}: ApprovedTripsViewProps) {
  const handleExportTripJson = (trip: ApprovedTripRecord) => {
    const blob = new Blob([JSON.stringify(trip, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trip.approvalId.toLowerCase()}-v${trip.versionNo}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={compact ? 'space-y-5' : 'space-y-8 max-w-5xl mx-auto'}>
      <section
        className={`glass-surface rounded-3xl overflow-hidden bg-gradient-to-r from-[#E4F1EC] via-[#F1F8F5] to-[#DBEAFE] border-[#BDDCD0] flex justify-between gap-4 ${
          compact ? 'p-4 flex-col items-start' : 'p-5 sm:p-6 lg:p-8 flex-col sm:flex-row sm:items-end'
        }`}
      >
        <div>
          <div className="text-xs text-[#2F6655] font-semibold">
            ทริปที่บันทึกไว้
          </div>
          <h1 className={`mt-1 font-display font-bold tracking-tight text-[#2F2F2F] ${compact ? 'text-lg' : 'text-xl sm:text-2xl lg:text-3xl'}`}>
            ทริปของฉัน
          </h1>
          {!compact && (
            <p className="mt-1.5 text-sm text-[#5C5C5C] leading-relaxed max-w-xl">
              รวมแผนการเดินทางที่คุณบันทึกไว้ เปิดดู พิมพ์ หรือส่งออกเก็บไว้ได้ทุกเวลา
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onGoToPlanner}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#323232] to-[#C46E6E] hover:brightness-110 rounded-xl shadow-[0_6px_18px_rgba(50,50,50,0.14)] transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>กลับไปจัดแผนเพิ่มเติม</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {approvedTrips.length === 0 ? (
        <section className="glass-surface rounded-3xl p-10 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E4F1EC] text-[#2F6655] border border-[#BDDCD0] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#2F2F2F]">
            ยังไม่มีทริปที่บันทึกไว้
          </h2>
          <p className="text-sm text-[#5C5C5C] max-w-md mx-auto leading-relaxed">
            จัดสถานที่และงบในหน้าแผนทริป แล้วกดปุ่มบันทึกทริป การ์ดสรุปสวยๆ จะมาอยู่ที่นี่ทันที
          </p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="btn-pop min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2F2F2F] rounded-full shadow-sm"
          >
            <span>ไปหน้าแผนทริป</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          {approvedTrips.map((trip) => (
            <article
              key={trip.approvalId}
              className="glass-surface rounded-3xl overflow-hidden"
            >
              {/* Cute Tropical Boarding-Pass Strip */}
              <div className="px-5 py-2.5 bg-gradient-to-r from-[#323232] to-[#323232] text-white flex items-center justify-between text-[11px] font-bold tracking-wide">
                <span>✈️ BOARDING PASS · VibeTrip · เที่ยวตามฟีล</span>
                <span className="px-2 py-0.5 rounded-full bg-[#F8DC88] text-[#4A3F20] font-mono">
                  {trip.approvalId}
                </span>
              </div>

              {/* Summary Top Header — Sunny Tropical Accent */}
              <div
                className={`bg-gradient-to-r from-[#DCEEF4] via-[#FDF3D1]/60 to-[#E4F1EC]/70 border-b border-[#EFE6E4] flex justify-between gap-4 ${
                  compact ? 'p-4 flex-col' : 'p-5 sm:p-6 flex-col sm:flex-row sm:items-center'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C5C5C]">
                    <span className="inline-flex items-center gap-1 text-[#2F6655] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>บันทึกแล้ว</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.days} วัน</span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.travelers} คน</span>
                  </div>
                  <h2 className={`mt-1.5 font-display font-bold text-[#2F2F2F] ${compact ? 'text-base' : 'text-xl'}`}>
                    {trip.tripTitle}
                  </h2>
                  <div className="mt-1 text-xs text-[#5C5C5C]">
                    {trip.days} วัน · ผู้เดินทาง {trip.travelers} คน · อนุมัติเมื่อ{' '}
                    {new Date(trip.approvedAt).toLocaleString('th-TH')}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#3D3D3D] bg-white hover:bg-[#DCEEF4] border border-[#E6D8D6] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>พิมพ์</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportTripJson(trip)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2F6655] bg-white hover:bg-[#E4F1EC] border border-[#BDDCD0] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteApprovedTrip(trip.approvalId)}
                    aria-label={`ลบใบสรุป ${trip.tripTitle}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#737373] hover:text-[#9E5353] hover:bg-white rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Financial & Schedule Body */}
              <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-5`}>
                {/* Key Satang Budget Figures */}
                <div className={`grid gap-4 pb-5 border-b border-[#DCEEF4] ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                  <div>
                    <div className="text-xs text-[#5C5C5C]">งบประมาณที่ตั้งไว้</div>
                    <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#2F2F2F] tabular-nums">
                      ฿{formatBahtFromSatang(trip.budgetLimitSatang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C5C5C]">ยอดรวมประมาณการ</div>
                    <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#C46E6E] tabular-nums">
                      ฿{formatBahtFromSatang(trip.totalCostSatang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C5C5C]">งบประมาณคงเหลือ</div>
                    <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#3B7A67] tabular-nums">
                      +฿{formatBahtFromSatang(trip.remainingSatang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C5C5C]">เฉลี่ยต่อผู้เดินทาง</div>
                    <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#323232] tabular-nums">
                      ฿{formatBahtFromSatang(trip.perPersonAvgSatang)}
                    </div>
                  </div>
                </div>

                {/* Daily Schedule */}
                <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                  {trip.dayPlans
                    .filter((d) => d.places.length > 0)
                    .map((dayPlan) => (
                      <div
                        key={dayPlan.day}
                        className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#EFE6E4] space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-[#2F2F2F]">
                          <span>วันที่ {dayPlan.day}</span>
                          {dayPlan.totalDriveMin > 0 && (
                            <span className="font-mono font-normal text-[#737373]">
                              ขับรถรวม ~{dayPlan.totalDriveMin} นาที
                            </span>
                          )}
                        </div>
                        <ol className="space-y-2 text-xs text-[#5C5C5C]">
                          {dayPlan.places.map((p, idx) => (
                            <li key={p.id} className="flex items-baseline justify-between gap-2">
                              <span>
                                {idx + 1}. <strong className="text-[#2F2F2F]">{p.nameTh}</strong> ({p.province})
                              </span>
                              <span className="font-mono text-[#737373] shrink-0">
                                {p.openingHoursText.split(' ')[0]}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                </div>

                {/* Line Items Table */}
                <div className="overflow-x-auto border border-[#EFE6E4] rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF6F5] border-b border-[#EFE6E4] text-[#5C5C5C]">
                        <th className="py-2.5 px-4">รายการประมาณการ</th>
                        <th className="py-2.5 px-4">แหล่งที่มา / หมายเหตุ</th>
                        <th className="py-2.5 px-4 text-right w-32">ยอดรวม (บาท)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCEEF4] bg-white">
                      {trip.lineItems.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 px-4 font-medium text-[#2F2F2F]">{item.label}</td>
                          <td className="py-2.5 px-4 text-[#5C5C5C]">{item.sourceNote}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-[#C46E6E] tabular-nums">
                            ฿{formatBahtFromSatang(item.lineTotalSatang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mandatory Disclaimer */}
                <div className="p-3.5 rounded-2xl bg-[#DCEEF4] border border-[#E6D8D6] text-xs text-[#3D3D3D] leading-relaxed">
                  {trip.disclaimer}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
