import { MONTH_NAMES } from "./calendarUtils.js";
import { slugifyName } from "./downloadReminderCard.js";
import { getTimingLabel } from "./wishTemplates.js";

export function formatShortReceiptDate(month, day) {
  const shortMonth = (MONTH_NAMES[(month || 1) - 1] || "JAN")
    .slice(0, 3)
    .toUpperCase();
  return `${shortMonth} ${String(day || 1).padStart(2, "0")}`;
}

export function getReceiptChannelLabel(channel) {
  if (channel === "whatsapp") return "WhatsApp";
  if (channel === "both") return "Email & WhatsApp";
  return "Email";
}

export function getReceiptRecipient(reminder) {
  if (!reminder) return "—";
  const parts = [];
  if (reminder.recipient_email) parts.push(reminder.recipient_email);
  if (reminder.recipient_whatsapp) parts.push(reminder.recipient_whatsapp);
  return parts.join(" · ") || "—";
}

export function getReceiptTicketId(reminder) {
  const mm = String(reminder?.birth_month || 1).padStart(2, "0");
  const dd = String(reminder?.birth_day || 1).padStart(2, "0");
  const idPart = String(reminder?.id || "001").padStart(4, "0");
  return `ENJOY-${mm}${dd}-${idPart}`;
}

export function getReceiptPlanTag(user) {
  const plan = user?.plan || (user?.is_paid ? "unlimited" : "free");
  if (plan === "basic") return "PLAN: BASIC";
  if (plan === "unlimited") return "PLAN: UNLIMITED";
  return "PLAN: FREE";
}

