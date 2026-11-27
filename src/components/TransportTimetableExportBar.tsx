import React, { useState } from 'react';
import {
  FileText,
  FileImage,
  CalendarClock,
  Check,
  Loader2,
  MapPin,
  Download,
} from 'lucide-react';
import {
  MajorRouteKey,
  RouteUpdateSummary,
  TimetableExportPayload,
  downloadTimetableAsImage,
  downloadTimetableAsPdf,
} from '../utils/transportTimetableExport';

interface TimetableOfflineDownloadButtonsProps {
  payload: TimetableExportPayload;
  compact?: boolean;
  accent?: 'orange' | 'blue' | 'emerald';
}

export const TimetableOfflineDownloadButtons: React.FC<
  TimetableOfflineDownloadButtonsProps
> = ({ payload, compact = false, accent = 'blue' }) => {
  const [busyType, setBusyType] = useState<'PDF' | 'IMAGE' | null>(null);
  const [doneType, setDoneType] = useState<'PDF' | 'IMAGE' | null>(null);

  const handleExport = async (kind: 'PDF' | 'IMAGE') => {
    if (busyType) return;
    setBusyType(kind);
    setDoneType(null);
    try {
      if (kind === 'PDF') {
        await downloadTimetableAsPdf(payload);
      } else {
        await downloadTimetableAsImage(payload);
      }
      setDoneType(kind);
      window.setTimeout(() => setDoneType(null), 2600);
    } catch {
      // Silent graceful recovery
    } finally {
      setBusyType(null);
    }
  };

  const pdfBtnClass =
    accent === 'orange'
      ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
      : accent === 'emerald'
      ? 'bg-emerald-800 hover:bg-emerald-900 text-white border-emerald-900'
      : 'bg-[#1e3a8a] hover:bg-blue-900 text-white border-[#1e3a8a]';

  const imgBtnClass =
    'bg-white hover:bg-slate-50 text-slate-800 border-slate-300';

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        disabled={busyType !== null}
        onClick={() => handleExport('PDF')}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-bold whitespace-nowrap transition cursor-pointer disabled:opacity-60 ${
          compact
            ? 'px-2.5 py-1.5 text-[11px] min-h-[36px]'
            : 'px-3 py-2 text-xs min-h-[40px]'
        } ${pdfBtnClass}`}
        title={`${payload.sectionTitle} — ऑफलाइन PDF डाउनलोड करें (संस्था विवरण व QR कोड सहित)`}
      >
        {busyType === 'PDF' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : doneType === 'PDF' ? (
          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        ) : (
          <FileText className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          {busyType === 'PDF'
            ? 'PDF तैयार...'
            : doneType === 'PDF'
            ? 'PDF सेव हुआ'
            : compact
            ? 'PDF सेव'
            : 'PDF डाउनलोड'}
        </span>
      </button>

      <button
        type="button"
        disabled={busyType !== null}
        onClick={() => handleExport('IMAGE')}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-bold whitespace-nowrap transition cursor-pointer disabled:opacity-60 ${
          compact
            ? 'px-2.5 py-1.5 text-[11px] min-h-[36px]'
            : 'px-3 py-2 text-xs min-h-[40px]'
        } ${imgBtnClass}`}
        title={`${payload.sectionTitle} — ऑफलाइन फोटो (PNG इमेज) सेव करें`}
      >
        {busyType === 'IMAGE' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-600 shrink-0" />
        ) : doneType === 'IMAGE' ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <FileImage className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        )}
        <span>
          {busyType === 'IMAGE'
            ? 'इमेज तैयार...'
            : doneType === 'IMAGE'
            ? 'इमेज सेव हुई'
            : compact
            ? 'इमेज सेव'
            : 'इमेज सेव (PNG)'}
        </span>
      </button>
    </div>
  );
};

interface RouteLastUpdatedStripProps {
  summaries: RouteUpdateSummary[];
  mode: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS';
  selectedRouteKey?: MajorRouteKey | 'ALL';
  onSelectRoute?: (routeKey: MajorRouteKey | 'ALL') => void;
  itemUnitLabel: string; // e.g., 'बसें' | 'ट्रेनें'
  sectionSharePath: string;
  accent?: 'orange' | 'blue' | 'emerald';
}

