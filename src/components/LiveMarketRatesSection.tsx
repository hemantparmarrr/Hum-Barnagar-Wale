import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useTransition,
} from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Pause,
  Play,
  AlertCircle,
  BarChart3,
  Activity,
} from 'lucide-react';

export interface ChartDataPoint {
  time: string;
  value: number;
}

export interface LiveMarketInstrument {
  id: 'GOLD' | 'SILVER' | 'SENSEX' | 'NIFTY' | 'BANKNIFTY' | 'CRUDEOIL';
  category: 'BULLION' | 'EQUITY' | 'ENERGY';
  nameHi: string;
  nameEn: string;
  exchange: string;
  unitLabel: string;
  currency: 'INR' | 'USD';
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  contractMonth?: string;
  marketState?: string;
  exchangeTime?: string;
  source: string;
  sparkline: number[];
  chartSeries?: ChartDataPoint[];
  secondaryRates?: Array<{ label: string; value: string }>;
}

interface LiveMarketSnapshot {
  success: boolean;
  fetchedAt: string;
  fetchedAtIst: string;
  usdInr: number;
  stale: boolean;
  instruments: LiveMarketInstrument[];
}

type MarketFilter = 'ALL' | 'BULLION' | 'EQUITY' | 'ENERGY';
type ChartViewMode = 'INTRADAY' | 'COMPARE';

const LOCAL_CACHE_KEY = 'bn_live_market_rates_cache_v2';
const AUTO_POLL_INTERVAL_MS = 15_000;
const EMPTY_INSTRUMENTS: LiveMarketInstrument[] = [];

function formatIndianNumber(value: number, isIndex: boolean): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: isIndex ? 2 : 0,
    maximumFractionDigits: isIndex ? 2 : 0,
  });
}

function formatCompactAxis(value: number, isIndex: boolean): string {
  if (!Number.isFinite(value)) return '';
  if (Math.abs(value) >= 100000) {
    return `${isIndex ? '' : '₹'}${(value / 1000).toFixed(1)}k`;
  }
  return `${isIndex ? '' : '₹'}${value.toLocaleString('en-IN', {
    maximumFractionDigits: isIndex ? 0 : 0,
  })}`;
}

function formatSignedChange(value: number, isIndex: boolean): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const absFormatted = Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: isIndex ? 2 : 0,
    maximumFractionDigits: isIndex ? 2 : 0,
  });
  return `${sign}${absFormatted}`;
}

