import QRCode from 'qrcode';
import { TransportTimetableItem } from '../types';

export type MajorRouteKey = 'indore' | 'ujjain' | 'ratlam' | 'dhar' | 'badnawar';

export interface MajorRouteDefinition {
  key: MajorRouteKey;
  name: string;
  label: string;
  outstationLabel: string;
  keywords: string[];
}

export const MAJOR_TRANSPORT_ROUTES: MajorRouteDefinition[] = [
  {
    key: 'indore',
    name: 'इंदौर',
    label: 'इंदौर रूट',
    outstationLabel: 'इंदौर से बड़नगर',
    keywords: ['इंदौर', 'इन्दौर', 'indore'],
  },
  {
    key: 'ujjain',
    name: 'उज्जैन',
    label: 'उज्जैन रूट',
    outstationLabel: 'उज्जैन से बड़नगर',
    keywords: ['उज्जैन', 'ujjain'],
  },
  {
    key: 'ratlam',
    name: 'रतलाम',
    label: 'रतलाम रूट',
    outstationLabel: 'रतलाम से बड़नगर',
    keywords: ['रतलाम', 'ratlam'],
  },
  {
    key: 'dhar',
    name: 'धार',
    label: 'धार रूट',
    outstationLabel: 'धार से बड़नगर',
    keywords: ['धार', 'dhar'],
  },
  {
    key: 'badnawar',
    name: 'बदनावर',
    label: 'बदनावर रूट',
    outstationLabel: 'बदनावर से बड़नगर',
    keywords: ['बदनावर', 'badnawar'],
  },
];

export interface RouteUpdateSummary {
  key: MajorRouteKey;
  name: string;
  label: string;
  outstationLabel: string;
  count: number;
  latestIso: string | null;
  formattedDate: string;
  items: TransportTimetableItem[];
}

export function matchesMajorRoute(
  item: TransportTimetableItem,
  routeKey: MajorRouteKey
): boolean {
  const def = MAJOR_TRANSPORT_ROUTES.find((r) => r.key === routeKey);
  if (!def) return false;
  const haystack = [
    item.originCity || '',
    item.vehicleName || '',
    ...(Array.isArray(item.routeStops) ? item.routeStops : []),
    item.notes || '',
  ]
    .join(' ')
    .toLowerCase();
  return def.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
}

export function formatHindiDate(isoOrDate?: string | number | Date | null): string {
  if (!isoOrDate) return 'ताज़ा अपडेट';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return 'ताज़ा अपडेट';
  try {
    return d.toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
}

export function formatCompactDate(isoOrDate?: string | number | Date | null): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
}

export function formatDownloadTimestampIST(now = new Date()): {
  dateLine: string;
  fileStamp: string;
} {
  try {
    const datePart = now.toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
    const timePart = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
    const istDate = new Date(
      now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const yyyy = istDate.getFullYear();
    const mm = String(istDate.getMonth() + 1).padStart(2, '0');
    const dd = String(istDate.getDate()).padStart(2, '0');
    return {
      dateLine: `${datePart}, ${timePart}`,
      fileStamp: `${dd}-${mm}-${yyyy}`,
    };
  } catch {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return {
      dateLine: `${dd}/${mm}/${yyyy}`,
      fileStamp: `${dd}-${mm}-${yyyy}`,
    };
  }
}

export function getLatestUpdatedIso(items: TransportTimetableItem[]): string | null {
  let latestMs = 0;
  let latestIso: string | null = null;
  for (const item of items) {
    const raw = item.updatedAt || item.createdAt;
    if (!raw) continue;
    const ms = new Date(raw).getTime();
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = raw;
    }
  }
  return latestIso;
}

export function getRouteUpdateSummaries(
  items: TransportTimetableItem[]
): RouteUpdateSummary[] {
  const fallbackIso = getLatestUpdatedIso(items);
  return MAJOR_TRANSPORT_ROUTES.map((route) => {
    const matched = items.filter((it) => matchesMajorRoute(it, route.key));
    const latestIso = getLatestUpdatedIso(matched) || fallbackIso;
    return {
      key: route.key,
      name: route.name,
      label: route.label,
      outstationLabel: route.outstationLabel,
      count: matched.length,
      latestIso,
      formattedDate: latestIso ? formatHindiDate(latestIso) : formatHindiDate(new Date()),
      items: matched,
    };
  });
}