export const RouteLastUpdatedStrip: React.FC<RouteLastUpdatedStripProps> = ({
  summaries,
  mode,
  selectedRouteKey = 'ALL',
  onSelectRoute,
  itemUnitLabel,
  sectionSharePath,
  accent = 'orange',
}) => {
  const [routeDownloading, setRouteDownloading] = useState<string | null>(null);

  const activeBorderClass =
    accent === 'blue'
      ? 'border-[#1e3a8a] bg-blue-50/70'
      : accent === 'emerald'
      ? 'border-emerald-700 bg-emerald-50/70'
      : 'border-orange-600 bg-orange-50/70';

  const activeTitleClass =
    accent === 'blue'
      ? 'text-[#1e3a8a]'
      : accent === 'emerald'
      ? 'text-emerald-900'
      : 'text-orange-900';

  const handleDirectRouteExport = async (
    e: React.MouseEvent,
    route: RouteUpdateSummary,
    format: 'PDF' | 'IMAGE'
  ) => {
    e.stopPropagation();
    const busyKey = `${route.key}-${format}`;
    if (routeDownloading) return;
    setRouteDownloading(busyKey);
    try {
      const titlePrefix =
        mode === 'TRAIN'
          ? `बड़नगर ट्रेन समय सारणी — ${route.label}`
          : mode === 'OUTSTATION_BUS'
          ? `बाहरी बस समय सारणी — ${route.outstationLabel}`
          : `बस समय सारणी — बड़नगर से ${route.label}`;
      const payload: TimetableExportPayload = {
        sectionKind: mode,
        sectionTitle: titlePrefix,
        sectionSubtitle: `केवल ${
          mode === 'OUTSTATION_BUS' ? route.outstationLabel : route.label
        } की समय सारणी (ऑफलाइन उपयोग हेतु)`,
        sectionSharePath,
        fileSlug: `${mode.toLowerCase()}-${route.key}`,
        items: route.items,
        lastUpdatedText: route.formattedDate,
      };
      if (format === 'PDF') {
        await downloadTimetableAsPdf(payload);
      } else {
        await downloadTimetableAsImage(payload);
      }
    } finally {
      setRouteDownloading(null);
    }
  };

  return (
    <div className="px-4 py-3.5 bg-slate-50/80 border-b border-slate-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <CalendarClock className="w-4 h-4 text-slate-600 shrink-0" />
          <span className="font-bold text-slate-900">
            प्रमुख रूट एवं अपडेट दिनांक (Last Updated)
          </span>
          <span className="hidden sm:inline text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-slate-600">
            किसी भी रूट पर क्लिक कर समय देखें या ऑफलाइन PDF/इमेज सेव करें
          </span>
        </div>

        {onSelectRoute && selectedRouteKey !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectRoute('ALL')}
            className="text-xs font-bold text-slate-700 hover:text-slate-950 underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            सभी रूट दिखाएँ
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {summaries.map((route) => {
          const isSelected = selectedRouteKey === route.key;
          const isInteractive = Boolean(onSelectRoute);
          const displayLabel =
            mode === 'OUTSTATION_BUS' ? route.outstationLabel : route.label;

          return (
            <div
              key={route.key}
              role={isInteractive ? 'button' : undefined}
              tabIndex={isInteractive ? 0 : undefined}
              onClick={() => {
                if (!onSelectRoute) return;
                onSelectRoute(isSelected ? 'ALL' : route.key);
              }}
              onKeyDown={(e) => {
                if (!onSelectRoute) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRoute(isSelected ? 'ALL' : route.key);
                }
              }}
              className={`rounded-xl border p-3 transition text-left flex flex-col justify-between gap-2 ${
                isInteractive ? 'cursor-pointer hover:border-slate-400' : ''
              } ${
                isSelected
                  ? activeBorderClass
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-xs sm:text-sm font-bold leading-snug flex items-center gap-1 ${
                      isSelected ? activeTitleClass : 'text-slate-900'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{displayLabel}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                    {route.count} {itemUnitLabel}
                  </span>
                </div>

                {/* Clean unboxed Last Updated metadata directly below each route */}
                <p className="text-[11px] text-slate-600 tabular-nums leading-snug">
                  अपडेट दिनांक:{' '}
                  <span className="font-semibold text-slate-800">
                    {route.formattedDate}
                  </span>
                </p>
              </div>

              {route.count > 0 && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={routeDownloading !== null}
                    onClick={(e) => handleDirectRouteExport(e, route, 'PDF')}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 min-h-[32px]"
                    title={`${displayLabel} की PDF डाउनलोड करें`}
                  >
                    {routeDownloading === `${route.key}-PDF` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Download className="w-3 h-3" />
                    )}
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={routeDownloading !== null}
                    onClick={(e) => handleDirectRouteExport(e, route, 'IMAGE')}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 min-h-[32px]"
                    title={`${displayLabel} की इमेज सेव करें`}
                  >
                    {routeDownloading === `${route.key}-IMAGE` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <FileImage className="w-3 h-3" />
                    )}
                    <span>इमेज</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
