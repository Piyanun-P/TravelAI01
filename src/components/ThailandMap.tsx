import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { VerifiedPlace } from '../data/thailandCatalog';
import { VIBE_EMOJI } from '../data/vibeMeta';
import { formatWholeBahtFromSatang, type DayPlanEvaluation } from '../types/travel';

interface ThailandMapProps {
  mode: 'explore' | 'route';
  places?: VerifiedPlace[];
  dayPlans?: DayPlanEvaluation[];
  selectedDay?: number | 'all';
  heightClass?: string;
  onAddPlaceToDay?: (placeId: string, day: number) => void;
}

const THAILAND_CENTER: [number, number] = [13.75, 100.5];

export function ThailandMap({
  mode,
  places = [],
  dayPlans = [],
  selectedDay = 'all',
  heightClass = 'h-[360px]',
  onAddPlaceToDay,
}: ThailandMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onAddRef = useRef(onAddPlaceToDay);
  onAddRef.current = onAddPlaceToDay;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: THAILAND_CENTER,
      zoom: 6,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render pins and route polylines whenever inputs change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: [number, number][] = [];

    if (mode === 'explore') {
      for (const place of places) {
        const emoji = VIBE_EMOJI[place.vibeTags[0]] || '📍';
        const icon = L.divIcon({
          className: 'ttf-map-pin',
          html: `<div class="ttf-pin-bubble" title="${place.nameTh}">${emoji}</div>`,
          iconSize: [38, 38],
          iconAnchor: [19, 19],
          popupAnchor: [0, -18],
        });

        const popupNode = document.createElement('div');
        popupNode.innerHTML = `
          <div style="font-family: 'IBM Plex Sans Thai', sans-serif;">
            <div style="position:relative;height:110px;background:#DCEEF4;overflow:hidden;">
              <img src="${place.imageUrl}" alt="${place.nameTh}" style="width:100%;height:100%;object-fit:cover;" />
              <span style="position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:999px;background:rgba(14,116,144,0.9);color:#F8DC88;font-size:11px;font-weight:700;font-family:'JetBrains Mono',monospace;">
                ฿${formatWholeBahtFromSatang(place.estCostSatang)}
              </span>
            </div>
            <div style="padding:10px 12px;">
              <div style="font-size:11px;font-weight:700;color:#323232;">${emoji} ${place.province}</div>
              <div style="margin-top:2px;font-size:13px;font-weight:700;color:#2F2F2F;line-height:1.3;">${place.nameTh}</div>
              <div style="margin-top:4px;font-size:11px;color:#737373;">${place.openingHoursText}</div>
              ${
                onAddRef.current
                  ? `<button type="button" data-add-place="${place.id}" style="margin-top:8px;width:100%;padding:7px 10px;border:none;border-radius:10px;background:linear-gradient(90deg,#323232,#4A4A4A);color:#fff;font-size:12px;font-weight:700;cursor:pointer;">+ เพิ่มลงวันที่ 1</button>`
                  : ''
              }
            </div>
          </div>
        `;

        const addBtn = popupNode.querySelector<HTMLButtonElement>('[data-add-place]');
        if (addBtn) {
          addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            onAddRef.current?.(place.id, 1);
            map.closePopup();
          });
        }

        L.marker([place.lat, place.lng], { icon }).bindPopup(popupNode).addTo(group);
        bounds.push([place.lat, place.lng]);
      }
    } else {
      const targetPlans =
        selectedDay === 'all'
          ? dayPlans.filter((d) => d.places.length > 0)
          : dayPlans.filter((d) => d.day === selectedDay && d.places.length > 0);

      for (const dp of targetPlans) {
        const coords: [number, number][] = dp.places.map((p) => [p.lat, p.lng]);

        if (coords.length >= 2) {
          for (let i = 1; i < dp.places.length; i++) {
            const prev = dp.places[i - 1];
            const curr = dp.places[i];
            const isCrossProvince = prev.province !== curr.province;
            L.polyline(
              [
                [prev.lat, prev.lng],
                [curr.lat, curr.lng],
              ],
              {
                color: isCrossProvince ? '#C84B55' : '#323232',
                weight: isCrossProvince ? 4 : 4,
                opacity: 0.9,
                dashArray: isCrossProvince ? '8 8' : undefined,
              }
            ).addTo(group);
          }
        }

        dp.places.forEach((place, idx) => {
          const emoji = VIBE_EMOJI[place.vibeTags[0]] || '📍';
          const pinClass = !dp.feasible ? 'ttf-pin-bubble ttf-pin-danger' : 'ttf-pin-bubble ttf-pin-coral';
          const icon = L.divIcon({
            className: 'ttf-map-pin',
            html: `<div class="${pinClass}" style="position:relative;">${emoji}<span class="ttf-pin-order">${dp.day}.${idx + 1}</span></div>`,
            iconSize: [38, 38],
            iconAnchor: [19, 19],
            popupAnchor: [0, -18],
          });

          L.marker([place.lat, place.lng], { icon })
            .bindPopup(
              `<div style="padding:10px 12px;font-family:'IBM Plex Sans Thai',sans-serif;">
                <div style="font-size:11px;font-weight:700;color:#C46E6E;">วันที่ ${dp.day} · จุดที่ ${idx + 1}</div>
                <div style="margin-top:2px;font-size:13px;font-weight:700;color:#2F2F2F;">${place.nameTh}</div>
                <div style="margin-top:2px;font-size:11px;color:#5C5C5C;">${place.province} · ฿${formatWholeBahtFromSatang(place.estCostSatang)}</div>
              </div>`
            )
            .addTo(group);
          bounds.push([place.lat, place.lng]);
        });
      }
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 11, { animate: true });
    } else if (bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 12, animate: true });
    } else {
      map.setView(THAILAND_CENTER, 6);
    }

    map.invalidateSize();
  }, [mode, places, dayPlans, selectedDay]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#E6D8D6] shadow-sm bg-[#DCEEF4]">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
}
