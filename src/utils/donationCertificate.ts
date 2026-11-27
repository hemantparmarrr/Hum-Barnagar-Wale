import { DonationTransaction } from '../types';

export interface DonationCertificateInput {
  receiptNumber: string;
  donorName: string;
  donorMobile?: string;
  amount: number;
  campaignTitle: string;
  transactionRef?: string;
  createdAt?: string;
  organizationName?: string;
  isAnonymous?: boolean;
}

export function transactionToCertificateInput(
  tx: DonationTransaction,
  organizationName?: string
): DonationCertificateInput {
  const cleanRef =
    tx.gatewayPaymentId && !String(tx.gatewayPaymentId).startsWith('upi_')
      ? tx.gatewayPaymentId
      : undefined;
  return {
    receiptNumber: tx.receiptNumber,
    donorName: tx.isAnonymous ? 'सम्माननीय सहयोगी नागरिक' : tx.donorName || 'सहयोगी नागरिक',
    donorMobile: tx.donorMobile || undefined,
    amount: Number(tx.amount || 0),
    campaignTitle: tx.campaignTitle || 'बड़नगर जनसहयोग कोष',
    transactionRef: cleanRef,
    createdAt: tx.createdAt,
    organizationName: organizationName || 'बड़नगर वाले सामाजिक संस्था',
    isAnonymous: tx.isAnonymous,
  };
}

function loadEmblemImage(src: string): Promise<HTMLImageElement | null> {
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

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(0, 0);
  ctx.lineTo(48, 0);
  ctx.stroke();

  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 36);
  ctx.lineTo(12, 12);
  ctx.lineTo(36, 12);
  ctx.stroke();

  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(12, 12, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrapCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, maxLines).forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * lineHeight);
  });
  return startY + Math.min(lines.length, maxLines) * lineHeight;
}

/**
 * Renders a high-resolution (1600x1130 A4 Landscape) official Donation Certificate
 * onto an offscreen canvas with full Devanagari + English support.
 */
