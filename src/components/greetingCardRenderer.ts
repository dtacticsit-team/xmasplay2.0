import { Language, TRANSLATIONS } from '../i18n/translations';

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 1493; // Matches 1376x1712 illustration aspect ratio cleanly

const TAMIL_RE = /[\u0B80-\u0BFF]/;

export interface GreetingCardData {
  lang: Language;
  toName: string;
  fromName: string;
  message: string;
}

let cachedBgPromise: Promise<HTMLImageElement | null> | null = null;

export function loadCardBackground(): Promise<HTMLImageElement | null> {
  if (cachedBgPromise) return cachedBgPromise;
  cachedBgPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = './images/christmas-card-scene.jpg';
  });
  return cachedBgPromise;
}

/**
 * Returns the generous inner horizontal safe width for text at a given Y
 * inside the central parchment oval of christmas-card-scene.jpg (1200x1493),
 * keeping clear of the waving elf hand (lower-left) and workshop roof (lower-right).
 */
function safeOvalWidthAtY(y: number): number {
  if (y < 460) return 380;
  if (y < 510) return 470;
  if (y < 580) return 550;
  if (y < 690) return 575;
  if (y < 760) return 530;
  if (y < 815) return 465;
  if (y < 875) return 410;
  if (y < 935) return 375;
  return 340;
}

function wrapTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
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
          // Very long single unbroken token — trim cleanly by grapheme-safe chunks
          let chunk = '';
          const chars = Array.from(word);
          for (const ch of chars) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function drawFittedSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  makeFont: (size: number) => string
) {
  let size = baseSize;
  ctx.font = makeFont(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1.5;
    ctx.font = makeFont(size);
  }
  ctx.fillText(text, cx, y, maxWidth);
}