export function getPortalWebsiteUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return origin;
    }
  }
  return 'https://humbarnagarwale.ai.studio';
}

export type TimetableExportSectionKind =
  | 'BUS'
  | 'TRAIN'
  | 'TRAIN_DOWN'
  | 'TRAIN_UP'
  | 'OUTSTATION_BUS';

export interface TimetableExportPayload {
  sectionKind: TimetableExportSectionKind;
  sectionTitle: string;
  sectionSubtitle?: string;
  sectionSharePath: string;
  fileSlug: string;
  items: TransportTimetableItem[];
  lastUpdatedText?: string;
}

interface ExportTableColumn {
  label: string;
  width: number;
  align?: 'left' | 'center';
}

interface ExportTableRow {
  kind: 'GROUP_HEADER' | 'DATA';
  groupTitle?: string;
  cells?: string[];
  accent?: boolean;
}

const PAGE_W = 1240;
const PAGE_H = 1754; // A4 Portrait @ 150 DPI
const MARGIN_X = 48;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 1144px
const FONT_STACK = '"Mukta", "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = window.setTimeout(() => resolve(null), 2000);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

async function generateQrCanvas(text: string, size = 180): Promise<HTMLCanvasElement | null> {
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, text, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
    return qrCanvas;
  } catch {
    return null;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 6
): string[] {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return ['—'];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard break long token (like a URL)
        let piece = '';
        for (const ch of word) {
          if (ctx.measureText(piece + ch).width > maxWidth && piece) {
            lines.push(piece);
            piece = ch;
            if (lines.length >= maxLines) break;
          } else {
            piece += ch;
          }
        }
        current = piece;
      }
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      let trimmed = last;
      while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines[maxLines - 1] = `${trimmed}...`;
    }
  }
  return lines.length > 0 ? lines : ['—'];
}