export async function renderDonationCertificateCanvas(
  input: DonationCertificateInput
): Promise<HTMLCanvasElement> {
  const W = 1600;
  const H = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const orgName = (input.organizationName || 'बड़नगर वाले सामाजिक संस्था').trim();
  const displayDonor = (input.donorName || 'सम्माननीय सहयोगी नागरिक').trim();
  const displayCampaign = (input.campaignTitle || 'बड़नगर जनसहयोग कोष').trim();
  const formattedAmount = `₹ ${Number(input.amount || 0).toLocaleString('en-IN')}/-`;
  const formattedDate = new Date(input.createdAt || Date.now()).toLocaleDateString('hi-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // 1. Warm Ivory Parchment Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#fffdf7');
  bgGrad.addColorStop(0.5, '#ffffff');
  bgGrad.addColorStop(1, '#fef9ee');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top & bottom royal accent bands inside border
  const topBand = ctx.createLinearGradient(56, 56, W - 56, 56);
  topBand.addColorStop(0, '#1e3a8a');
  topBand.addColorStop(0.5, '#1d4ed8');
  topBand.addColorStop(1, '#065f46');
  ctx.fillStyle = topBand;
  ctx.fillRect(56, 56, W - 112, 16);
  ctx.fillRect(56, H - 72, W - 112, 16);

  // 2. Ceremonial Double Borders
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // Corner Flourishes
  drawCornerOrnament(ctx, 74, 86, 1, 1);
  drawCornerOrnament(ctx, W - 74, 86, -1, 1);
  drawCornerOrnament(ctx, 74, H - 86, 1, -1);
  drawCornerOrnament(ctx, W - 74, H - 86, -1, -1);

  // 3. Soft Center Watermark Circle
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2 + 20, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '900 48px "Mukta", sans-serif';
  ctx.fillStyle = '#1e3a8a';
  ctx.textAlign = 'center';
  ctx.fillText('हम बड़नगर वाले', W / 2, H / 2 + 34);
  ctx.restore();

  // 4. Organization Emblem & Header
  const emblem = await loadEmblemImage('/emblem-256.png');
  if (emblem) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, 152, 54, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(emblem, W / 2 - 54, 98, 108, 108);
    ctx.restore();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, 152, 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '900 40px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`हम बड़नगर वाले • ${orgName}`, W / 2, emblem ? 250 : 185);

  ctx.fillStyle = '#475569';
  ctx.font = '700 20px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('बड़नगर, जिला उज्जैन (मध्य प्रदेश) • "अपना बड़नगर, अपना परिवार — सेवा, सहयोग और समाधान"', W / 2, emblem ? 286 : 222);

  // 5. Gold Ribbon Banner for Certificate Title
  const ribbonY = emblem ? 314 : 254;
  const ribbonW = 1040;
  const ribbonH = 84;
  const ribbonX = (W - ribbonW) / 2;
  const ribbonGrad = ctx.createLinearGradient(ribbonX, ribbonY, ribbonX + ribbonW, ribbonY);
  ribbonGrad.addColorStop(0, '#92400e');
  ribbonGrad.addColorStop(0.5, '#d97706');
  ribbonGrad.addColorStop(1, '#92400e');
  drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 42);
  ctx.fillStyle = ribbonGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('जनसहयोग सम्मान प्रमाण-पत्र  |  DONATION CERTIFICATE', W / 2, ribbonY + 53);

  // 6. Presentation Copy & Donor Name Highlight
  const bodyStartY = ribbonY + 135;
  ctx.fillStyle = '#334155';
  ctx.font = '600 25px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('यह प्रमाणित किया जाता है कि समाजसेवा एवं मानव कल्याण की भावना से प्रेरित होकर', W / 2, bodyStartY);

  // Donor Name
  const nameY = bodyStartY + 76;
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 56px "Mukta", "Plus Jakarta Sans", sans-serif';
  const safeName = displayDonor.length > 34 ? `${displayDonor.slice(0, 34)}...` : displayDonor;
  ctx.fillText(safeName, W / 2, nameY);

  // Gold underline under donor name
  const nameWidth = Math.min(820, Math.max(360, ctx.measureText(safeName).width + 80));
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - nameWidth / 2, nameY + 16);
  ctx.lineTo(W / 2 + nameWidth / 2, nameY + 16);
  ctx.stroke();

  // Amount Pill Box
  const amountBoxY = nameY + 42;
  const amountBoxW = 420;
  const amountBoxH = 74;
  drawRoundedRect(ctx, W / 2 - amountBoxW / 2, amountBoxY, amountBoxW, amountBoxH, 18);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#065f46';
  ctx.font = '900 40px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(formattedAmount, W / 2, amountBoxY + 50);

  // Appreciation Sentence + Campaign
  ctx.fillStyle = '#334155';
  ctx.font = '600 24px "Mukta", "Plus Jakarta Sans", sans-serif';
  const afterMsgY = wrapCenterText(
    ctx,
    `का अमूल्य जनसहयोग "${displayCampaign}" हेतु सहर्ष प्रदान किया है। बड़नगर समाज आपके इस पुनीत योगदान हेतु हृदय से आभारी है।`,
    W / 2,
    amountBoxY + 114,
    1260,
    36,
    2
  );

  // 7. Structured Metadata Strip (Receipt No, Date, Transaction Ref, Verified Status)
  const metaY = Math.max(afterMsgY + 26, 780);
  const metaW = 1320;
  const metaX = (W - metaW) / 2;
  const metaH = 92;
  drawRoundedRect(ctx, metaX, metaY, metaW, metaH, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  const cols = [
    { label: 'प्रमाण-पत्र / रसीद क्र.', value: input.receiptNumber || '—' },
    { label: 'योगदान दिनांक', value: formattedDate },
    { label: 'UPI / UTR संदर्भ क्र.', value: input.transactionRef || 'डिजिटल सत्यापित' },
    { label: 'स्थिति (Status)', value: 'सफल एवं सत्यापित ✓' },
  ];
  const colW = metaW / cols.length;
  cols.forEach((col, i) => {
    const cx = metaX + colW * i + colW / 2;
    if (i > 0) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(metaX + colW * i, metaY + 16);
      ctx.lineTo(metaX + colW * i, metaY + metaH - 16);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '700 17px "Mukta", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(col.label, cx, metaY + 34);

    ctx.fillStyle = i === 3 ? '#047857' : '#0f172a';
    ctx.font = '900 21px "Mukta", "Plus Jakarta Sans", sans-serif';
    const val = col.value.length > 22 ? `${col.value.slice(0, 22)}...` : col.value;
    ctx.fillText(val, cx, metaY + 68);
  });

  // 8. Footer Signatures & Official Gold Seal
  const footerY = metaY + 164;

  // Left: Issued By
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, footerY - 36);
  ctx.lineTo(500, footerY - 36);
  ctx.stroke();

  ctx.fillStyle = '#1e3a8a';
  ctx.font = '800 22px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('संयोजक / कोषाध्यक्ष', 340, footerY - 4);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 17px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(orgName, 340, footerY + 22);

  // Center: Verified Gold Seal
  ctx.save();
  ctx.translate(W / 2, footerY - 14);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#92400e';
  ctx.font = '900 18px "Mukta", sans-serif';
  ctx.fillText('सत्यापित', 0, -4);
  ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('VERIFIED ✓', 0, 18);
  ctx.restore();

  // Right: Digital Portal Authentication
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W - 500, footerY - 36);
  ctx.lineTo(W - 180, footerY - 36);
  ctx.stroke();

  ctx.fillStyle = '#065f46';
  ctx.font = '800 22px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('हम बड़नगर वाले पोर्टल', W - 340, footerY - 4);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 17px "Mukta", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('डिजिटल सत्यापित प्रमाण-पत्र', W - 340, footerY + 22);

  return canvas;
}

export async function renderDonationCertificateDataUrl(
  input: DonationCertificateInput
): Promise<string> {
  const canvas = await renderDonationCertificateCanvas(input);
  return canvas.toDataURL('image/png');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

export async function downloadDonationCertificateImage(
  input: DonationCertificateInput
): Promise<void> {
  const canvas = await renderDonationCertificateCanvas(input);
  const safeId = (input.receiptNumber || 'donation').replace(/[^a-zA-Z0-9_-]/g, '-');
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );
  if (blob) {
    triggerBlobDownload(blob, `Donation-Certificate-${safeId}.png`);
  } else {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `Donation-Certificate-${safeId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export async function downloadDonationCertificatePdf(
  input: DonationCertificateInput
): Promise<void> {
  const canvas = await renderDonationCertificateCanvas(input);
  const W = canvas.width;
  const H = canvas.height;
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const base64Data = jpegDataUrl.split(',')[1] || '';
  const binaryStr = atob(base64Data);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  // Standard A4 Landscape points (842 x 595 pt) matching 1600 x 1130 aspect ratio
  const pageW = 842;
  const pageH = 595;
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

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = bytePos;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = bytePos;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = bytePos;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`
  );

  offsets[4] = bytePos;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5] = bytePos;
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  const xrefOffset = bytePos;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const safeId = (input.receiptNumber || 'donation').replace(/[^a-zA-Z0-9_-]/g, '-');
  const pdfBlob = new Blob(chunks as BlobPart[], { type: 'application/pdf' });
  triggerBlobDownload(pdfBlob, `Donation-Certificate-${safeId}.pdf`);
}
