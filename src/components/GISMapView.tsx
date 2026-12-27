import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { ArrowUpLeft, Layers, MapPin, Mountain, Upload } from 'lucide-react';
import type { GisLayerItem, MineFile, OwnershipType, StageDefinition, TeamMember } from '../types/zarmine';
import { toFaDigits } from '../utils/exportUtils';
import { OwnershipBadge, StatusBadge } from './StatusBadge';

interface GISMapViewProps {
  mines: MineFile[];
  stages: StageDefinition[];
  team: TeamMember[];
  gisLayers?: GisLayerItem[];
  onSelectMine: (mineId: string) => void;
  onUploadGisFile?: (file: File, name: string, utmZone: number) => Promise<void>;
}

const TILE_LAYERS = {
  osm: {
    name: 'نقشه استاندارد',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
  },
  topo: {
    name: 'توپوگرافی و ارتفاعات',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
  },
  sat: {
    name: 'تصویر ماهواره‌ای',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri Satellite',
  },
};

function getMineMapColor(mine: MineFile): string {
  if (mine.isDelayed || mine.status === 'دارای مانع') return '#e11d48';
  if (mine.needsManagerDecision || mine.status === 'نیازمند تصمیم مدیریت') return '#d97706';
  if (mine.ownershipType === 'دارای مجوز / تحت مالکیت') return '#059669';
  if (mine.ownershipType === 'مزایده‌ای') return '#7c3aed';
  return '#0284c7';
}