function formatSignedPercent(value: number): string {
  if (!Number.isFinite(value)) return '0.00%';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

function getNormalizedSeries(inst: LiveMarketInstrument): ChartDataPoint[] {
  if (Array.isArray(inst.chartSeries) && inst.chartSeries.length >= 2) {
    return inst.chartSeries;
  }
  if (Array.isArray(inst.sparkline) && inst.sparkline.length >= 2) {
    return inst.sparkline.map((v, idx) => ({
      time: idx === inst.sparkline.length - 1 ? 'अभी' : `${idx + 1}`,
      value: v,
    }));
  }
  return [
    { time: 'पूर्व बंद', value: inst.prevClose || inst.price },
    { time: 'अभी', value: inst.price },
  ];
}

function isSameInstrumentData(
  prev: LiveMarketInstrument,
  next: LiveMarketInstrument
): boolean {
  if (
    prev.price !== next.price ||
    prev.change !== next.change ||
    prev.changePercent !== next.changePercent ||
    prev.high !== next.high ||
    prev.low !== next.low ||
    prev.open !== next.open ||
    prev.prevClose !== next.prevClose ||
    prev.exchangeTime !== next.exchangeTime
  ) {
    return false;
  }
  const prevSeries = prev.chartSeries || [];
  const nextSeries = next.chartSeries || [];
  if (prevSeries.length !== nextSeries.length) return false;
  if (prevSeries.length > 0) {
    const pLast = prevSeries[prevSeries.length - 1];
    const nLast = nextSeries[nextSeries.length - 1];
    if (pLast.value !== nLast.value || pLast.time !== nLast.time) return false;
  }
  return true;
}

/**
 * Structural-sharing reconciliation: preserves exact object references for
 * unchanged instruments so React.memo cards and charts skip re-rendering.
 */
function reconcileInstruments(
  prevList: LiveMarketInstrument[],
  nextList: LiveMarketInstrument[]
): { list: LiveMarketInstrument[]; changed: boolean } {
  if (prevList.length === 0) {
    return { list: nextList, changed: true };
  }
  const prevById = new Map(prevList.map((it) => [it.id, it]));
  let anyChanged = prevList.length !== nextList.length;
  const reconciled = nextList.map((incoming) => {
    const existing = prevById.get(incoming.id);
    if (existing && isSameInstrumentData(existing, incoming)) {
      return existing;
    }
    anyChanged = true;
    return incoming;
  });
  return { list: anyChanged ? reconciled : prevList, changed: anyChanged };
}

// -----------------------------------------------------------------------------
// Memoized Mini Recharts Sparkline (zero-animation for lag-free live updates)
// -----------------------------------------------------------------------------
const MemoMiniAreaSparkline = React.memo<{
  id: string;
  series: ChartDataPoint[];
  isPositive: boolean;
  isNegative: boolean;
}>(
  ({ id, series, isPositive, isNegative }) => {
    const strokeColor = isPositive
      ? '#16A34A'
      : isNegative
      ? '#DC2626'
      : '#64748B';
    const gradId = `mini-recharts-${id}`;

    const domain = useMemo<[number, number]>(() => {
      if (!series || series.length === 0) return [0, 1];
      let min = Infinity;
      let max = -Infinity;
      for (const p of series) {
        if (p.value < min) min = p.value;
        if (p.value > max) max = p.value;
      }
      const pad = (max - min) * 0.12 || Math.abs(max) * 0.002 || 1;
      return [min - pad, max + pad];
    }, [series]);

    if (!series || series.length < 2) {
      return <div className="h-10 w-24 shrink-0" aria-hidden="true" />;
    }

    return (
      <div className="h-10 w-24 shrink-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={80} minHeight={36}>
          <AreaChart data={series} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <YAxis domain={domain} hide />
            <Area
              type="monotone"
              dataKey="value"
              stroke={strokeColor}
              strokeWidth={1.75}
              fill={`url(#${gradId})`}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  },
  (prev, next) =>
    prev.id === next.id &&
    prev.isPositive === next.isPositive &&
    prev.isNegative === next.isNegative &&
    prev.series === next.series
);
MemoMiniAreaSparkline.displayName = 'MemoMiniAreaSparkline';

// -----------------------------------------------------------------------------
// Memoized Interactive Detailed Recharts Area Chart for Selected Instrument
// -----------------------------------------------------------------------------
const MemoDetailedMarketChart = React.memo<{
  instrument: LiveMarketInstrument;
}>(
  ({ instrument }) => {
    const isIndex = instrument.category === 'EQUITY';
    const isPositive = instrument.change > 0;
    const isNegative = instrument.change < 0;
    const strokeColor = isPositive
      ? '#16A34A'
      : isNegative
      ? '#DC2626'
      : '#475569';
    const gradId = `detail-area-${instrument.id}`;

    const chartData = useMemo(
      () => getNormalizedSeries(instrument),
      [instrument]
    );

    const yDomain = useMemo<[number, number]>(() => {
      const vals = chartData.map((p) => p.value);
      if (instrument.prevClose > 0) vals.push(instrument.prevClose);
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const span = max - min;
      const pad = span > 0 ? span * 0.14 : Math.max(Math.abs(max) * 0.003, 1);
      return [min - pad, max + pad];
    }, [chartData, instrument.prevClose]);

    const formatTooltipVal = useCallback(
      (val: number | string) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return '—';
        return `${isIndex ? '' : '₹'}${formatIndianNumber(num, isIndex)}`;
      },
      [isIndex]
    );

    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="text-sm font-bold text-slate-900">
              {instrument.nameHi}{' '}
              <span className="text-xs font-medium text-slate-500">
                ({instrument.nameEn} · {instrument.unitLabel})
              </span>
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-slate-950">
              {isIndex ? '' : '₹'}
              {formatIndianNumber(instrument.price, isIndex)}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-semibold font-mono tabular-nums ${
                isPositive
                  ? 'text-emerald-700'
                  : isNegative
                  ? 'text-red-600'
                  : 'text-slate-600'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              ) : isNegative ? (
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Minus className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {formatSignedChange(instrument.change, isIndex)} (
                {formatSignedPercent(instrument.changePercent)})
              </span>
            </span>
          </div>

          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            पिछला बंद: {isIndex ? '' : '₹'}
            {formatIndianNumber(instrument.prevClose, isIndex)}
          </div>
        </div>

        <div className="h-52 sm:h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={180}>
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 4, bottom: 2 }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
              />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                minTickGap={26}
              />
              <YAxis
                domain={yDomain}
                width={66}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => formatCompactAxis(Number(v), isIndex)}
              />
              {instrument.prevClose > 0 && (
                <ReferenceLine
                  y={instrument.prevClose}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                labelStyle={{
                  color: '#94A3B8',
                  fontSize: '11px',
                  marginBottom: '2px',
                }}
                itemStyle={{
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                }}
                formatter={(val: any) => [formatTooltipVal(val), instrument.nameHi]}
                labelFormatter={(lbl: any) => `समय: ${String(lbl)} IST`}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2.2}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF', fill: strokeColor }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  },
  (prev, next) => prev.instrument === next.instrument
);
MemoDetailedMarketChart.displayName = 'MemoDetailedMarketChart';

// -----------------------------------------------------------------------------
// Memoized Recharts Bar Comparison Chart (% Change Across All 6 Instruments)
// -----------------------------------------------------------------------------
const MemoComparisonBarChart = React.memo<{
  instruments: LiveMarketInstrument[];
  onSelectInstrument: (id: LiveMarketInstrument['id']) => void;
}>(
  ({ instruments, onSelectInstrument }) => {
    const barData = useMemo(
      () =>
        instruments.map((inst) => ({
          id: inst.id,
          name: inst.nameHi,
          changePercent: Number(inst.changePercent.toFixed(2)),
          priceLabel: `${inst.category === 'EQUITY' ? '' : '₹'}${formatIndianNumber(
            inst.price,
            inst.category === 'EQUITY'
          )}`,
        })),
      [instruments]
    );

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">
            सभी 6 बाज़ार संकेतों का लाइव उतार-चढ़ाव (% बदलाव)
          </span>
          <span className="text-[11px] text-slate-500">
            किसी भी बार पर क्लिक कर उसका चार्ट देखें
          </span>
        </div>

        <div className="h-52 sm:h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={180}>
            <BarChart
              data={barData}
              margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
              />
              <YAxis
                width={52}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(1)}%`}
              />
              <ReferenceLine y={0} stroke="#64748B" strokeWidth={1.2} />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                formatter={(val: any, _name: any, props: any) => [
                  `${formatSignedPercent(Number(val))} (${props?.payload?.priceLabel || ''})`,
                  'बदलाव',
                ]}
              />
              <Bar
                dataKey="changePercent"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
                isAnimationActive={false}
                onClick={(entry: any) => {
                  if (entry?.id) onSelectInstrument(entry.id);
                }}
                className="cursor-pointer"
              >
                {barData.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={
                      entry.changePercent > 0
                        ? '#16A34A'
                        : entry.changePercent < 0
                        ? '#DC2626'
                        : '#64748B'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.instruments === next.instruments &&
    prev.onSelectInstrument === next.onSelectInstrument
);
MemoComparisonBarChart.displayName = 'MemoComparisonBarChart';

// -----------------------------------------------------------------------------
// Memoized Single Instrument Card (Only re-renders when THIS instrument changes)
// -----------------------------------------------------------------------------
const MemoMarketInstrumentCard = React.memo<{
  instrument: LiveMarketInstrument;
  isSelected: boolean;
  tickDir: 'UP' | 'DOWN' | null;
  onSelect: (id: LiveMarketInstrument['id']) => void;
}>(
  ({ instrument: inst, isSelected, tickDir, onSelect }) => {
    const isIndex = inst.category === 'EQUITY';
    const isPositive = inst.change > 0;
    const isNegative = inst.change < 0;

    const rangeSpan = inst.high - inst.low;
    const rangePct =
      rangeSpan > 0
        ? Math.min(100, Math.max(0, ((inst.price - inst.low) / rangeSpan) * 100))
        : 50;

    const series = useMemo(() => getNormalizedSeries(inst), [inst]);

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(inst.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(inst.id);
          }
        }}
        aria-pressed={isSelected}
        className={`p-4 sm:p-5 flex flex-col justify-between gap-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:-outline-offset-2 ${
          tickDir === 'UP'
            ? 'bg-emerald-50/55'
            : tickDir === 'DOWN'
            ? 'bg-rose-50/55'
            : isSelected
            ? 'bg-slate-50/90'
            : 'bg-white hover:bg-slate-50/60'
        }`}
      >
        {/* Row 1: Unboxed Exchange Kicker + Name */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <span>{inst.exchange}</span>
              {inst.contractMonth && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{inst.contractMonth}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{inst.unitLabel}</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 truncate">
              {inst.nameHi}{' '}
              <span className="text-xs font-medium text-slate-500">
                ({inst.nameEn})
              </span>
            </h3>
          </div>

          <div className="text-right shrink-0 space-y-0.5">
            {inst.exchangeTime && (
              <div className="text-[10px] font-mono tabular-nums text-slate-400">
                {inst.exchangeTime.split('|').pop()?.trim() || inst.exchangeTime}
              </div>
            )}
            {isSelected && (
              <div className="text-[10px] font-semibold text-slate-900 underline underline-offset-2">
                चार्ट सक्रिय
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Primary Price + Change + Recharts Mini Sparkline */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-950">
              {isIndex ? '' : '₹'}
              {formatIndianNumber(inst.price, isIndex)}
            </div>

            <div
              className={`inline-flex items-center gap-1 text-xs font-semibold font-mono tabular-nums ${
                isPositive
                  ? 'text-emerald-700'
                  : isNegative
                  ? 'text-red-600'
                  : 'text-slate-600'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              ) : isNegative ? (
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Minus className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{formatSignedChange(inst.change, isIndex)}</span>
              <span>({formatSignedPercent(inst.changePercent)})</span>
            </div>
          </div>

          <MemoMiniAreaSparkline
            id={inst.id}
            series={series}
            isPositive={isPositive}
            isNegative={isNegative}
          />
        </div>

        {/* Row 3: Day Low–High Position Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
            <span>
              न्यूनतम: {isIndex ? '' : '₹'}
              {formatIndianNumber(inst.low, isIndex)}
            </span>
            <span>
              उच्चतम: {isIndex ? '' : '₹'}
              {formatIndianNumber(inst.high, isIndex)}
            </span>
          </div>
          <div className="relative h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isPositive
                  ? 'bg-emerald-600'
                  : isNegative
                  ? 'bg-red-600'
                  : 'bg-slate-400'
              }`}
              style={{ width: `${rangePct}%` }}
            />
          </div>
        </div>

        {/* Row 4: Open / Prev Close + Secondary Live Reference Rates */}
        <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2 text-slate-600 font-mono tabular-nums">
            <span>
              खुलना:{' '}
              <strong className="font-semibold text-slate-800">
                {isIndex ? '' : '₹'}
                {formatIndianNumber(inst.open, isIndex)}
              </strong>
            </span>
            <span>
              पिछला बंद:{' '}
              <strong className="font-semibold text-slate-800">
                {isIndex ? '' : '₹'}
                {formatIndianNumber(inst.prevClose, isIndex)}
              </strong>
            </span>
          </div>

          {inst.secondaryRates && inst.secondaryRates.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 text-slate-600">
              {inst.secondaryRates.map((sec, idx) => (
                <span key={idx} className="truncate">
                  {sec.label}:{' '}
                  <strong className="font-mono tabular-nums font-semibold text-slate-900">
                    {sec.value}
                  </strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.instrument === next.instrument &&
    prev.isSelected === next.isSelected &&
    prev.tickDir === next.tickDir &&
    prev.onSelect === next.onSelect
);
MemoMarketInstrumentCard.displayName = 'MemoMarketInstrumentCard';

// -----------------------------------------------------------------------------
// Main Isolated & Memoized Live Market Rates Section
// All live polling state lives strictly inside this component so updates NEVER
// trigger a re-render of the parent 'समाचार एवं सूचनाएँ' (NewsView) component.
// -----------------------------------------------------------------------------
const LiveMarketRatesSectionBase: React.FC = () => {
  const [snapshot, setSnapshot] = useState<LiveMarketSnapshot | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CACHE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.instruments) && parsed.instruments.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return null;
  });

  const [loading, setLoading] = useState<boolean>(() => !snapshot);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<MarketFilter>('ALL');
  const [selectedInstrumentId, setSelectedInstrumentId] =
    useState<LiveMarketInstrument['id']>('GOLD');
  const [chartViewMode, setChartViewMode] = useState<ChartViewMode>('INTRADAY');
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState<boolean>(true);
  const [tickDirections, setTickDirections] = useState<
    Record<string, 'UP' | 'DOWN' | null>
  >({});
  const [, startTransition] = useTransition();

  const prevPricesRef = useRef<Record<string, number>>({});
  const mountedRef = useRef<boolean>(true);
  const tickClearTimerRef = useRef<number | null>(null);
  const hasInitialCacheRef = useRef<boolean>(Boolean(snapshot));

  const fetchRates = useCallback(async (force = false, silent = false) => {
    if (!silent) {
      setRefreshing(true);
    }
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `/api/market/live-rates${force ? '?force=1' : ''}`,
        {
          cache: 'no-store',
          signal: controller.signal,
        }
      );
      window.clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: LiveMarketSnapshot = await res.json();
      if (!mountedRef.current) return;

      if (data && Array.isArray(data.instruments) && data.instruments.length > 0) {
        const nextTicks: Record<string, 'UP' | 'DOWN' | null> = {};
        let anyTickChanged = false;

        for (const inst of data.instruments) {
          const prev = prevPricesRef.current[inst.id];
          if (typeof prev === 'number' && prev !== inst.price) {
            nextTicks[inst.id] = inst.price > prev ? 'UP' : 'DOWN';
            anyTickChanged = true;
          }
          prevPricesRef.current[inst.id] = inst.price;
        }

        // Non-blocking transition update + structural-sharing reconciliation
        startTransition(() => {
          setSnapshot((prevSnap) => {
            const { list, changed } = reconcileInstruments(
              prevSnap?.instruments || EMPTY_INSTRUMENTS,
              data.instruments
            );
            if (
              prevSnap &&
              !changed &&
              prevSnap.fetchedAtIst === data.fetchedAtIst &&
              prevSnap.usdInr === data.usdInr &&
              prevSnap.stale === data.stale
            ) {
              return prevSnap;
            }
            return {
              ...data,
              instruments: list,
            };
          });
          setErrorMsg(null);
          setLoading(false);
        });

        if (anyTickChanged) {
          setTickDirections(nextTicks);
          if (tickClearTimerRef.current !== null) {
            window.clearTimeout(tickClearTimerRef.current);
          }
          tickClearTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setTickDirections({});
          }, 1100);
        }

        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data));
        } catch {}
      } else {
        setLoading(false);
        setErrorMsg('लाइव बाज़ार भाव प्राप्त नहीं हो सके। कृपया पुनः प्रयास करें।');
      }
    } catch {
      if (!mountedRef.current) return;
      setLoading(false);
      setSnapshot((current) => {
        if (!current) {
          setErrorMsg('नेटवर्क अस्थायी रूप से व्यस्त है। पुनः प्रयास करें।');
        }
        return current;
      });
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchRates(false, hasInitialCacheRef.current);
    return () => {
      mountedRef.current = false;
      if (tickClearTimerRef.current !== null) {
        window.clearTimeout(tickClearTimerRef.current);
      }
    };
  }, [fetchRates]);

  useEffect(() => {
    if (!autoRefreshEnabled) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        import('../utils/autoSmoothnessGuard')
          .then(({ shouldDeferBackgroundWork, scheduleWhenSmooth }) => {
            if (shouldDeferBackgroundWork()) {
              scheduleWhenSmooth(() => {
                if (mountedRef.current && document.visibilityState === 'visible') {
                  void fetchRates(false, true);
                }
              }, 300);
            } else {
              void fetchRates(false, true);
            }
          })
          .catch(() => {
            void fetchRates(false, true);
          });
      }
    }, AUTO_POLL_INTERVAL_MS);

    const handleVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible') {
        void fetchRates(false, true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrOnline);
    window.addEventListener('online', handleVisibilityOrOnline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
      window.removeEventListener('online', handleVisibilityOrOnline);
    };
  }, [autoRefreshEnabled, fetchRates]);

  const instruments = snapshot?.instruments ?? EMPTY_INSTRUMENTS;

  const filteredInstruments = useMemo(() => {
    if (activeFilter === 'ALL') return instruments;
    return instruments.filter((inst) => inst.category === activeFilter);
  }, [instruments, activeFilter]);

  const selectedInstrument = useMemo(() => {
    return (
      instruments.find((it) => it.id === selectedInstrumentId) ||
      instruments[0] ||
      null
    );
  }, [instruments, selectedInstrumentId]);

  const handleSelectInstrument = useCallback(
    (id: LiveMarketInstrument['id']) => {
      startTransition(() => {
        setSelectedInstrumentId(id);
        setChartViewMode('INTRADAY');
      });
    },
    []
  );

  const handleFilterChange = useCallback((nextFilter: MarketFilter) => {
    startTransition(() => {
      setActiveFilter(nextFilter);
    });
  }, []);

  const handleToggleAutoRefresh = useCallback(() => {
    setAutoRefreshEnabled((prev) => !prev);
  }, []);

  const handleManualRefresh = useCallback(() => {
    void fetchRates(true, false);
  }, [fetchRates]);

  const filterTabs = useMemo<Array<{ id: MarketFilter; label: string }>>(
    () => [
      { id: 'ALL', label: `सभी (${instruments.length || 6})` },
      { id: 'BULLION', label: 'सोना-चांदी' },
      { id: 'EQUITY', label: 'शेयर बाज़ार' },
      { id: 'ENERGY', label: 'क्रूड ऑयल' },
    ],
    [instruments.length]
  );

  return (
    <section
      aria-label="लाइव बाज़ार भाव"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Clean Header Zone */}
      <div className="p-4 sm:p-5 space-y-3.5 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight text-balance">
              लाइव बाज़ार स्थिति — सोना, चांदी, सेंसेक्स, निफ्टी व क्रूड ऑयल
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>MCX · BSE · NSE</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {snapshot?.fetchedAtIst
                  ? `अंतिम अपडेट: ${snapshot.fetchedAtIst}`
                  : 'लाइव डेटा लोड हो रहा है...'}
              </span>
              {snapshot?.usdInr ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-mono text-slate-600">
                    USD/INR ₹{snapshot.usdInr.toFixed(2)}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleToggleAutoRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={
                autoRefreshEnabled
                  ? 'ऑटो लाइव अपडेट रोकें'
                  : 'ऑटो लाइव अपडेट चालू करें'
              }
            >
              {autoRefreshEnabled ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>ऑटो-लाइव चालू</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>ऑटो-लाइव रुका</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>{refreshing ? 'अपडेट हो रहा है...' : 'रिफ्रेश'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Segmented Filter Control */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div
            role="tablist"
            aria-label="बाज़ार श्रेणी फ़िल्टर"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
          >
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === tab.id}
                onClick={() => handleFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate-500">
            प्रत्येक 15 सेकंड में स्वतः लाइव अपडेट
          </span>
        </div>
      </div>

      {/* Loading Skeleton (Exact Geometry Match) */}
      {loading && instruments.length === 0 ? (
        <div className="divide-y divide-slate-200">
          <div className="p-4 sm:p-5 space-y-3 animate-pulse">
            <div className="h-5 w-56 bg-slate-100 rounded" />
            <div className="h-52 w-full bg-slate-100 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 bg-slate-200 gap-px">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white p-4 sm:p-5 space-y-3 animate-pulse">
                <div className="h-3.5 w-28 bg-slate-100 rounded" />
                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-7 w-32 bg-slate-100 rounded" />
                    <div className="h-4 w-24 bg-slate-100 rounded" />
                  </div>
                  <div className="h-10 w-24 bg-slate-100 rounded" />
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full" />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="h-5 bg-slate-100 rounded" />
                  <div className="h-5 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : errorMsg && instruments.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">{errorMsg}</p>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>पुनः प्रयास करें</span>
          </button>
        </div>
      ) : (
        <>
          {/* Interactive Recharts Live Visualization Panel */}
          {selectedInstrument && (
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/40 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {/* Quick Instrument Chart Switcher */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full">
                  {instruments.map((inst) => {
                    const active =
                      chartViewMode === 'INTRADAY' &&
                      selectedInstrument.id === inst.id;
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => handleSelectInstrument(inst.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {inst.nameHi}
                      </button>
                    );
                  })}
                </div>

                {/* Chart Mode Toggle: Intraday Area vs % Comparison Bar */}
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/75 rounded-lg self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setChartViewMode('INTRADAY')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      chartViewMode === 'INTRADAY'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" />
                    <span>इंट्राडे ग्राफ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartViewMode('COMPARE')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      chartViewMode === 'COMPARE'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                    <span>तुलना (% बदलाव)</span>
                  </button>
                </div>
              </div>

              {chartViewMode === 'INTRADAY' ? (
                <MemoDetailedMarketChart instrument={selectedInstrument} />
              ) : (
                <MemoComparisonBarChart
                  instruments={instruments}
                  onSelectInstrument={handleSelectInstrument}
                />
              )}
            </div>
          )}

          {/* Hairline-Divided Financial Grid (Each Card Independently Memoized) */}
          <div
            className={`grid bg-slate-200 gap-px ${
              filteredInstruments.length === 1
                ? 'grid-cols-1'
                : filteredInstruments.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {filteredInstruments.map((inst) => (
              <MemoMarketInstrumentCard
                key={inst.id}
                instrument={inst}
                isSelected={
                  chartViewMode === 'INTRADAY' &&
                  selectedInstrument?.id === inst.id
                }
                tickDir={tickDirections[inst.id] || null}
                onSelect={handleSelectInstrument}
              />
            ))}
          </div>
        </>
      )}

      {/* Quiet Footer Note */}
      <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500">
        <span>
          स्रोत: भारतीय एक्सचेंज लाइव फीड (MCX, BSE, NSE) · किसी भी कार्ड पर क्लिक कर उसका लाइव ग्राफ देखें।
        </span>
        {snapshot?.stale && (
          <span className="text-amber-700 font-semibold shrink-0">
            अंतिम उपलब्ध लाइव भाव प्रदर्शित · पुनः सिंक जारी
          </span>
        )}
      </div>
    </section>
  );
};

export const LiveMarketRatesSection = React.memo(LiveMarketRatesSectionBase);
LiveMarketRatesSection.displayName = 'LiveMarketRatesSection';