function buildColumnsAndRows(payload: TimetableExportPayload): {
  columns: ExportTableColumn[];
  rows: ExportTableRow[];
  accentHex: string;
  accentLightHex: string;
  accentBorderHex: string;
} {
  const { sectionKind, items } = payload;

  if (sectionKind === 'TRAIN' || sectionKind === 'TRAIN_DOWN' || sectionKind === 'TRAIN_UP') {
    const columns: ExportTableColumn[] = [
      { label: 'गाड़ी नं.', width: 108, align: 'center' },
      { label: 'ट्रेन का नाम (कहाँ से – कहाँ तक)', width: 280, align: 'left' },
      { label: 'बड़नगर आगमन', width: 112, align: 'center' },
      { label: 'बड़नगर प्रस्थान', width: 112, align: 'center' },
      { label: 'दिन एवं प्रकार', width: 162, align: 'left' },
      { label: 'स्टेशन रूट एवं अपडेट दिनांक', width: 370, align: 'left' },
    ];

    const mapTrainItem = (item: TransportTimetableItem): ExportTableRow => {
      const stopsText = (item.routeStops || []).join(' → ') || '—';
      const upd = formatCompactDate(item.updatedAt || item.createdAt);
      const routeWithDate = `${stopsText}  (अपडेट: ${upd})`;
      const dayAndType = `${item.runningDays || 'प्रतिदिन'} · ${item.serviceType || 'एक्सप्रेस'}`;
      return {
        kind: 'DATA',
        cells: [
          item.trainNumber || '—',
          item.vehicleName || '—',
          item.barnagarArrivalTime || '—',
          item.barnagarTime || item.departureTime || '—',
          dayAndType,
          routeWithDate,
        ],
      };
    };

    const rows: ExportTableRow[] = [];
    if (sectionKind === 'TRAIN') {
      const down = items.filter((t) => t.direction === 'DOWN');
      const up = items.filter((t) => t.direction !== 'DOWN');
      if (down.length > 0) {
        rows.push({
          kind: 'GROUP_HEADER',
          groupTitle: `डाउन गाड़ियाँ — DN TRAINS (इन्दौर / उज्जैन – बड़नगर – रतलाम) • कुल ${down.length} ट्रेनें`,
        });
        down.forEach((t) => rows.push(mapTrainItem(t)));
      }
      if (up.length > 0) {
        rows.push({
          kind: 'GROUP_HEADER',
          groupTitle: `अप गाड़ियाँ — UP TRAINS (रतलाम – बड़नगर – इन्दौर / उज्जैन) • कुल ${up.length} ट्रेनें`,
        });
        up.forEach((t) => rows.push(mapTrainItem(t)));
      }
    } else {
      items.forEach((t) => rows.push(mapTrainItem(t)));
    }

    return {
      columns,
      rows,
      accentHex: '#1e3a8a',
      accentLightHex: '#eff6ff',
      accentBorderHex: '#bfdbfe',
    };
  }

  if (sectionKind === 'OUTSTATION_BUS') {
    const columns: ExportTableColumn[] = [
      { label: 'क्र.', width: 56, align: 'center' },
      { label: 'शहर से', width: 136, align: 'left' },
      { label: 'बाहरी बस का नाम', width: 248, align: 'left' },
      { label: 'प्रस्थान / बड़नगर आगमन', width: 184, align: 'left' },
      { label: 'प्रकार', width: 112, align: 'center' },
      { label: 'स्टॉपेज रूट एवं अपडेट दिनांक', width: 408, align: 'left' },
    ];

    const rows: ExportTableRow[] = items.map((item, idx) => {
      const timeText = item.barnagarTime
        ? `छूटने: ${item.departureTime} | बड़नगर: ${item.barnagarTime}`
        : item.departureTime || '—';
      const stopsText = (item.routeStops || []).join(' → ') || '—';
      const upd = formatCompactDate(item.updatedAt || item.createdAt);
      const nameText = item.notes ? `${item.vehicleName} (${item.notes})` : item.vehicleName;
      return {
        kind: 'DATA',
        cells: [
          String(idx + 1),
          `${item.originCity || 'अन्य शहर'} से`,
          nameText || '—',
          timeText,
          item.serviceType || 'लोकल',
          `${stopsText}  (अपडेट: ${upd})`,
        ],
      };
    });

    return {
      columns,
      rows,
      accentHex: '#047857',
      accentLightHex: '#ecfdf5',
      accentBorderHex: '#a7f3d0',
    };
  }

  // Default: BUS (बड़नगर से चलने वाली बसें)
  const columns: ExportTableColumn[] = [
    { label: 'क्र.', width: 60, align: 'center' },
    { label: 'बस का नाम व विवरण', width: 274, align: 'left' },
    { label: 'प्रस्थान समय', width: 162, align: 'center' },
    { label: 'बस प्रकार', width: 138, align: 'center' },
    { label: 'कहाँ-कहाँ जाती है (रूट व अपडेट दिनांक)', width: 510, align: 'left' },
  ];

  const rows: ExportTableRow[] = items.map((item, idx) => {
    const stopsText = (item.routeStops || []).join(' → ') || '—';
    const upd = formatCompactDate(item.updatedAt || item.createdAt);
    const nameText = item.notes ? `${item.vehicleName} (${item.notes})` : item.vehicleName;
    return {
      kind: 'DATA',
      cells: [
        String(idx + 1),
        nameText || '—',
        item.departureTime || '—',
        item.serviceType || 'लोकल',
        `${stopsText}  (अपडेट: ${upd})`,
      ],
    };
  });

  return {
    columns,
    rows,
    accentHex: '#c2410c',
    accentLightHex: '#fff7ed',
    accentBorderHex: '#fed7aa',
  };
}

function measureRowHeight(
  ctx: CanvasRenderingContext2D,
  row: ExportTableRow,
  columns: ExportTableColumn[]
): { height: number; cellLines: string[][] } {
  if (row.kind === 'GROUP_HEADER') {
    return { height: 42, cellLines: [] };
  }
  ctx.font = `600 18px ${FONT_STACK}`;
  const cellLines: string[][] = [];
  let maxLinesCount = 1;
  (row.cells || []).forEach((val, idx) => {
    const colW = columns[idx]?.width || 140;
    const isBoldCol = idx <= 1;
    ctx.font = `${isBoldCol ? '700' : '600'} 18px ${FONT_STACK}`;
    const lines = wrapTextLines(ctx, val, colW - 22, 5);
    cellLines.push(lines);
    if (lines.length > maxLinesCount) maxLinesCount = lines.length;
  });
  const lineHeight = 25;
  const height = Math.max(46, maxLinesCount * lineHeight + 20);
  return { height, cellLines };
}