export const GISMapView: React.FC<GISMapViewProps> = ({
  mines,
  stages,
  team,
  gisLayers = [],
  onSelectMine,
  onUploadGisFile,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const shapesLayerRef = useRef<L.LayerGroup | null>(null);

  const [baseLayer, setBaseLayer] = useState<'osm' | 'topo' | 'sat'>('osm');
  const [ownershipFilter, setOwnershipFilter] = useState<'همه' | OwnershipType>('همه');
  const [focusedMineId, setFocusedMineId] = useState<string | null>(mines[0]?.id || null);
  const [gisName, setGisName] = useState('');
  const [utmZone, setUtmZone] = useState(39);
  const [gisFile, setGisFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const getStage = (id: string) => stages.find((s) => s.id === id);
  const getUser = (id: string) => team.find((u) => u.id === id);

  const filteredMines = useMemo(
    () => mines.filter((m) => ownershipFilter === 'همه' || m.ownershipType === ownershipFilter),
    [mines, ownershipFilter]
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [33.2, 54.5],
      zoom: 5,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer(TILE_LAYERS.osm.url, {
      attribution: TILE_LAYERS.osm.attribution,
      maxZoom: 18,
    }).addTo(map);

    shapesLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[baseLayer];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [baseLayer]);

  useEffect(() => {
    const layer = shapesLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    filteredMines.forEach((mine) => {
      const color = getMineMapColor(mine);
      const stageTitle = getStage(mine.stageId)?.shortTitle || '';
      const ownerName = getUser(mine.nextActionOwnerId)?.name || '';

      const poly = L.polygon(mine.polygon, {
        color,
        fillColor: color,
        fillOpacity: 0.25,
        weight: 2.5,
      });

      const marker = L.circleMarker(mine.coordinates, {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      const popupHtml = `
        <div style="min-width:210px; line-height:1.6;">
          <div style="font-weight:800; font-size:14px; color:#12333D;">${mine.name}</div>
          <div style="font-size:11px; color:#64748b;">${mine.province} (${mine.city}) • ${mine.mineral}</div>
          <div style="font-size:11px; margin-top:4px;"><strong>کاداستر:</strong> ${mine.cadastreCode}</div>
          <div style="font-size:11px;"><strong>مرحله:</strong> ${stageTitle} (${mine.status})</div>
          <div style="font-size:11px;"><strong>اقدام بعدی:</strong> ${mine.nextAction}</div>
          <div style="font-size:11px;"><strong>مسئول:</strong> ${ownerName} (${mine.nextActionDueDate})</div>
        </div>
      `;

      poly.bindPopup(popupHtml);
      marker.bindPopup(popupHtml);

      marker.on('click', () => setFocusedMineId(mine.id));
      poly.on('click', () => setFocusedMineId(mine.id));

      poly.addTo(layer);
      marker.addTo(layer);
    });

    // Render uploaded real GIS layers (KML / GeoJSON / UTM / Shapefile)
    gisLayers.forEach((gl) => {
      try {
        const gj = L.geoJSON(gl.geojson as unknown as GeoJSON.GeoJsonObject, {
          style: {
            color: '#0891b2',
            fillColor: '#06b6d4',
            fillOpacity: 0.28,
            weight: 3,
            dashArray: '5,5',
          },
          pointToLayer: (_feature, latlng) =>
            L.circleMarker(latlng, {
              radius: 7,
              color: '#ffffff',
              weight: 2,
              fillColor: '#0891b2',
              fillOpacity: 0.95,
            }),
          onEachFeature: (feature, fLayer) => {
            const props = (feature.properties || {}) as Record<string, unknown>;
            const title = String(props.name || gl.name);
            fLayer.bindPopup(
              `<div style="min-width:170px;line-height:1.6;"><div style="font-weight:800;color:#0891b2;">${title}</div><div style="font-size:11px;">لایه: ${gl.name} (${gl.fileFormat})</div><div style="font-size:11px;">بارگذاری توسط: ${gl.uploadedBy}</div></div>`
            );
          },
        });
        gj.addTo(layer);
      } catch {
        // ignore invalid geojson feature
      }
    });
  }, [filteredMines, stages, team, gisLayers]);

  const handleFocusMine = (mine: MineFile) => {
    setFocusedMineId(mine.id);
    mapInstanceRef.current?.flyTo(mine.coordinates, 9, { duration: 0.8 });
  };

  const handleGisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gisFile || !onUploadGisFile) return;
    setUploading(true);
    try {
      await onUploadGisFile(gisFile, gisName.trim() || gisFile.name, utmZone);
      setGisFile(null);
      setGisName('');
    } finally {
      setUploading(false);
    }
  };

  const focusedMine = mines.find((m) => m.id === focusedMineId);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#1D7A6E]" />
            نقشه GIS محدوده‌های معدنی زر مس
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            پایش مکانی پهنه‌های دارای مجوز و بارگذاری مستقیم فایل‌های واقعی KML، GeoJSON، UTM (CSV) و Shapefile (ZIP)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <Layers className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
            {(['osm', 'topo', 'sat'] as const).map((key) => (
              <button
                key={key}
                onClick={() => setBaseLayer(key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  baseLayer === key ? 'bg-[#12333D] text-white' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {TILE_LAYERS[key].name}
              </button>
            ))}
          </div>
          <select
            value={ownershipFilter}
            onChange={(e) => setOwnershipFilter(e.target.value as 'همه' | OwnershipType)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
          >
            <option value="همه">همه نوع محدوده‌ها</option>
            <option value="دارای مجوز / تحت مالکیت">دارای مجوز / تحت مالکیت</option>
            <option value="مورد تقاضا">مورد تقاضا</option>
            <option value="مزایده‌ای">مزایده‌ای</option>
            <option value="دارای مشکل حقوقی / معارض">دارای مشکل حقوقی / معارض</option>
          </select>
        </div>
      </div>

      {/* Real GIS File Upload Bar (Phase 4) */}
      {onUploadGisFile && (
        <form
          onSubmit={handleGisSubmit}
          className="bg-white rounded-2xl border border-cyan-200/80 p-3.5 flex flex-col lg:flex-row lg:items-center gap-2.5 text-xs shadow-xs"
        >
          <div className="flex items-center gap-1.5 font-bold text-cyan-800 shrink-0">
            <Upload className="w-4 h-4" />
            بارگذاری لایه GIS واقعی:
          </div>
          <input
            type="text"
            value={gisName}
            onChange={(e) => setGisName(e.target.value)}
            placeholder="نام لایه (مثلاً: محدوده پیشنهادی UTM کرمان)"
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
          />
          <select
            value={utmZone}
            onChange={(e) => setUtmZone(Number(e.target.value))}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
            title="زون UTM ایران"
          >
            <option value={38}>UTM Zone 38N (غرب ایران)</option>
            <option value={39}>UTM Zone 39N (مرکز ایران)</option>
            <option value={40}>UTM Zone 40N (شرق / کرمان / خراسان)</option>
            <option value={41}>UTM Zone 41N (شرق سیستان)</option>
          </select>
          <input
            type="file"
            accept=".kml,.geojson,.json,.csv,.txt,.zip"
            onChange={(e) => setGisFile(e.target.files?.[0] || null)}
            className="text-xs file:mr-0 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-50 file:text-cyan-800 file:font-semibold"
          />
          <button
            type="submit"
            disabled={!gisFile || uploading}
            className="bg-cyan-700 hover:bg-cyan-800 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl cursor-pointer shrink-0"
          >
            {uploading ? 'در حال تبدیل مختصات...' : 'بارگذاری روی نقشه'}
          </button>
        </form>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs bg-white px-4 py-2.5 rounded-xl border border-slate-200/80">
        <span className="font-semibold text-slate-700">راهنمای رنگ‌بندی:</span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> دارای مجوز فعال
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-600 inline-block" /> دارای مانع / تأخیر
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> نیازمند تصمیم مدیریت
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-purple-600 inline-block" /> مزایده‌ای
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-cyan-600 inline-block" /> لایه‌های آپلودشده ({toFaDigits(gisLayers.length)})
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs relative">
          <div ref={mapContainerRef} className="w-full h-[520px] z-0" />
        </div>

        <div className="lg:col-span-4 space-y-3">
          {focusedMine && (
            <div className="bg-[#12333D] text-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mountain className="w-4 h-4 text-emerald-300" />
                  <h3 className="font-bold text-base">{focusedMine.name}</h3>
                </div>
                <span className="text-[11px] font-mono bg-white/15 px-2 py-0.5 rounded">{focusedMine.cadastreCode}</span>
              </div>
              <div className="text-xs text-slate-200 mt-1.5">
                {focusedMine.province} ({focusedMine.city}) • مساحت: {toFaDigits(focusedMine.areaKm2)} کیلومتر مربع
              </div>
              <div className="text-xs text-slate-200 mt-1">
                ذخیره: {focusedMine.reserveEstimate} | عیار: {focusedMine.grade}
              </div>
              <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between">
                <span className="text-xs text-emerald-300">مرحله: {getStage(focusedMine.stageId)?.shortTitle}</span>
                <button
                  onClick={() => onSelectMine(focusedMine.id)}
                  className="inline-flex items-center gap-1 bg-[#C97A3D] hover:bg-[#b56b32] text-white text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  باز کردن پرونده کامل
                  <ArrowUpLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2 max-h-[360px] overflow-y-auto">
            <div className="text-xs font-bold text-slate-600 px-1">محدوده‌های روی نقشه ({toFaDigits(filteredMines.length)})</div>
            {filteredMines.map((m) => (
              <div
                key={m.id}
                onClick={() => handleFocusMine(m)}
                className={`p-3 rounded-xl border transition cursor-pointer ${
                  focusedMineId === m.id
                    ? 'border-[#1D7A6E] bg-[#EEF6F4]'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-xs text-[#12333D] flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getMineMapColor(m) }} />
                    {m.name}
                  </div>
                  <StatusBadge status={m.status} />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                  <span>{m.province} • {m.mineral}</span>
                  <OwnershipBadge type={m.ownershipType} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