function formatUtcDisplayDate(rawDate) {
  if (!rawDate) return "—";
  const normalized =
    typeof rawDate === "string" && !rawDate.includes("T")
      ? `${rawDate.replace(" ", "T")}Z`
      : rawDate;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getDaysUntilBirthday(month, day) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMonth = Math.min(12, Math.max(1, Number(month) || 1));
  const targetDay = Math.min(31, Math.max(1, Number(day) || 1));

  const buildValidDate = (year) => {
    const dt = new Date(year, targetMonth - 1, targetDay);
    if (dt.getMonth() === targetMonth - 1 && dt.getDate() === targetDay) {
      return dt;
    }
    return null;
  };

  let year = today.getFullYear();
  let target = buildValidDate(year);
  while (!target || target < today) {
    year += 1;
    target = buildValidDate(year);
    if (year - today.getFullYear() > 8) break;
  }

  if (!target) return 0;
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function formatPassCountdown(month, day, repeatYearly = true) {
  const days = getDaysUntilBirthday(month, day);
  let whenLabel;
  if (days === 0) {
    whenLabel = "TODAY!";
  } else if (days === 1) {
    whenLabel = "TOMORROW!";
  } else {
    whenLabel = `IN ${days} DAYS`;
  }
  const repeatSuffix = repeatYearly ? "REPEATS YEARLY" : "ONE-TIME ALERT";
  return `${whenLabel} · ${repeatSuffix}`;
}

/** Birthday Pass document model consumed 1:1 by ThermalReceipt and PNG renderer. */
export function buildReceiptPassData(reminder, user) {
  const friendName = reminder?.friend_name || "Friend";
  const repeatYearly = reminder?.repeat_yearly !== false;
  const ticketCode = getReceiptTicketId(reminder);

  return {
    headerTitle: "ENJOY · BIRTHDAY PASS",
    headerSubtitle: "OFFICIAL MEMORY TICKET",
    heroValue: formatShortReceiptDate(
      reminder?.birth_month,
      reminder?.birth_day
    ),
    heroSublabel: formatPassCountdown(
      reminder?.birth_month,
      reminder?.birth_day,
      repeatYearly
    ),
    rows: [
      { label: "BIRTHDAY OF", value: friendName },
      { label: "RELATION", value: reminder?.relationship || "Best Friend" },
      { label: "ALERT VIA", value: getReceiptChannelLabel(reminder?.channel) },
      { label: "NOTIFY", value: getReceiptRecipient(reminder), breakAll: true },
      { label: "TIMING", value: getTimingLabel(reminder?.timing) },
      { label: "REPEAT", value: repeatYearly ? "Every Year" : "One Time" },
    ],
    noteLabel: "YOUR WISH NOTE",
    noteText:
      (reminder?.message || "").trim() || `Happy Birthday ${friendName}! 🎂`,
    statusLabel: "PASS STATUS",
    statusValue: "LOCKED IN ✓",
    footerLine: "GOOD FRIENDS DON'T FORGET",
    barcodeSeed: ticketCode,
    metaLeft: `PASS #${ticketCode}`,
    metaPill: getReceiptPlanTag(user),
    deliveryNote: "DELIVERED 12:00 AM - 12:00 PM",
    filename: `enjoy-birthday-receipt-${slugifyName(friendName)}.png`,
  };
}

/** Billing Invoice document model matching the Birthday Pass thermal format 1:1. */
export function buildInvoicePrintData(payment, user, billingAccount) {
  const invoiceId = payment?.invoice_id || "INV-2027-0001";
  const planName = payment?.plan_name || "Birthday Plan";
  const amountUsd = Number(payment?.amount_usd || 0).toFixed(2);
  const currency = String(payment?.currency || "USD").toUpperCase();
  const statusText = String(payment?.status || "PAID").toUpperCase();
  const isFree = payment?.plan_id === "free";

  return {
    headerTitle: "ENJOY · PAYMENT INVOICE",
    headerSubtitle: "OFFICIAL BILLING STATEMENT",
    heroValue: `$${amountUsd}`,
    heroSublabel: `${invoiceId} · ${isFree ? "FREE TIER" : "YEARLY SUBSCRIPTION"}`,
    rows: [
      {
        label: "BILLED TO",
        value: billingAccount?.username || user?.username || "Member",
      },
      {
        label: "EMAIL",
        value: billingAccount?.email || user?.email || "—",
        breakAll: true,
      },
      { label: "PLAN", value: planName },
      {
        label: "BILLING DATE",
        value: formatUtcDisplayDate(
          payment?.created_at || payment?.period_start
        ),
      },
      {
        label: "VALID UNTIL",
        value:
          isFree || !payment?.period_end
            ? "No Expiry"
            : formatUtcDisplayDate(payment.period_end),
      },
      { label: "METHOD", value: payment?.payment_method || "Demo / Test" },
    ],
    noteLabel: "BILLING SUMMARY",
    noteText: isFree
      ? `Invoice ${invoiceId} · Free Tier birthday reminder allocation.`
      : `Invoice ${invoiceId} · Annual Birthday Reminder subscription (${planName}).`,
    statusLabel: "PAYMENT STATUS",
    statusValue: statusText === "PAID" ? "PAID ✓" : statusText,
    footerLine: "THANK YOU FOR SUBSCRIBING!",
    barcodeSeed: invoiceId,
    metaLeft: `INVOICE #${invoiceId}`,
    metaPill: `${currency} ANNUAL`,
    deliveryNote: "ALL PLANS ARE BILLED ONCE PER YEAR IN USD",
    filename: `enjoy-invoice-${slugifyName(invoiceId)}.png`,
  };
}

export function buildThermalDocument(
  payload,
  user,
  mode = "pass",
  billingAccount = null
) {
  return mode === "invoice"
    ? buildInvoicePrintData(payload, user, billingAccount)
    : buildReceiptPassData(payload, user);
}

/** Deterministic barcode bar widths derived from code seed so SVG & Canvas match cleanly. */
export function generateBarcodePattern(seedValue) {
  const seed = String(seedValue || "ENJOY-0101-0001");
  const bars = [];
  let x = 0;
  for (let i = 0; i < 48; i += 1) {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    const w = (code % 3) + 1;
    const gap = ((code >> 2) % 2) + 1.5;
    bars.push({ x, w });
    x += w + gap;
  }
  return { bars, totalWidth: x };
}

function splitLongToken(ctx, token, maxWidth) {
  const chunks = [];
  let current = "";
  for (const ch of token) {
    const next = current + ch;
    if (ctx.measureText(next).width <= maxWidth || !current) {
      current = next;
    } else {
      chunks.push(current);
      current = ch;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const rawTokens = String(text || "").split(/\s+/).filter(Boolean);
  if (!rawTokens.length) return ["—"];

  const tokens = rawTokens.flatMap((token) =>
    ctx.measureText(token).width > maxWidth
      ? splitLongToken(ctx, token, maxWidth)
      : [token]
  );

  const lines = [];
  let current = tokens[0];
  let index = 1;

  while (index < tokens.length) {
    const next = `${current} ${tokens[index]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
      index += 1;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = tokens.slice(index).join(" ");
        break;
      }
      current = tokens[index];
      index += 1;
    }
  }

  let finalLine = current;
  while (ctx.measureText(finalLine).width > maxWidth && finalLine.length > 3) {
    finalLine = `${finalLine.slice(0, -4)}...`;
  }
  lines.push(finalLine);

  return lines.slice(0, maxLines);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawJaggedPaper(ctx, x, y, w, h, toothW = 14, toothH = 9) {
  const teeth = Math.max(8, Math.floor(w / toothW));
  const step = w / teeth;

  ctx.beginPath();
  ctx.moveTo(x, y);
  // Top jagged sawtooth edge
  for (let i = 0; i < teeth; i += 1) {
    ctx.lineTo(x + (i + 0.5) * step, y + toothH);
    ctx.lineTo(x + (i + 1) * step, y);
  }
  // Right edge
  ctx.lineTo(x + w, y + h);
  // Bottom jagged sawtooth edge (right to left)
  for (let i = teeth; i > 0; i -= 1) {
    ctx.lineTo(x + (i - 0.5) * step, y + h - toothH);
    ctx.lineTo(x + (i - 1) * step, y + h);
  }
  ctx.closePath();
}

export async function downloadReceiptPng(payload, user, options = {}) {
  if (!payload) return;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts if font loading fails.
    }
  }

  const { mode = "pass", billingAccount = null } = options;
  const doc = buildThermalDocument(payload, user, mode, billingAccount);

  const scale = 2;
  const canvasW = 520;
  const paperW = 420;
  const paperX = (canvasW - paperW) / 2;
  const paperY = 42;
  const padX = paperX + 28;
  const rightX = paperX + paperW - 28;
  const innerW = paperW - 56;
  const centerX = paperX + paperW / 2;

  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return;

  probe.font = '700 12px "Courier New", ui-monospace, monospace';
  const preparedRows = doc.rows.map((row) => ({
    label: row.label,
    lines: wrapTextLines(probe, row.value, 224, 2),
  }));

  probe.font = '500 12.5px "Courier New", ui-monospace, monospace';
  const noteLines = wrapTextLines(probe, doc.noteText, innerW - 24, 5);
  const noteBoxH = 24 + noteLines.length * 19;

  const rowStep = 24;
  const extraWrapH = preparedRows.reduce(
    (sum, r) => sum + (r.lines.length - 1) * 17,
    0
  );
  const rowsBlockH = preparedRows.length * rowStep + extraWrapH;

  // Last baseline lands at +503 + noteBoxH + extraWrapH; +27 leaves 18px above 9px sawtooth peaks
  const paperH = 386 + rowsBlockH + noteBoxH;
  const canvasH = paperH + 84;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW * scale;
  canvas.height = canvasH * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Soft cream backdrop matching #f8f6f3
  ctx.fillStyle = "#f8f6f3";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Paper shadow & jagged thermal sheet
  ctx.save();
  ctx.shadowColor = "rgba(10, 10, 10, 0.14)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawJaggedPaper(ctx, paperX, paperY, paperW, paperH);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  drawJaggedPaper(ctx, paperX, paperY, paperW, paperH);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(10, 10, 10, 0.12)";
  ctx.stroke();

  let curY = paperY + 42;

  // Mini BR badge + Header
  ctx.fillStyle = "#e5392d";
  ctx.beginPath();
  ctx.arc(padX + 14, curY - 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '800 10.5px "Montserrat", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("BR", padX + 14, curY);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0A0A0A";
  ctx.font = '800 13px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.headerTitle, padX + 38, curY - 6);
  ctx.fillStyle = "#737373";
  ctx.font = '700 9.5px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.headerSubtitle, padX + 38, curY + 9);

  curY += 26;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(10, 10, 10, 0.18)";
  ctx.beginPath();
  ctx.moveTo(padX, curY);
  ctx.lineTo(rightX, curY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Big Hero Value + Sublabel
  curY += 56;
  ctx.fillStyle = "#0A0A0A";
  ctx.font = '400 46px "Anton", "Courier New", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(doc.heroValue, padX, curY);

  curY += 20;
  ctx.fillStyle = "#e5392d";
  ctx.font = '700 10.5px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.heroSublabel, padX, curY);

  curY += 20;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(padX, curY);
  ctx.lineTo(rightX, curY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Clean Itemized Rows (identical baseline for left label & right value)
  curY += 26;
  ctx.textBaseline = "alphabetic";
  for (const row of preparedRows) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#666666";
    ctx.font = '700 11.5px "Courier New", ui-monospace, monospace';
    ctx.fillText(row.label, padX, curY);

    ctx.textAlign = "right";
    ctx.fillStyle = "#0A0A0A";
    ctx.font = '700 12px "Courier New", ui-monospace, monospace';
    row.lines.forEach((line, idx) => {
      ctx.fillText(line, rightX, curY + idx * 17);
    });

    curY += rowStep + (row.lines.length - 1) * 17;
  }

  // Note Box
  curY += 4;
  ctx.textAlign = "left";
  ctx.fillStyle = "#666666";
  ctx.font = '700 10.5px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.noteLabel, padX, curY);

  curY += 10;
  drawRoundedRect(ctx, padX, curY, innerW, noteBoxH, 8);
  ctx.fillStyle = "#FAF7F4";
  ctx.fill();
  ctx.strokeStyle = "rgba(10, 10, 10, 0.1)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#1F1F1F";
  ctx.font = '500 12.5px "Courier New", ui-monospace, monospace';
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, padX + 12, curY + 21 + idx * 19);
  });
  curY += noteBoxH + 16;

  // Bottom Summary Status Row
  ctx.strokeStyle = "rgba(10, 10, 10, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, curY);
  ctx.lineTo(rightX, curY);
  ctx.stroke();

  curY += 26;
  ctx.fillStyle = "#0A0A0A";
  ctx.font = '800 13px "Courier New", ui-monospace, monospace';
  ctx.textAlign = "left";
  ctx.fillText(doc.statusLabel, padX, curY);
  ctx.textAlign = "right";
  ctx.fillStyle = "#e5392d";
  ctx.fillText(doc.statusValue, rightX, curY);

  // Footer + Barcode + Meta ID & Pill Tag
  curY += 32;
  ctx.textAlign = "center";
  ctx.fillStyle = "#0A0A0A";
  ctx.font = '800 11.5px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.footerLine, centerX, curY);

  curY += 12;
  const { bars, totalWidth } = generateBarcodePattern(doc.barcodeSeed);
  const barcodeW = paperW - 96;
  const scaleX = barcodeW / totalWidth;
  const barcodeX = paperX + (paperW - barcodeW) / 2;
  ctx.fillStyle = "#0A0A0A";
  for (const bar of bars) {
    ctx.fillRect(barcodeX + bar.x * scaleX, curY, bar.w * scaleX, 36);
  }

  curY += 54;
  ctx.font = '700 10px "Courier New", ui-monospace, monospace';
  const idW = ctx.measureText(doc.metaLeft).width;
  ctx.font = '800 8.5px "Courier New", ui-monospace, monospace';
  const tagTextW = ctx.measureText(doc.metaPill).width;
  const tagPillW = tagTextW + 14;
  const totalMetaW = idW + 8 + tagPillW;
  const metaStartX = centerX - totalMetaW / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#525252";
  ctx.font = '700 10px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.metaLeft, metaStartX, curY);

  drawRoundedRect(ctx, metaStartX + idW + 8, curY - 11, tagPillW, 15, 7.5);
  ctx.fillStyle = "#FAF7F4";
  ctx.fill();
  ctx.strokeStyle = "rgba(10, 10, 10, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#0A0A0A";
  ctx.font = '800 8.5px "Courier New", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.fillText(doc.metaPill, metaStartX + idW + 8 + tagPillW / 2, curY - 0.5);

  curY += 15;
  ctx.textAlign = "center";
  ctx.fillStyle = "#999999";
  ctx.font = '600 9px "Courier New", ui-monospace, monospace';
  ctx.fillText(doc.deliveryNote, centerX, curY);

  await new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}