/**
 * Draws the official "बड़नगर वाले सामाजिक संस्था" header block requested by the user:
 * 1. बड़नगर वाले सामाजिक संस्था द्वारा जारी + डाउनलोड दिनांक
 * 2. हम बड़नगर वाले को सभी सोशल मीडिया पर फॉलो करें @HumBarnagarWale
 * 3. हम बड़नगर वाले की वेबसाइट की लिंक
 * 4. Right side: संस्था का बार कोड (Scannable QR Code)
 * 5. Below: Selected Section Title, Total Count & Last Updated Date
 */
function drawOfficialBrandHeader(
  ctx: CanvasRenderingContext2D,
  options: {
    emblem: HTMLImageElement | null;
    qrCanvas: HTMLCanvasElement | null;
    downloadDateLine: string;
    websiteUrl: string;
    sectionTitle: string;
    sectionSubtitle?: string;
    itemCount: number;
    lastUpdatedText: string;
    accentHex: string;
    accentLightHex: string;
    accentBorderHex: string;
  }
): number {
  const {
    emblem,
    qrCanvas,
    downloadDateLine,
    websiteUrl,
    sectionTitle,
    sectionSubtitle,
    itemCount,
    lastUpdatedText,
    accentHex,
    accentLightHex,
    accentBorderHex,
  } = options;

  let y = 36;

  // Outer Institutional Brand Card
  const cardH = 266;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, cardH, 18);
  const grad = ctx.createLinearGradient(MARGIN_X, y, MARGIN_X + CONTENT_W, y + cardH);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.6, '#1e3a8a');
  grad.addColorStop(1, '#172554');
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle Gold Top Accent Bar inside header card
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(MARGIN_X + 18, y, CONTENT_W - 36, 5);

  // Right-side QR Code Box ("साइड में संस्था का बार कोड")
  const qrCardW = 210;
  const qrCardH = 226;
  const qrCardX = MARGIN_X + CONTENT_W - qrCardW - 22;
  const qrCardY = y + 20;

  drawRoundedRect(ctx, qrCardX, qrCardY, qrCardW, qrCardH, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (qrCanvas) {
    const qrDrawSize = 156;
    const qrImgX = qrCardX + (qrCardW - qrDrawSize) / 2;
    const qrImgY = qrCardY + 12;
    ctx.drawImage(qrCanvas, qrImgX, qrImgY, qrDrawSize, qrDrawSize);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 15px ${FONT_STACK}`;
  ctx.fillText('संस्था का QR बार कोड', qrCardX + qrCardW / 2, qrCardY + 190);
  ctx.fillStyle = '#047857';
  ctx.font = `700 12.5px ${FONT_STACK}`;
  ctx.fillText('संस्था को दान देकर सहयोग करे', qrCardX + qrCardW / 2, qrCardY + 210, qrCardW - 14);

  // Left-side Official Info Stack (strictly ordered per user prompt)
  const leftStartX = MARGIN_X + 26;
  const emblemSize = emblem ? 68 : 0;
  const textX = emblem ? leftStartX + emblemSize + 18 : leftStartX;
  const textMaxW = qrCardX - textX - 24;

  if (emblem) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(leftStartX + emblemSize / 2, y + 58, emblemSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(emblem, leftStartX, y + 24, emblemSize, emblemSize);
    ctx.restore();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(leftStartX + emblemSize / 2, y + 58, emblemSize / 2 + 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'left';

  // Line 1: बड़नगर वाले सामाजिक संस्था द्वारा जारी
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 31px ${FONT_STACK}`;
  ctx.fillText('बड़नगर वाले सामाजिक संस्था द्वारा जारी', textX, y + 54);

  // Line 2: डाउनलोड का दिनांक
  ctx.fillStyle = '#fde68a';
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText(`डाउनलोड दिनांक: ${downloadDateLine}`, textX, y + 88);

  // Hairline Divider inside Header
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftStartX, y + 112);
  ctx.lineTo(qrCardX - 22, y + 112);
  ctx.stroke();

  // Line 3: हम बड़नगर वाले को सभी सोशल मीडिया पर फॉलो करें @HumBarnagarWale
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 22px ${FONT_STACK}`;
  const socialPrompt = 'हम बड़नगर वाले को सभी सोशल मीडिया पर फॉलो करें: @HumBarnagarWale';
  const socialLines = wrapTextLines(ctx, socialPrompt, qrCardX - leftStartX - 28, 2);
  let infoY = y + 146;
  socialLines.forEach((line) => {
    ctx.fillText(line, leftStartX, infoY);
    infoY += 28;
  });

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.fillText(
    'Facebook  ·  Instagram  ·  YouTube  ·  WhatsApp Channel  ·  X (Twitter)  ·  Threads',
    leftStartX,
    infoY + 2
  );

  // Line 4: हम बड़नगर वाले की वेबसाइट की लिंक
  const webBoxY = y + 206;
  const webBoxW = qrCardX - leftStartX - 26;
  drawRoundedRect(ctx, leftStartX, webBoxY, webBoxW, 40, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,191,36,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = `800 17px ${FONT_STACK}`;
  const webLabel = 'हम बड़नगर वाले वेबसाइट: ';
  ctx.fillText(webLabel, leftStartX + 14, webBoxY + 26);
  const labelW = ctx.measureText(webLabel).width;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 16px "Plus Jakarta Sans", monospace, sans-serif`;
  const clippedUrl =
    websiteUrl.length > 52 ? `${websiteUrl.slice(0, 52)}...` : websiteUrl;
  ctx.fillText(clippedUrl, leftStartX + 14 + labelW, webBoxY + 26, webBoxW - labelW - 24);

  // Avoid unused var warning for textMaxW
  void textMaxW;

  y += cardH + 20;

  // Selected Section Info Strip (STRICTLY ONLY THE CLICKED SECTION)
  const secBannerH = sectionSubtitle ? 96 : 74;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, secBannerH, 14);
  ctx.fillStyle = accentLightHex;
  ctx.fill();
  ctx.strokeStyle = accentBorderHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = accentHex;
  ctx.font = `900 26px ${FONT_STACK}`;
  ctx.fillText(sectionTitle, MARGIN_X + 22, y + 36, CONTENT_W - 340);

  if (sectionSubtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = `600 16px ${FONT_STACK}`;
    ctx.fillText(sectionSubtitle, MARGIN_X + 22, y + 64, CONTENT_W - 44);
  }

  // Right-aligned Section Metadata (Unboxed clean typography)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.fillText(
    `कुल प्रविष्टियाँ: ${itemCount}`,
    MARGIN_X + CONTENT_W - 22,
    y + 34
  );
  ctx.fillStyle = '#475569';
  ctx.font = `700 16px ${FONT_STACK}`;
  ctx.fillText(
    `अपडेट दिनांक: ${lastUpdatedText}`,
    MARGIN_X + CONTENT_W - 22,
    y + (sectionSubtitle ? 82 : 58)
  );
  ctx.textAlign = 'left';

  return y + secBannerH + 18;
}