export function renderGreetingCard(
  canvas: HTMLCanvasElement,
  data: GreetingCardData,
  bgImage: HTMLImageElement | null
) {
  if (canvas.width !== CARD_WIDTH || canvas.height !== CARD_HEIGHT) {
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { lang } = data;
  const isTa = lang === 'ta';
  const tf = TRANSLATIONS[lang].finale;

  const toText = (data.toName.trim() || tf.defaultTo).slice(0, 48);
  const fromText = (data.fromName.trim() || tf.defaultFrom).slice(0, 48);
  const msgText = (data.message.trim() || tf.defaultMessage).slice(0, 260);

  // 1. Draw painterly background scene
  if (bgImage && bgImage.naturalWidth > 0) {
    const imgRatio = bgImage.naturalWidth / bgImage.naturalHeight;
    const dstRatio = CARD_WIDTH / CARD_HEIGHT;
    let dw = CARD_WIDTH;
    let dh = CARD_HEIGHT;
    let dx = 0;
    let dy = 0;
    if (dstRatio > imgRatio) {
      dh = CARD_WIDTH / imgRatio;
      dy = (CARD_HEIGHT - dh) * 0.5;
    } else {
      dw = CARD_HEIGHT * imgRatio;
      dx = (CARD_WIDTH - dw) * 0.5;
    }
    ctx.drawImage(bgImage, dx, dy, dw, dh);
  } else {
    // Graceful heirloom fallback if artwork hasn't finished decoding yet
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
    bgGrad.addColorStop(0, '#0a1c2e');
    bgGrad.addColorStop(0.5, '#12312a');
    bgGrad.addColorStop(1, '#0c1f1a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    ctx.beginPath();
    ctx.ellipse(CARD_WIDTH * 0.5, CARD_HEIGHT * 0.48, 390, 340, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f5ead0';
    ctx.fill();
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // 2. Soft warm inner-oval illumination for crisp ink readability while preserving filigree
  const cx = CARD_WIDTH * 0.495;
  const ovalGlow = ctx.createRadialGradient(cx, 710, 80, cx, 710, 355);
  ovalGlow.addColorStop(0, 'rgba(255, 249, 232, 0.42)');
  ovalGlow.addColorStop(0.72, 'rgba(252, 241, 212, 0.22)');
  ovalGlow.addColorStop(1, 'rgba(252, 241, 212, 0)');
  ctx.fillStyle = ovalGlow;
  ctx.fillRect(160, 380, 880, 680);

  // 3. Delicate magical golden starlight sparkles in the upper aurora sky
  const sparkles = [
    { x: 196, y: 120, r: 4.5 },
    { x: 325, y: 205, r: 3.5 },
    { x: 650, y: 112, r: 4 },
    { x: 970, y: 175, r: 4.5 },
    { x: 1055, y: 270, r: 3.5 },
  ];
  sparkles.forEach((sp) => {
    const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r * 5);
    g.addColorStop(0, 'rgba(255, 244, 198, 0.9)');
    g.addColorStop(0.4, 'rgba(255, 216, 125, 0.35)');
    g.addColorStop(1, 'rgba(255, 216, 125, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r * 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 4. Eyebrow badge inside upper oval
  ctx.fillStyle = '#73501c';
  drawFittedSingleLine(
    ctx,
    tf.cardEyebrow,
    cx,
    482,
    safeOvalWidthAtY(482),
    isTa ? 17 : 18,
    12,
    (sz) =>
      isTa
        ? `700 ${sz}px "Noto Sans Tamil", sans-serif`
        : `700 ${sz}px "JetBrains Mono", monospace`
  );

  // 5. Main Greeting Heading ("Merry Christmas!" / "இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்!")
  ctx.fillStyle = '#8b1e22';
  let cursorY = 548;
  if (isTa) {
    let headSize = 37;
    const makeTaHead = (sz: number) =>
      `700 ${sz}px "Noto Serif Tamil", "Noto Sans Tamil", serif`;
    ctx.font = makeTaHead(headSize);
    let headLines = wrapTextToLines(ctx, tf.defaultHeading, 490);
    while (headLines.length > 2 && headSize > 26) {
      headSize -= 2;
      ctx.font = makeTaHead(headSize);
      headLines = wrapTextToLines(ctx, tf.defaultHeading, 490);
    }
    const lh = headSize * 1.36;
    const startY = headLines.length === 1 ? 552 : 538;
    headLines.forEach((line, i) => {
      ctx.fillText(line, cx, startY + i * lh);
    });
    cursorY = startY + headLines.length * lh + 26;
  } else {
    drawFittedSingleLine(
      ctx,
      tf.defaultHeading,
      cx,
      548,
      safeOvalWidthAtY(548),
      62,
      36,
      (sz) => `700 ${sz}px "Fraunces", Georgia, serif`
    );
    cursorY = 612;
  }

  // 6. Recipient ("To: ...") line + decorative hairline rule with center diamond
  const toHasTamil = isTa || TAMIL_RE.test(toText);
  const fullToLine = `${tf.cardToPrefix}: ${toText}`;
  ctx.fillStyle = '#1f4232';
  drawFittedSingleLine(
    ctx,
    fullToLine,
    cx,
    cursorY,
    safeOvalWidthAtY(cursorY) - 20,
    toHasTamil ? 24 : 29,
    16,
    (sz) =>
      toHasTamil
        ? `700 ${sz}px "Noto Sans Tamil", sans-serif`
        : `600 ${sz}px "Fraunces", Georgia, serif`
  );

  const ruleY = cursorY + (toHasTamil ? 30 : 28);
  const ruleHalf = 148;
  const ruleGrad = ctx.createLinearGradient(cx - ruleHalf, ruleY, cx + ruleHalf, ruleY);
  ruleGrad.addColorStop(0, 'rgba(184, 134, 48, 0)');
  ruleGrad.addColorStop(0.25, 'rgba(184, 134, 48, 0.78)');
  ruleGrad.addColorStop(0.75, 'rgba(184, 134, 48, 0.78)');
  ruleGrad.addColorStop(1, 'rgba(184, 134, 48, 0)');
  ctx.strokeStyle = ruleGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - ruleHalf, ruleY);
  ctx.lineTo(cx - 14, ruleY);
  ctx.moveTo(cx + 14, ruleY);
  ctx.lineTo(cx + ruleHalf, ruleY);
  ctx.stroke();

  // Tiny center gold diamond
  ctx.fillStyle = '#c49034';
  ctx.beginPath();
  ctx.moveTo(cx, ruleY - 6);
  ctx.lineTo(cx + 6, ruleY);
  ctx.lineTo(cx, ruleY + 6);
  ctx.lineTo(cx - 6, ruleY);
  ctx.closePath();
  ctx.fill();

  // 7. Greeting Message body (auto-fitted vertically & horizontally inside oval!)
  const msgHasTamil = isTa || TAMIL_RE.test(msgText);
  const msgTop = ruleY + 26;
  const msgBottom = 886;
  const availableH = msgBottom - msgTop;

  let msgSize = msgHasTamil ? 25.5 : 31;
  const minMsgSize = msgHasTamil ? 15 : 18;
  const makeMsgFont = (sz: number) =>
    msgHasTamil
      ? `500 ${sz}px "Noto Serif Tamil", "Noto Sans Tamil", serif`
      : `italic 500 ${sz}px "Fraunces", Georgia, serif`;

  let wrappedMsg: string[] = [];
  let msgLineHeight = msgSize * (msgHasTamil ? 1.5 : 1.4);

  while (msgSize >= minMsgSize) {
    ctx.font = makeMsgFont(msgSize);
    msgLineHeight = msgSize * (msgHasTamil ? 1.5 : 1.4);
    // Mid-oval width keeps lower lines cleanly clear of the elf's waving hand & workshop eaves
    wrappedMsg = wrapTextToLines(ctx, msgText, msgHasTamil ? 495 : 465);
    const totalH = wrappedMsg.length * msgLineHeight;
    if (totalH <= availableH) break;
    msgSize -= 1.2;
  }

  ctx.font = makeMsgFont(msgSize);
  ctx.fillStyle = '#2d1e13';
  const blockH = wrappedMsg.length * msgLineHeight;
  let lineY = msgTop + (availableH - blockH) * 0.45 + msgLineHeight * 0.5;
  for (const line of wrappedMsg) {
    const safeW = safeOvalWidthAtY(lineY) - 10;
    ctx.fillText(line, cx, lineY, safeW);
    lineY += msgLineHeight;
  }

  // 8. Closing line ("With warm wishes" / "அன்பான வாழ்த்துகளுடன்") & Sender Name
  const closingY = 918;
  ctx.fillStyle = '#75501b';
  drawFittedSingleLine(
    ctx,
    tf.defaultClosing,
    cx + 2,
    closingY,
    safeOvalWidthAtY(closingY) - 12,
    isTa ? 19 : 23,
    13,
    (sz) =>
      isTa
        ? `600 ${sz}px "Noto Sans Tamil", sans-serif`
        : `italic 500 ${sz}px "Fraunces", Georgia, serif`
  );

  const fromHasTamil = isTa || TAMIL_RE.test(fromText);
  const fromY = 962;
  ctx.fillStyle = '#183628';
  drawFittedSingleLine(
    ctx,
    fromText,
    cx + 2,
    fromY,
    safeOvalWidthAtY(fromY) - 18,
    fromHasTamil ? 24 : 33,
    15,
    (sz) =>
      fromHasTamil
        ? `700 ${sz}px "Noto Sans Tamil", sans-serif`
        : `700 ${sz}px "Fraunces", Georgia, serif`
  );

  // 9. Tasteful bottom D'Tactics IT text-based branding ribbon (no fabricated logo)
  const pillW = 396;
  const pillH = 48;
  const pillX = (CARD_WIDTH - pillW) * 0.5;
  const pillY = CARD_HEIGHT - 74;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(13, 28, 22, 0.86)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = 'rgba(229, 184, 100, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const prefix = `${TRANSLATIONS.en.brand.poweredBy} `;
  const brand = TRANSLATIONS.en.brand.name;
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  const pw = ctx.measureText(prefix).width;
  ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
  const bw = ctx.measureText(brand).width;
  const startX = (CARD_WIDTH - (pw + bw)) * 0.5;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(235, 221, 193, 0.88)';
  ctx.fillText(prefix, startX, pillY + pillH * 0.5 + 0.5);

  ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#f5d284';
  ctx.fillText(brand, startX + pw, pillY + pillH * 0.5 + 0.5);
  ctx.restore();
}

/**
 * Synchronous image encoder used only when the user taps Share immediately
 * after editing a field (before the debounced pre-bake completes). Keeping the
 * encoding synchronous lets the caller invoke navigator.share() inside the
 * original tap/click activation window, which mobile browsers require.
 */
export function canvasToImageAssetSync(canvas: HTMLCanvasElement): {
  blob: Blob;
  file: File;
  url: string;
} {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.93);
  const parts = dataUrl.split(',');
  const mimeMatch = /^data:([^;]+)/.exec(parts[0]);
  const mime = (mimeMatch && mimeMatch[1]) || 'image/jpeg';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });
  const ext = mime === 'image/png' ? 'png' : 'jpg';
  const file = new File([blob], `shift-at-the-north-pole-christmas-card.${ext}`, {
    type: mime,
    lastModified: Date.now(),
  });
  return { blob, file, url: URL.createObjectURL(blob) };
}

export function canvasToImageAsset(
  canvas: HTMLCanvasElement
): Promise<{ blob: Blob; file: File; url: string }> {
  return new Promise((resolve, reject) => {
    // High-quality JPEG (0.93) keeps 1200x1493 painterly artwork crisp at ~380 KB
    // and encodes ~12x faster than lossless PNG so Web Share fires inside the tap gesture.
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], 'shift-at-the-north-pole-christmas-card.jpg', {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve({ blob, file, url: URL.createObjectURL(blob) });
          return;
        }
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error('Failed to render card image blob'));
            return;
          }
          const file = new File([pngBlob], 'shift-at-the-north-pole-christmas-card.png', {
            type: 'image/png',
            lastModified: Date.now(),
          });
          resolve({ blob: pngBlob, file, url: URL.createObjectURL(pngBlob) });
        }, 'image/png');
      },
      'image/jpeg',
      0.93
    );
  });
}
