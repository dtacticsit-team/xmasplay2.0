import {
  Check,
  Copy,
  Download,
  Globe,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { trackEvent } from '../analytics/dtAnalytics';
import { audio } from '../game/audio';
import { useLanguage } from '../i18n/LanguageContext';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { BrandFooter, LegalDocKind } from './BrandFooter';
import { FinaleSprites, loadFinaleSprites } from './finaleSprites';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  canvasToImageAsset,
  canvasToImageAssetSync,
  loadCardBackground,
  renderGreetingCard,
} from './greetingCardRenderer';

interface ChristmasFinaleProps {
  shiftTimeSec: number;
  onReplay: () => void;
  onOpenLegal: (doc: LegalDocKind) => void;
}

interface PreparedAsset {
  blob: Blob;
  file: File;
  url: string;
}

export const ChristmasFinale: React.FC<ChristmasFinaleProps> = ({
  shiftTimeSec,
  onReplay,
  onOpenLegal,
}) => {
  const { lang, setLanguage, t } = useLanguage();
  const tf = t.finale;

  const cinematicRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const preparedAssetRef = useRef<PreparedAsset | null>(null);
  const preparedKeyRef = useRef<string>('');
  const sharingRef = useRef(false);

  const [stage, setStage] = useState<'cinematic' | 'card'>('cinematic');
  const [bgReady, setBgReady] = useState(false);

  // Editable greeting card fields (track whether user customized each so language switch updates untouched defaults)
  const [toName, setToName] = useState(() => TRANSLATIONS[lang].finale.defaultTo);
  const [fromName, setFromName] = useState(() => TRANSLATIONS[lang].finale.defaultFrom);
  const [message, setMessage] = useState(() => TRANSLATIONS[lang].finale.defaultMessage);
  const [toEdited, setToEdited] = useState(false);
  const [fromEdited, setFromEdited] = useState(false);
  const [msgEdited, setMsgEdited] = useState(false);
  const currentCardKey = `${lang}|${toName}|${fromName}|${message}`;

  // Honest share status & graceful fallback dialog when native file sharing is unsupported
  const [shareState, setShareState] = useState<'idle' | 'busy' | 'shared' | 'error'>('idle');
  const [fallbackAsset, setFallbackAsset] = useState<PreparedAsset | null>(null);
  const [fallbackSaved, setFallbackSaved] = useState(false);
  const [fallbackCopyState, setFallbackCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  // Keep untouched defaults synchronized with the active language
  useEffect(() => {
    const defaults = TRANSLATIONS[lang].finale;
    if (!toEdited) setToName(defaults.defaultTo);
    if (!fromEdited) setFromName(defaults.defaultFrom);
    if (!msgEdited) setMessage(defaults.defaultMessage);
  }, [lang, toEdited, fromEdited, msgEdited]);

  // Preload card artwork immediately (while the sleigh cinematic is playing!)
  useEffect(() => {
    let mounted = true;
    loadCardBackground().then((img) => {
      if (!mounted) return;
      bgImgRef.current = img;
      setBgReady(true);
    });
    return () => {
      mounted = false;
      if (preparedAssetRef.current) {
        URL.revokeObjectURL(preparedAssetRef.current.url);
        preparedAssetRef.current = null;
      }
    };
  }, []);

  // Re-render the live preview canvas & pre-bake the PNG File (so Web Share API preserves user gesture!)
  const redrawAndPrepare = useCallback(async () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderGreetingCard(canvas, { lang, toName, fromName, message }, bgImgRef.current);

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
      if (previewCanvasRef.current === canvas) {
        renderGreetingCard(canvas, { lang, toName, fromName, message }, bgImgRef.current);
      }
    }

    try {
      const next = await canvasToImageAsset(canvas);
      const prev = preparedAssetRef.current;
      preparedAssetRef.current = next;
      preparedKeyRef.current = `${lang}|${toName}|${fromName}|${message}`;
      if (prev && prev.url !== fallbackAsset?.url) {
        URL.revokeObjectURL(prev.url);
      }
    } catch {
      // Canvas export fallback handled when clicking Share
    }
  }, [lang, toName, fromName, message, fallbackAsset?.url]);

  useLayoutEffect(() => {
    if (stage !== 'card') return;
    // Draw synchronously BEFORE paint so the card never flashes blank on stage transition
    if (previewCanvasRef.current) {
      renderGreetingCard(
        previewCanvasRef.current,
        { lang, toName, fromName, message },
        bgImgRef.current
      );
    }
    const timer = window.setTimeout(() => {
      void redrawAndPrepare();
    }, 90);
    return () => window.clearTimeout(timer);
  }, [stage, lang, toName, fromName, message, bgReady, redrawAndPrepare]);

  // Cinematic illustrated sequence: factory loads gifts -> smiling Santa collects all gifts -> sleigh flies across moonlit sky
  useEffect(() => {
    if (stage !== 'cinematic') return;
    const canvas = cinematicRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const skyImg = new Image();
    skyImg.src = './images/north-pole-sky.jpg';

    let sprites: FinaleSprites = {
      factoryCanvas: null,
      gifts: [],
      santaSleigh: null,
      reindeer: null,
      wavingElf: null,
    };
    let alive = true;
    loadFinaleSprites().then((loaded) => {
      if (alive) sprites = loaded;
    });

    let raf = 0;
    const start = performance.now();
    const duration = 7800;

    const snow = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2.6,
      s: 0.04 + Math.random() * 0.09,
    }));

    // 10 individually timed flying gift images arcing from factory chute into Santa's sleigh
    const giftFlights = Array.from({ length: 10 }, (_, idx) => ({
      startT: 0.03 + idx * 0.032,
      durT: 0.14,
      giftKind: idx % 4,
      arcLift: 95 + (idx % 3) * 28,
      spinDir: idx % 2 === 0 ? 1 : -1,
      slotX: -62 + (idx % 5) * 10,
      slotY: -36 - Math.floor(idx / 5) * 13,
    }));

    const mins = Math.floor(shiftTimeSec / 60);
    const secs = Math.floor(shiftTimeSec % 60);
    const isTa = lang === 'ta';
    const headingLoading = TRANSLATIONS[lang].finale.cinematicLoading;
    const headingMerry = TRANSLATIONS[lang].finale.cinematicMerry;
    const statsLine = TRANSLATIONS[lang].finale.cinematicStats(mins, secs);

    const render = (now: number) => {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / duration);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Moonlit aurora sky backdrop
      if (skyImg.complete && skyImg.naturalWidth > 0) {
        const aspect = skyImg.width / skyImg.height;
        const va = vw / vh;
        let dw = vw;
        let dh = vh;
        if (va > aspect) dh = vw / aspect;
        else dw = vh * aspect;
        ctx.drawImage(skyImg, (vw - dw) * 0.5, (vh - dh) * 0.5, dw, dh);
      } else {
        ctx.fillStyle = '#081427';
        ctx.fillRect(0, 0, vw, vh);
      }

      // 2. Snowy North Pole ground hill beneath the factory & waiting sleigh pad
      const groundY = vh * 0.84;
      const hillGrad = ctx.createLinearGradient(0, groundY - 40, 0, vh);
      hillGrad.addColorStop(0, 'rgba(206, 228, 245, 0.92)');
      hillGrad.addColorStop(0.45, 'rgba(154, 188, 219, 0.95)');
      hillGrad.addColorStop(1, 'rgba(28, 52, 84, 0.98)');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY - 8);
      ctx.quadraticCurveTo(vw * 0.28, groundY - 36, vw * 0.56, groundY + 4);
      ctx.quadraticCurveTo(vw * 0.82, groundY + 26, vw, groundY - 6);
      ctx.lineTo(vw, vh);
      ctx.lineTo(0, vh);
      ctx.closePath();
      ctx.fill();

      // 3. Illustrated North Pole Gift Factory (with transparent background extraction)
      const facW = Math.min(430, Math.max(210, vw * 0.36));
      const facAspect = sprites.factoryCanvas
        ? sprites.factoryCanvas.height / sprites.factoryCanvas.width
        : 0.66;
      const facH = facW * facAspect;
      const facX = Math.max(8, vw * 0.03);
      const facY = groundY - facH + 18;
      const chuteX = facX + facW * 0.87;
      const chuteY = facY + facH * 0.78;

      // Soft warm glow behind factory windows & ramp
      const facGlow = ctx.createRadialGradient(
        facX + facW * 0.52,
        facY + facH * 0.6,
        15,
        facX + facW * 0.52,
        facY + facH * 0.6,
        facW * 0.68
      );
      facGlow.addColorStop(0, 'rgba(255, 198, 102, 0.36)');
      facGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = facGlow;
      ctx.beginPath();
      ctx.arc(facX + facW * 0.52, facY + facH * 0.6, facW * 0.68, 0, Math.PI * 2);
      ctx.fill();

      if (sprites.factoryCanvas) {
        ctx.drawImage(sprites.factoryCanvas, facX, facY, facW, facH);
      }

      // Cozy chimney smoke puffs rising gently above factory roof
      for (let s = 0; s < 5; s++) {
        const st = ((elapsed * 0.00045 + s * 0.2) % 1);
        const sx = facX + facW * 0.35 + st * 48 + Math.sin(elapsed * 0.002 + s) * 8;
        const sy = facY + facH * 0.14 - st * 84;
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + st * 14, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 244, 255, ${(1 - st) * 0.38})`;
        ctx.fill();
      }

      // Cute Waving Elf Engineer cheering beside the factory chute
      if (sprites.wavingElf) {
        const elfH = Math.max(46, facH * 0.28);
        const elfW = elfH * 0.8;
        const elfJump = Math.abs(Math.sin(elapsed * 0.009)) * 7;
        ctx.drawImage(
          sprites.wavingElf,
          chuteX - elfW * 0.95,
          groundY - elfH + 6 - elfJump,
          elfW,
          elfH
        );
      }

      // 4. Compute Santa's Sleigh position (waits beside factory while loading, then takes flight!)
      const loadEnd = 0.44;
      const flightT = Math.max(0, (p - loadEnd) / (1 - loadEnd));
      const easeFlight = flightT * flightT * (3 - 2 * flightT);

      const waitX = Math.min(vw * 0.56, facX + facW + Math.max(40, vw * 0.08));
      const waitY = groundY - 22;
      const sleighX = waitX + easeFlight * (vw * 0.54);
      const sleighY =
        waitY -
        Math.pow(flightT, 0.88) * (vh * 0.58) +
        (flightT > 0.02 ? Math.sin(elapsed * 0.0055) * 10 : Math.sin(elapsed * 0.003) * 2);
      const sleighScale = Math.min(1.06, Math.max(0.58, vw / 860)) * (1 - easeFlight * 0.18);
      const sleighTilt = flightT > 0 ? -0.2 * Math.min(1, flightT * 2.2) : 0;

      // Golden stardust magic trail streaming behind flying sleigh
      if (flightT > 0.01) {
        for (let i = 0; i < 30; i++) {
          const d = i * 16;
          const tx = sleighX - 30 * sleighScale - d * 1.12;
          const ty = sleighY + d * 0.44 + Math.sin(elapsed * 0.009 + i * 0.6) * 7;
          const r = Math.max(1.2, (6.5 - i * 0.18) * sleighScale);
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.fillStyle =
            i % 3 === 0
              ? `rgba(255, 245, 190, ${Math.max(0, 0.9 - i * 0.028)})`
              : `rgba(255, 210, 110, ${Math.max(0, 0.82 - i * 0.026)})`;
          ctx.fill();
        }
      }

      // 5. Draw Santa's Sleigh + Smiling Santa + Loaded Gift Images + Galloping Reindeer Images
      ctx.save();
      ctx.translate(sleighX, sleighY);
      ctx.rotate(sleighTilt);
      ctx.scale(sleighScale, sleighScale);

      // Harness reins + 3 illustrated galloping reindeer
      const reindeerOffsets = [105, 178, 250];
      reindeerOffsets.forEach((rx, idx) => {
        const gallopY =
          flightT > 0
            ? Math.sin(elapsed * 0.012 + idx * 1.15) * 11
            : Math.sin(elapsed * 0.005 + idx * 1.3) * 2.5;
        const gallopTilt = flightT > 0 ? Math.cos(elapsed * 0.012 + idx * 1.15) * 0.08 : 0;

        // Golden harness trace
        ctx.strokeStyle = 'rgba(247, 212, 130, 0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(idx === 0 ? 78 : reindeerOffsets[idx - 1] + 22, -24);
        ctx.lineTo(rx - 14, -22 + gallopY * 0.6);
        ctx.stroke();

        if (sprites.reindeer) {
          ctx.save();
          ctx.translate(rx, -26 + gallopY);
          ctx.rotate(gallopTilt);
          ctx.drawImage(sprites.reindeer, -48, -38, 96, 75);
          // Rudolph's glowing red nose on the lead reindeer!
          if (idx === 2) {
            const noseGlow = ctx.createRadialGradient(42, -16, 0, 42, -16, 16);
            noseGlow.addColorStop(0, 'rgba(255, 70, 70, 0.95)');
            noseGlow.addColorStop(0.4, 'rgba(255, 45, 45, 0.45)');
            noseGlow.addColorStop(1, 'rgba(255, 45, 45, 0)');
            ctx.fillStyle = noseGlow;
            ctx.beginPath();
            ctx.arc(42, -16, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(42, -16, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#ff4242';
            ctx.fill();
          }
          ctx.restore();
        }
      });

      // Draw smiling waving Santa Claus in his ornate crimson & gold sleigh
      if (sprites.santaSleigh) {
        ctx.drawImage(sprites.santaSleigh, -112, -124, 210, 150);
      }

      // Draw illustrated gifts visibly piled high in Santa's sleigh as each flying gift arrives!
      if (sprites.gifts.length > 0) {
        giftFlights.forEach((gf) => {
          if (p >= gf.startT + gf.durT) {
            const gImg = sprites.gifts[gf.giftKind % sprites.gifts.length];
            ctx.drawImage(gImg, gf.slotX - 16, gf.slotY - 32, 32, 32);
          }
        });
      }

      ctx.restore();

      // 6. Flying Gift Box Images arcing from Factory Loading Ramp into Santa's Sleigh!
      if (sprites.gifts.length > 0) {
        giftFlights.forEach((gf) => {
          if (p < gf.startT || p >= gf.startT + gf.durT) return;
          const t = (p - gf.startT) / gf.durT;
          const easeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const targetX = sleighX + gf.slotX * sleighScale * 0.4;
          const targetY = sleighY + (gf.slotY - 24) * sleighScale;

          const gx = chuteX + (targetX - chuteX) * easeT;
          const gy = chuteY + (targetY - chuteY) * easeT - Math.sin(t * Math.PI) * gf.arcLift;
          const gSize = Math.max(30, 44 * sleighScale) * (0.9 + Math.sin(t * Math.PI) * 0.25);
          const gImg = sprites.gifts[gf.giftKind % sprites.gifts.length];

          // Stardust trail behind each flying gift image
          for (let s = 1; s <= 4; s++) {
            const st = Math.max(0, t - s * 0.045);
            const sx = chuteX + (targetX - chuteX) * st;
            const sy = chuteY + (targetY - chuteY) * st - Math.sin(st * Math.PI) * gf.arcLift;
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5 - s * 0.8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 224, 130, ${0.7 - s * 0.14})`;
            ctx.fill();
          }

          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(Math.sin(t * Math.PI * 2) * 0.22 * gf.spinDir);
          ctx.drawImage(gImg, -gSize * 0.5, -gSize * 0.5, gSize, gSize);
          ctx.restore();
        });
      }

      // 7. Falling celebratory snow
      ctx.fillStyle = '#f2f9ff';
      snow.forEach((f) => {
        const sx = (((f.x * vw - elapsed * 0.015) % vw) + vw) % vw;
        const sy = (((f.y * vh + elapsed * f.s * 0.9) % vh) + vh) % vh;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // 8. Responsive localized cinematic header
      const maxTextW = Math.max(260, vw - 48);
      const titlePx = isTa
        ? Math.max(18, Math.min(26, vw * 0.038))
        : Math.max(22, Math.min(34, vw * 0.045));
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 244, 214, 0.96)';
      ctx.font = isTa
        ? `700 ${titlePx}px "Noto Serif Tamil", "Noto Sans Tamil", serif`
        : `700 ${titlePx}px Fraunces, Georgia, serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.78)';
      ctx.shadowBlur = 18;
      ctx.fillText(p < loadEnd ? headingLoading : headingMerry, vw * 0.5, vh * 0.13, maxTextW);

      const statPx = isTa ? Math.max(11, Math.min(13, vw * 0.024)) : Math.max(11, Math.min(13, vw * 0.022));
      ctx.font = isTa
        ? `600 ${statPx}px "Noto Sans Tamil", sans-serif`
        : `600 ${statPx}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(245, 206, 118, 0.94)';
      ctx.fillText(statsLine, vw * 0.5, vh * 0.13 + titlePx + 14, maxTextW);
      ctx.shadowBlur = 0;

      ctx.restore();

      if (elapsed < duration) {
        raf = requestAnimationFrame(render);
      } else {
        setStage('card');
      }
    };

    raf = requestAnimationFrame(render);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [stage, shiftTimeSec, lang]);

  const openFallbackSheet = (asset: PreparedAsset) => {
    setFallbackSaved(false);
    setFallbackCopyState('idle');
    setFallbackAsset(asset);
    setShareState('idle');
  };

  const closeFallbackSheet = () => {
    const closing = fallbackAsset;
    setFallbackAsset(null);
    if (closing && closing.url !== preparedAssetRef.current?.url) {
      URL.revokeObjectURL(closing.url);
    }
  };

  const handleShare = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    try {
    audio.unlock();
    audio.playUiClick();
    if (shareState === 'busy') return;

    // Never transmit greeting message contents or recipient/sender names to analytics
    trackEvent('share_attempted', { lang });

    const shareText = tf.buildShareText(toName, message, fromName);
    const shareTitle = tf.shareTitle;

    // 1. Prefer synchronously pre-baked image File (if it matches latest edits) so Web Share preserves user activation!
    let asset =
      preparedKeyRef.current === currentCardKey ? preparedAssetRef.current : null;

    if (!asset && previewCanvasRef.current) {
      setShareState('busy');
      try {
        renderGreetingCard(
          previewCanvasRef.current,
          { lang, toName, fromName, message },
          bgImgRef.current
        );
        // Encode synchronously so navigator.share() is still invoked inside the
        // original tap/click activation window, even for last-moment edits.
        const prev = preparedAssetRef.current;
        asset = canvasToImageAssetSync(previewCanvasRef.current);
        preparedAssetRef.current = asset;
        preparedKeyRef.current = currentCardKey;
        if (prev && prev.url !== fallbackAsset?.url) {
          URL.revokeObjectURL(prev.url);
        }
      } catch {
        setShareState('error');
        window.setTimeout(() => setShareState('idle'), 3000);
        return;
      }
    }

    if (!asset) {
      setShareState('error');
      window.setTimeout(() => setShareState('idle'), 3000);
      return;
    }

    const canNativeShareFiles =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      (() => {
        try {
          return navigator.canShare({ files: [asset.file], text: shareText });
        } catch {
          return false;
        }
      })();

    if (canNativeShareFiles) {
      setShareState('busy');
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          files: [asset.file],
        });
        trackEvent('share_completed', { lang, method: 'web_share_file' });
        setShareState('shared');
        window.setTimeout(() => setShareState('idle'), 3200);
        return;
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name === 'AbortError') {
          trackEvent('share_cancelled', { lang });
          // User canceled native sheet — never display fake success!
          setShareState('idle');
          return;
        }
        // If native file share failed (e.g. NotAllowedError in embedded frame), fall through to honest fallback sheet
      }
    }

    // 2. Graceful, honest fallback sheet with real card image + short greeting message
    trackEvent('share_fallback_opened', { lang });
    openFallbackSheet(asset);
    } finally {
      sharingRef.current = false;
    }
  };

  const handleFallbackCopy = async () => {
    const shareText = tf.buildShareText(toName, message, fromName);
    try {
      await navigator.clipboard.writeText(shareText);
      audio.playUiClick();
      setFallbackCopyState('copied');
    } catch {
      setFallbackCopyState('failed');
    }
  };

  const handleFallbackTextShare = async () => {
    if (typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: tf.shareTitle,
        text: tf.buildShareText(toName, message, fromName),
      });
    } catch {
      // Ignore cancel or rejection cleanly
    }
  };

  if (stage === 'cinematic') {
    return (
      <div className="fixed inset-0 z-50 bg-[#081224]">
        <canvas ref={cinematicRef} className="w-full h-full block" />
        <div className="fixed bottom-4 left-4 right-4 pb-safe flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <div className="rounded-full bg-[#0c141d]/75 border border-[#c89643]/30 px-3.5 py-1.5 backdrop-blur-sm">
            <BrandFooter onOpenLegal={onOpenLegal} compact />
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playUiClick();
              setStage('card');
            }}
            className="pointer-events-auto brass-panel rounded-full px-5 py-2.5 text-xs t-btn font-semibold text-[#fae3aa] hover:brightness-115 cursor-pointer"
          >
            {tf.openCard}
          </button>
        </div>
      </div>
    );
  }

  const shareText = tf.buildShareText(toName, message, fromName);
  const supportsTextShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col modal-scroll pt-safe pb-safe"
      style={{
        backgroundImage: `linear-gradient(rgba(6, 13, 26, 0.72), rgba(6, 13, 26, 0.84)), url('./images/north-pole-sky.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Main centered layout — adaptive two-column on desktop/landscape, stacked on portrait mobile */}
      <div className="w-full max-w-[1040px] mx-auto my-auto px-3.5 py-4 sm:px-6 sm:py-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row items-center md:items-stretch justify-center gap-5 lg:gap-7">
          {/* Left: Live WYSIWYG Greeting Card Preview (exact PNG exported on Share!) */}
          <div className="w-full max-w-[380px] sm:max-w-[420px] md:max-w-none md:w-auto flex items-center justify-center shrink-0">
            <div
              className="relative w-full md:w-auto md:h-[min(74dvh,590px)] rounded-2xl overflow-hidden shadow-[0_26px_76px_rgba(0,0,0,0.85)] border-2 border-[#e0b25c]/75 bg-[#0f1f1a]"
              style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}
            >
              <canvas
                ref={previewCanvasRef}
                width={CARD_WIDTH}
                height={CARD_HEIGHT}
                aria-label={tf.defaultHeading}
                className="block w-full h-full object-contain"
              />
              {/* Clickable hotspot matching the "Powered by D'Tactics IT" pill drawn on the card */}
              <a
                href={t.brand.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Powered by D'Tactics IT"
                className="absolute bottom-[1.7%] left-1/2 -translate-x-1/2 w-[35%] h-[3.6%] rounded-full hover:ring-2 hover:ring-[#ffe49e]/70 transition cursor-pointer"
              />
            </div>
          </div>

          {/* Right: Customization Form + ONLY the Two Primary Action Buttons */}
          <div className="brass-panel relative w-full max-w-[460px] md:max-w-[460px] rounded-2xl border-2 border-[#d9aa57]/55 px-5 py-6 sm:p-6 flex flex-col justify-between gap-4">
            <span className="rivet absolute top-3 left-3 pointer-events-none" />
            <span className="rivet absolute top-3 right-3 pointer-events-none" />
            <span className="rivet absolute bottom-3 left-3 pointer-events-none" />
            <span className="rivet absolute bottom-3 right-3 pointer-events-none" />

            <div className="flex flex-col gap-3.5">
              {/* Header + compact native language selector (keeps strictly 2 <button> elements on the final screen) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] t-micro tracking-[0.18em] uppercase text-[#7df0b8] min-w-0">
                    <Sparkles size={11} className="shrink-0" />
                    <span className="truncate">{tf.panelEyebrow}</span>
                  </div>

                  <label className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#16100b] border border-[#c89643]/45 px-2 py-1 text-[11px] text-[#f2dfb3] cursor-pointer hover:border-[#f0ca7d]">
                  <Globe size={13} className="text-[#e5b864] shrink-0" />
                  <span className="sr-only">{t.settings.languageLabel}</span>
                  <select
                    value={lang}
                    onChange={(e) => {
                      const next = e.target.value as Language;
                      trackEvent('language_selected', { lang: next, source: 'finale_card' });
                      setLanguage(next);
                    }}
                    className="bg-transparent text-[#f5e3ba] font-semibold focus:outline-none cursor-pointer pr-0.5"
                    style={{
                      fontFamily:
                        lang === 'ta'
                          ? "'Noto Sans Tamil', system-ui, sans-serif"
                          : "'Plus Jakarta Sans', system-ui, sans-serif",
                      fontSize: lang === 'ta' ? '0.72rem' : '0.75rem',
                    }}
                  >
                    <option value="en" className="bg-[#1b140e] text-[#f5ebd6]">
                      English
                    </option>
                    <option value="ta" className="bg-[#1b140e] text-[#f5ebd6]">
                      தமிழ்
                    </option>
                  </select>
                </label>
                </div>

                <h1 className="font-display text-xl sm:text-2xl t-h1 font-bold text-[#fbf2dc] leading-snug">
                  {tf.panelTitle}
                </h1>
              </div>

              {/* Recipient Name */}
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="card-to-input"
                  className="text-xs t-xs font-semibold text-[#e8ca8a]"
                >
                  {tf.toLabel}
                </label>
                <input
                  id="card-to-input"
                  type="text"
                  value={toName}
                  maxLength={48}
                  placeholder={tf.toPlaceholder}
                  onChange={(e) => {
                    setToEdited(true);
                    setToName(e.target.value);
                  }}
                  className="w-full rounded-xl bg-[#140e0a] border border-[#c89643]/45 focus:border-[#f5d280] px-3.5 py-2.5 text-sm t-body text-[#fbf2dc] placeholder:text-[#9c8765] focus:outline-none transition"
                />
              </div>

              {/* Greeting Message */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="card-msg-input"
                    className="text-xs t-xs font-semibold text-[#e8ca8a]"
                  >
                    {tf.messageLabel}
                  </label>
                  <span className="font-num text-[10px] text-[#a99470]">
                    {message.length}/260
                  </span>
                </div>
                <textarea
                  id="card-msg-input"
                  rows={4}
                  maxLength={260}
                  value={message}
                  placeholder={tf.messagePlaceholder}
                  onChange={(e) => {
                    setMsgEdited(true);
                    setMessage(e.target.value);
                  }}
                  className="w-full rounded-xl bg-[#140e0a] border border-[#c89643]/45 focus:border-[#f5d280] px-3.5 py-2.5 text-sm t-body text-[#fbf2dc] placeholder:text-[#9c8765] focus:outline-none resize-none leading-relaxed transition"
                />
              </div>

              {/* Sender Name */}
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="card-from-input"
                  className="text-xs t-xs font-semibold text-[#e8ca8a]"
                >
                  {tf.fromLabel}
                </label>
                <input
                  id="card-from-input"
                  type="text"
                  value={fromName}
                  maxLength={48}
                  placeholder={tf.fromPlaceholder}
                  onChange={(e) => {
                    setFromEdited(true);
                    setFromName(e.target.value);
                  }}
                  className="w-full rounded-xl bg-[#140e0a] border border-[#c89643]/45 focus:border-[#f5d280] px-3.5 py-2.5 text-sm t-body text-[#fbf2dc] placeholder:text-[#9c8765] focus:outline-none transition"
                />
              </div>
            </div>

            {/* Honest feedback line */}
            <div className="flex flex-col gap-2.5 pt-1">
              {shareState === 'shared' && (
                <div className="rounded-lg bg-[#143627]/85 border border-[#42f5a7]/50 px-3 py-1.5 text-xs t-xs text-[#8ef5c4] text-center flex items-center justify-center gap-1.5">
                  <Check size={14} />
                  <span>{tf.sharedSuccess}</span>
                </div>
              )}
              {shareState === 'error' && (
                <div className="rounded-lg bg-[#47201b]/85 border border-[#f08070]/50 px-3 py-1.5 text-xs t-xs text-[#ffd2cc] text-center">
                  {tf.shareError}
                </div>
              )}

              {/* EXACTLY TWO PRIMARY ACTION BUTTONS: Start Again & Share */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3" data-testid="final-action-buttons">
                <button
                  type="button"
                  onClick={onReplay}
                  className="crimson-button rounded-xl px-2.5 sm:px-3.5 py-3 flex items-center justify-center gap-1.5 sm:gap-2 text-sm t-btn font-bold cursor-pointer min-[420px]:whitespace-nowrap text-center"
                >
                  <RotateCcw size={15} className="shrink-0" />
                  <span>{tf.startAgain}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  disabled={shareState === 'busy'}
                  className="brass-button rounded-xl px-2.5 sm:px-3.5 py-3 flex items-center justify-center gap-1.5 sm:gap-2 text-sm t-btn font-bold cursor-pointer min-[420px]:whitespace-nowrap text-center"
                >
                  <Share2 size={15} className="shrink-0" />
                  <span>{shareState === 'busy' ? tf.sharing : tf.share}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Final Celebration Screen Footer (D'Tactics IT branding + legal links) */}
        <div className="pt-1 pb-1">
          <BrandFooter onOpenLegal={onOpenLegal} />
        </div>
      </div>

      {/* Graceful Share Fallback Dialog (shown ONLY when browser lacks native file sharing) */}
      {fallbackAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-fallback-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#050b16]/82 backdrop-blur-md modal-scroll pt-safe pb-safe"
        >
          <div className="animate-modal-pop brass-panel relative w-full max-w-[440px] my-auto rounded-2xl border-2 border-[#d9aa57]/60 p-5 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-2">
              <h2
                id="share-fallback-title"
                className="font-display text-lg t-h2 font-bold text-[#fbf2dc]"
              >
                {tf.fallback.title}
              </h2>
              <button
                type="button"
                onClick={closeFallbackSheet}
                aria-label={tf.fallback.close}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#332215] border border-[#c89643]/50 text-[#f5dfb0] hover:bg-[#4b321e] transition cursor-pointer shrink-0"
              >
                <X size={15} />
              </button>
            </div>

            <p className="text-xs t-sm text-[#d9c7a6] leading-relaxed">
              {tf.fallback.description}
            </p>

            <div className="mx-auto w-44 rounded-xl overflow-hidden border border-[#d9aa57]/55 shadow-lg">
              <img
                src={fallbackAsset.url}
                alt={tf.defaultHeading}
                className="block w-full h-auto"
              />
            </div>

            <textarea
              readOnly
              rows={4}
              value={shareText}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl bg-[#120d09] border border-[#c89643]/35 px-3 py-2 text-xs t-xs text-[#e8d7b8] leading-relaxed resize-none focus:outline-none"
            />

            <div className="flex flex-col gap-2">
              <a
                href={fallbackAsset.url}
                download={fallbackAsset.file.name}
                onClick={() => {
                  audio.playUiClick();
                  setFallbackSaved(true);
                }}
                className="w-full brass-button rounded-xl py-2.5 px-4 flex items-center justify-center gap-2 text-sm t-btn font-bold text-center cursor-pointer"
              >
                {fallbackSaved ? <Check size={16} /> : <Download size={16} />}
                <span>{fallbackSaved ? tf.fallback.imageSaved : tf.fallback.saveImage}</span>
              </a>

              <button
                type="button"
                onClick={() => void handleFallbackCopy()}
                className="w-full brass-panel rounded-xl py-2.5 px-4 flex items-center justify-center gap-2 text-xs sm:text-sm t-btn font-semibold text-[#fae3aa] hover:brightness-115 cursor-pointer"
              >
                {fallbackCopyState === 'copied' ? (
                  <Check size={15} className="text-[#6ff5b8]" />
                ) : (
                  <Copy size={15} />
                )}
                <span>
                  {fallbackCopyState === 'copied'
                    ? tf.fallback.messageCopied
                    : fallbackCopyState === 'failed'
                      ? tf.fallback.copyFailed
                      : tf.fallback.copyMessage}
                </span>
              </button>

              {supportsTextShare && (
                <button
                  type="button"
                  onClick={() => void handleFallbackTextShare()}
                  className="w-full rounded-xl py-2 px-4 border border-[#c89643]/40 bg-[#1a130d] hover:bg-[#2a1f15] flex items-center justify-center gap-2 text-xs t-xs font-semibold text-[#e6cfa0] cursor-pointer"
                >
                  <Share2 size={14} />
                  <span>{tf.fallback.nativeTextShare}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