function drawContinuationHeader(
  ctx: CanvasRenderingContext2D,
  options: {
    sectionTitle: string;
    downloadDateLine: string;
    accentHex: string;
    pageNumber: number;
    totalPages: number;
  }
): number {
  const y = 36;
  const h = 58;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, h, 12);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 20px ${FONT_STACK}`;
  ctx.fillText(
    `बड़नगर वाले सामाजिक संस्था  ·  ${options.sectionTitle}`,
    MARGIN_X + 20,
    y + 36,
    CONTENT_W - 320
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde68a';
  ctx.font = `700 16px ${FONT_STACK}`;
  ctx.fillText(
    `@HumBarnagarWale  ·  पृष्ठ ${options.pageNumber} / ${options.totalPages}`,
    MARGIN_X + CONTENT_W - 20,
    y + 36
  );
  ctx.textAlign = 'left';
  return y + h + 16;
}

function drawTableHeader(
  ctx: CanvasRenderingContext2D,
  columns: ExportTableColumn[],
  startY: number,
  accentHex: string
): number {
  const headerH = 46;
  drawRoundedRect(ctx, MARGIN_X, startY, CONTENT_W, headerH, 8);
  ctx.fillStyle = accentHex;
  ctx.fill();

  let colX = MARGIN_X;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 18px ${FONT_STACK}`;
  columns.forEach((col, i) => {
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(colX, startY + 6);
      ctx.lineTo(colX, startY + headerH - 6);
      ctx.stroke();
    }
    if (col.align === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText(col.label, colX + col.width / 2, startY + 30, col.width - 14);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(col.label, colX + 12, startY + 30, col.width - 20);
    }
    colX += col.width;
  });
  ctx.textAlign = 'left';
  return startY + headerH;
}

