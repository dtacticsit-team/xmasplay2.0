import React, { useEffect, useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { useLanguage } from '../../i18n/LanguageContext';

const GIFTS = [
  { paper: '#b83234', ribbon: '#f2ca59' },
  { paper: '#247353', ribbon: '#e85252' },
  { paper: '#2f5d96', ribbon: '#f5d27a' },
];

type FeedbackKey = 'fbInitial' | 'fbStamp' | 'fbHit' | 'fbDone' | 'fbNext' | 'fbMiss';

interface WrappingMissionProps {
  onComplete: () => void;
}

export const WrappingMission: React.FC<WrappingMissionProps> = ({ onComplete }) => {
  const { t } = useLanguage();
  const mw = t.missions.wrapping;
  const [giftIdx, setGiftIdx] = useState(0);
  const [stage, setStage] = useState<'wrap' | 'stamp' | 'eject'>('wrap');
  const [carriagePos, setCarriagePos] = useState(15); // 0..100 moving back and forth
  const [pistonDown, setPistonDown] = useState(false);
  const [feedbackKey, setFeedbackKey] = useState<FeedbackKey>('fbInitial');
  const [finished, setFinished] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (stage !== 'stamp' || finished) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const pos = 50 + Math.sin(t * 2.55) * 40; // sweeps 10..90
      setCarriagePos(pos);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, finished]);

  const pullPaper = () => {
    if (stage !== 'wrap' || finished) return;
    audio.playPaperPull();
    setStage('stamp');
    setFeedbackKey('fbStamp');
  };

  const slamStamp = () => {
    if (stage !== 'stamp' || finished) return;
    setPistonDown(true);
    setTimeout(() => setPistonDown(false), 260);

    const hitSweetSpot = carriagePos >= 36 && carriagePos <= 64;
    if (hitSweetSpot) {
      audio.playStampSlam();
      setStage('eject');
      setFeedbackKey('fbHit');
      setTimeout(() => {
        if (giftIdx + 1 >= GIFTS.length) {
          if (completedRef.current) return;
          completedRef.current = true;
          setFinished(true);
          setFeedbackKey('fbDone');
          setTimeout(() => onComplete(), 650);
        } else {
          setGiftIdx((g) => g + 1);
          setStage('wrap');
          setFeedbackKey('fbNext');
        }
      }, 650);
    } else {
      audio.playSwitchClunk(false);
      setFeedbackKey('fbMiss');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (stage === 'wrap') pullPaper();
        else if (stage === 'stamp') slamStamp();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const safeIdx = Math.min(giftIdx, GIFTS.length - 1);
  const currentGift = GIFTS[safeIdx];
  const inSweetSpot = carriagePos >= 36 && carriagePos <= 64;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative h-64 rounded-xl border border-[#c89643]/45 bg-gradient-to-b from-[#231914] to-[#140e0b] overflow-hidden flex flex-col justify-between p-4">
        {/* Top Stamp Alignment Track */}
        <div className="relative w-full h-11 rounded-lg bg-[#120d0a] border border-[#c89643]/40 overflow-hidden">
          {/* Sweet spot target window */}
          <div className="absolute top-0 bottom-0 left-[36%] w-[28%] bg-[#2da86f]/25 border-x-2 border-[#f5ca73]">
            <span className="absolute inset-0 flex items-center justify-center font-mono-tech text-[10px] t-micro tracking-widest text-[#fae2a0]">
              {mw.target}
            </span>
          </div>

          {/* Moving golden carriage arrow */}
          <div
            className="absolute top-0 bottom-0 w-3 -ml-1.5 rounded bg-gradient-to-b from-[#ffe99e] to-[#c98f32] shadow-lg"
            style={{
              left: `${carriagePos}%`,
              opacity: stage === 'stamp' ? 1 : 0.4,
            }}
          />
        </div>

        {/* Mechanical Hydraulic Piston descending toward gift */}
        <div className="relative flex-1 flex items-center justify-center">
          {/* Piston shaft & stamp die */}
          <div
            className="absolute top-0 left-1/2 -ml-14 w-28 flex flex-col items-center transition-transform duration-150"
            style={{
              transform: `translateY(${pistonDown ? '52px' : '-6px'})`,
            }}
          >
            <div className="w-6 h-10 bg-gradient-to-r from-[#876228] via-[#f0ca7d] to-[#876228]" />
            <div className="w-32 px-2 h-8 rounded-b-lg bg-[#782024] border-2 border-[#f0ca7d] flex items-center justify-center font-mono-tech text-[10px] t-micro tracking-widest text-[#fae2a0] text-center">
              {mw.bowPress}
            </div>
          </div>

          {/* Gift Box sitting on brass anvil */}
          <div
            className="mt-16 w-28 h-24 rounded-md border-2 border-[#3b2511] shadow-2xl flex items-center justify-center relative transition-all duration-300"
            style={{
              backgroundColor: stage === 'wrap' ? '#8c6239' : currentGift.paper,
              transform: stage === 'eject' ? 'translateX(180px) scale(0.85)' : 'translateX(0)',
              opacity: stage === 'eject' ? 0.3 : 1,
            }}
          >
            {stage !== 'wrap' && (
              <>
                <div
                  className="absolute inset-y-0 left-1/2 -ml-2.5 w-5"
                  style={{ backgroundColor: currentGift.ribbon }}
                />
                <div
                  className="absolute inset-x-0 top-1/2 -mt-2.5 h-5"
                  style={{ backgroundColor: currentGift.ribbon }}
                />
              </>
            )}
            {stage === 'eject' && (
              <div
                className="absolute -top-5 left-1/2 -ml-8 w-16 h-7 rounded-full border-2 border-[#fff0c7]"
                style={{ backgroundColor: currentGift.ribbon }}
              />
            )}
            {stage === 'wrap' && (
              <span className="text-[11px] t-micro font-mono-tech text-[#f2dfbe] text-center px-2 leading-snug">
                {mw.gifts[safeIdx]}
              </span>
            )}
          </div>
        </div>

        <div className="w-full h-3 rounded bg-[#36281c] border border-[#b5873f]/50" />
      </div>

      {/* Tactile Action Buttons */}
      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={pullPaper}
          disabled={stage !== 'wrap' || finished}
          className="py-3 px-3 rounded-xl font-semibold text-sm t-btn brass-button cursor-pointer"
        >
          {mw.btnPull}
        </button>
        <button
          type="button"
          onClick={slamStamp}
          disabled={stage !== 'stamp' || finished}
          className={`py-3 px-3 rounded-xl font-semibold text-sm t-btn cursor-pointer ${
            stage === 'stamp' && inSweetSpot ? 'crimson-button ring-2 ring-[#ffe399]' : 'crimson-button'
          }`}
        >
          {mw.btnSlam}
        </button>
      </div>

      <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 text-[10px] t-micro font-mono-tech text-[#bca57f] text-center">
        <span className="font-num px-2 py-0.5 rounded bg-[#241a12] border border-[#c89643]/30">
          SPACE / ENTER
        </span>
        <span>{mw.keyHint}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm t-sm px-1">
        <span className="text-[#ccb893] flex-1 min-w-[200px]">{mw[feedbackKey]}</span>
        <span className="font-mono-tech t-xs font-semibold text-[#f5d280] shrink-0">
          {mw.wrappedCount(Math.min(giftIdx + (finished ? 1 : 0), GIFTS.length))}
        </span>
      </div>
    </div>
  );
};