function drawTableRow(
  ctx: CanvasRenderingContext2D,
  row: ExportTableRow,
  columns: ExportTableColumn[],
  cellLines: string[][],
  rowY: number,
  rowH: number,
  rowIdxOnPage: number,
  accentHex: string
) {
  if (row.kind === 'GROUP_HEADER') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(MARGIN_X, rowY, CONTENT_W, rowH);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(MARGIN_X, rowY, CONTENT_W, rowH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#78350f';
    ctx.font = `900 19px ${FONT_STACK}`;
    ctx.fillText(row.groupTitle || '', MARGIN_X + 16, rowY + 28, CONTENT_W - 32);
    return;
  }

  ctx.fillStyle = rowIdxOnPage % 2 === 0 ? '#ffffff' : '#f8fafc';
  ctx.fillRect(MARGIN_X, rowY, CONTENT_W, rowH);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(MARGIN_X, rowY, CONTENT_W, rowH);

  let colX = MARGIN_X;
  columns.forEach((col, cIdx) => {
    if (cIdx > 0) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(colX, rowY);
      ctx.lineTo(colX, rowY + rowH);
      ctx.stroke();
    }
    const lines = cellLines[cIdx] || ['—'];
    const isHighlightCol = cIdx === 0 || cIdx === 1;
    ctx.fillStyle = cIdx === 0 ? accentHex : isHighlightCol ? '#0f172a' : '#1e293b';
    ctx.font = `${isHighlightCol ? '700' : '600'} 18px ${FONT_STACK}`;

    const totalTextH = lines.length * 25;
    let textY = rowY + (rowH - totalTextH) / 2 + 19;

    lines.forEach((line) => {
      if (col.align === 'center') {
        ctx.textAlign = 'center';
        ctx.fillText(line, colX + col.width / 2, textY, col.width - 14);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(line, colX + 12, textY, col.width - 20);
      }
      textY += 25;
    });
    colX += col.width;
  });
  ctx.textAlign = 'left';
}

function drawFooterBar(
  ctx: CanvasRenderingContext2D,
  y: number,
  options: {
    websiteUrl: string;
    pageNumber: number;
    totalPages: number;
  }
) {
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(MARGIN_X + CONTENT_W, y);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText(
    'नोट: समय में रेलवे/रोडवेज द्वारा परिवर्तन संभव है। यात्रा से पहले स्टेशन या बस स्टैंड से पुष्टि अवश्य करें।',
    MARGIN_X,
    y + 24,
    CONTENT_W - 220
  );

  ctx.fillStyle = '#1e3a8a';
  ctx.font = `800 15px ${FONT_STACK}`;
  ctx.fillText(
    `बड़नगर वाले सामाजिक संस्था  ·  @HumBarnagarWale  ·  ${options.websiteUrl}`,
    MARGIN_X,
    y + 46,
    CONTENT_W - 220
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 16px ${FONT_STACK}`;
  ctx.fillText(
    `पृष्ठ ${options.pageNumber} / ${options.totalPages}`,
    MARGIN_X + CONTENT_W,
    y + 35
  );
  ctx.textAlign = 'left';
}

async function prepareExportAssets(payload: TimetableExportPayload) {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {}

  const websiteUrl = getPortalWebsiteUrl();
  const qrTargetUrl = `${websiteUrl}${payload.sectionSharePath || '/transport'}`;
  const { dateLine, fileStamp } = formatDownloadTimestampIST(new Date());
  const latestIso = getLatestUpdatedIso(payload.items);
  const lastUpdatedText =
    payload.lastUpdatedText ||
    (latestIso ? formatHindiDate(latestIso) : formatHindiDate(new Date()));

  const [emblem, qrCanvas] = await Promise.all([
    loadImageSafe('/emblem-256.png'),
    generateQrCanvas(qrTargetUrl, 190),
  ]);

  const tableSpec = buildColumnsAndRows(payload);
  return {
    websiteUrl,
    qrTargetUrl,
    downloadDateLine: dateLine,
    fileStamp,
    lastUpdatedText,
    emblem,
    qrCanvas,
    ...tableSpec,
  };
}

/**
 * Renders paginated A4 Portrait Canvas pages for PDF export.
 */
async function renderPaginatedCanvases(
  payload: TimetableExportPayload
): Promise<{ canvases: HTMLCanvasElement[]; fileStamp: string }> {
  const assets = await prepareExportAssets(payload);

  // Measure all rows upfront using a scratch canvas
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = PAGE_W;
  measureCanvas.height = 100;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) throw new Error('Canvas 2D context unavailable');

  const measuredRows = assets.rows.map((row) => ({
    row,
    ...measureRowHeight(mCtx, row, assets.columns),
  }));

  // Paginate rows across A4 Portrait pages
  const footerReserve = 84;
  const page1TableTop = 36 + 266 + 20 + (payload.sectionSubtitle ? 96 : 74) + 18 + 46;
  const nextPageTableTop = 36 + 58 + 16 + 46;

  const pages: Array<typeof measuredRows> = [];
  let currentPage: typeof measuredRows = [];
  let currentY = page1TableTop;

  if (measuredRows.length === 0) {
    pages.push([]);
  } else {
    for (const item of measuredRows) {
      if (currentY + item.height > PAGE_H - footerReserve && currentPage.length > 0) {
        pages.push(currentPage);
        currentPage = [];
        currentY = nextPageTableTop;
      }
      currentPage.push(item);
      currentY += item.height;
    }
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
  }

  const totalPages = pages.length;
  const canvases: HTMLCanvasElement[] = [];

  pages.forEach((pageRows, pageIdx) => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clean white page background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    let y =
      pageIdx === 0
        ? drawOfficialBrandHeader(ctx, {
            emblem: assets.emblem,
            qrCanvas: assets.qrCanvas,
            downloadDateLine: assets.downloadDateLine,
            websiteUrl: assets.websiteUrl,
            sectionTitle: payload.sectionTitle,
            sectionSubtitle: payload.sectionSubtitle,
            itemCount: payload.items.length,
            lastUpdatedText: assets.lastUpdatedText,
            accentHex: assets.accentHex,
            accentLightHex: assets.accentLightHex,
            accentBorderHex: assets.accentBorderHex,
          })
        : drawContinuationHeader(ctx, {
            sectionTitle: payload.sectionTitle,
            downloadDateLine: assets.downloadDateLine,
            accentHex: assets.accentHex,
            pageNumber: pageIdx + 1,
            totalPages,
          });

    y = drawTableHeader(ctx, assets.columns, y, assets.accentHex);

    if (pageRows.length === 0) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(MARGIN_X, y, CONTENT_W, 90);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(MARGIN_X, y, CONTENT_W, 90);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = `700 20px ${FONT_STACK}`;
      ctx.fillText('इस सेक्शन में अभी कोई प्रविष्टि उपलब्ध नहीं है।', PAGE_W / 2, y + 52);
      ctx.textAlign = 'left';
    } else {
      let dataIdx = 0;
      pageRows.forEach((mRow) => {
        drawTableRow(
          ctx,
          mRow.row,
          assets.columns,
          mRow.cellLines,
          y,
          mRow.height,
          dataIdx,
          assets.accentHex
        );
        if (mRow.row.kind === 'DATA') dataIdx += 1;
        y += mRow.height;
      });
    }

    drawFooterBar(ctx, PAGE_H - 70, {
      websiteUrl: assets.websiteUrl,
      pageNumber: pageIdx + 1,
      totalPages,
    });

    canvases.push(canvas);
  });

  return { canvases, fileStamp: assets.fileStamp };
}

/**
 * Renders ONE seamlessly stitched, full-height PNG Canvas for offline phone gallery viewing.
 */
async function renderSingleLongImageCanvas(
  payload: TimetableExportPayload
): Promise<{ canvas: HTMLCanvasElement; fileStamp: string }> {
  const assets = await prepareExportAssets(payload);

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = PAGE_W;
  measureCanvas.height = 100;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) throw new Error('Canvas 2D context unavailable');

  const measuredRows = assets.rows.map((row) => ({
    row,
    ...measureRowHeight(mCtx, row, assets.columns),
  }));

  const topHeaderEst = 36 + 266 + 20 + (payload.sectionSubtitle ? 96 : 74) + 18 + 46;
  const rowsTotalH =
    measuredRows.length > 0
      ? measuredRows.reduce((sum, r) => sum + r.height, 0)
      : 90;
  const footerH = 96;
  // Cap height safely so mobile browsers never fail canvas allocation
  const MAX_SAFE_HEIGHT = 11500;
  const totalH = Math.min(MAX_SAFE_HEIGHT, Math.max(920, topHeaderEst + rowsTotalH + footerH));

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE_W, totalH);

  let y = drawOfficialBrandHeader(ctx, {
    emblem: assets.emblem,
    qrCanvas: assets.qrCanvas,
    downloadDateLine: assets.downloadDateLine,
    websiteUrl: assets.websiteUrl,
    sectionTitle: payload.sectionTitle,
    sectionSubtitle: payload.sectionSubtitle,
    itemCount: payload.items.length,
    lastUpdatedText: assets.lastUpdatedText,
    accentHex: assets.accentHex,
    accentLightHex: assets.accentLightHex,
    accentBorderHex: assets.accentBorderHex,
  });

  y = drawTableHeader(ctx, assets.columns, y, assets.accentHex);

  if (measuredRows.length === 0) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 90);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, 90);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.fillText('इस सेक्शन में अभी कोई प्रविष्टि उपलब्ध नहीं है।', PAGE_W / 2, y + 52);
    ctx.textAlign = 'left';
  } else {
    let dataIdx = 0;
    for (const mRow of measuredRows) {
      if (y + mRow.height > totalH - footerH) break;
      drawTableRow(
        ctx,
        mRow.row,
        assets.columns,
        mRow.cellLines,
        y,
        mRow.height,
        dataIdx,
        assets.accentHex
      );
      if (mRow.row.kind === 'DATA') dataIdx += 1;
      y += mRow.height;
    }
  }

  drawFooterBar(ctx, totalH - 72, {
    websiteUrl: assets.websiteUrl,
    pageNumber: 1,
    totalPages: 1,
  });

  return { canvas, fileStamp: assets.fileStamp };
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 6000);
}

function sanitizeFileSlug(slug: string): string {
  return (slug || 'timetable')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'timetable';
}

/**
 * Encodes an array of Canvas pages into a valid multi-page A4 Portrait PDF-1.4 binary Blob.
 */
function encodeCanvasesToMultiPagePdfBlob(canvases: HTMLCanvasElement[]): Blob {
  const pageW = 595; // A4 Portrait width in pt
  const pageH = 842; // A4 Portrait height in pt
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const pushStr = (s: string) => {
    const arr = encoder.encode(s);
    chunks.push(arr);
    bytePos += arr.length;
  };
  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    bytePos += arr.length;
  };

  const pageCount = canvases.length;
  // Object IDs:
  // 1 = Catalog
  // 2 = Pages
  // For page index i (0..pageCount-1):
  //   pageObjId    = 3 + i * 3
  //   imageObjId   = 4 + i * 3
  //   contentObjId = 5 + i * 3
  const pageObjIds: number[] = [];
  for (let i = 0; i < pageCount; i++) {
    pageObjIds.push(3 + i * 3);
  }
  const totalObjs = 2 + pageCount * 3;

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = bytePos;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = bytePos;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
  );

  canvases.forEach((canvas, idx) => {
    const pageObjId = 3 + idx * 3;
    const imageObjId = 4 + idx * 3;
    const contentObjId = 5 + idx * 3;

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.93);
    const base64Data = jpegDataUrl.split(',')[1] || '';
    const binaryStr = atob(base64Data);
    const jpegBytes = new Uint8Array(binaryStr.length);
    for (let j = 0; j < binaryStr.length; j++) {
      jpegBytes[j] = binaryStr.charCodeAt(j);
    }

    offsets[pageObjId] = bytePos;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im${idx} ${imageObjId} 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    offsets[imageObjId] = bytePos;
    pushStr(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im${idx} Do\nQ\n`;
    offsets[contentObjId] = bytePos;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );
  });

  const xrefOffset = bytePos;
  pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let objId = 1; objId <= totalObjs; objId++) {
    pushStr(`${String(offsets[objId]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

export async function downloadTimetableAsPdf(
  payload: TimetableExportPayload
): Promise<void> {
  const { canvases, fileStamp } = await renderPaginatedCanvases(payload);
  const pdfBlob = encodeCanvasesToMultiPagePdfBlob(canvases);
  const safeSlug = sanitizeFileSlug(payload.fileSlug);
  triggerBlobDownload(pdfBlob, `HumBarnagarWale-${safeSlug}-${fileStamp}.pdf`);
}

export async function downloadTimetableAsImage(
  payload: TimetableExportPayload
): Promise<void> {
  const { canvas, fileStamp } = await renderSingleLongImageCanvas(payload);
  const safeSlug = sanitizeFileSlug(payload.fileSlug);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.96)
  );
  if (blob) {
    triggerBlobDownload(blob, `HumBarnagarWale-${safeSlug}-${fileStamp}.png`);
  } else {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `HumBarnagarWale-${safeSlug}-${fileStamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
