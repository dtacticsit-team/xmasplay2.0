import React, { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { useLanguage } from '../../i18n/LanguageContext';

interface ScanTarget {
  label: string;
  freq: number; // 1..6
  amp: number; // 20..85
  phase: number; // 0..100
}

const SCANS: ScanTarget[] = [
  { label: 'TOY INTEGRITY', freq: 3.0, amp: 60, phase: 25 },
  { label: 'NAUGHTY / NICE SEAL', freq: 4.5, amp: 45, phase: 65 },
  { label: 'SLEIGH WEIGHT CHECK', freq: 2.0, amp: 75, phase: 50 },
];

const FREQ_TOL = 0.12;
const AMP_TOL = 3;
const PHASE_TOL = 6;

interface InspectionMissionProps {
  onComplete: () => void;
}

export const InspectionMission: React.FC<InspectionMissionProps> = ({ onComplete }) => {
  const { t } = useLanguage();
  const mi = t.missions.inspection;
  const mb = t.missions.boiler;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scanIdx, setScanIdx] = useState(0);
  const [freq, setFreq] = useState(1.5);
  const [amp, setAmp] = useState(35);
  const [phase, setPhase] = useState(80);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [lockPulse, setLockPulse] = useState(0);

  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const target = SCANS[Math.min(scanIdx, SCANS.length - 1)];

  const freqOk = Math.abs(freq - target.freq) <= FREQ_TOL;
  const ampOk = Math.abs(amp - target.amp) <= AMP_TOL;
  const phaseOk = Math.abs(phase - target.phase) <= PHASE_TOL;
  const canLock = freqOk && ampOk && phaseOk && !locked && !finished;

  const matchPct = useMemo(() => {
    const fErr = Math.abs(freq - target.freq) / 5;
    const aErr = Math.abs(amp - target.amp) / 65;
    const pErr = Math.abs(phase - target.phase) / 100;
    const score = Math.max(0, 1 - (fErr * 0.45 + aErr * 0.35 + pErr * 0.2) * 1.45);
    return Math.round(score * 100);
  }, [freq, amp, phase, target]);

  // Live values for the CRT loop (no effect restarts when sliders move).
  const live = useRef({ freq, amp, phase, target, matchPct, locked });
  live.current = { freq, amp, phase, target, matchPct, locked };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let phaseT = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      phaseT += dt;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#071d16';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(72, 232, 165, 0.13)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const mid = h * 0.5;
      const t = phaseT;
      const { target: tg, freq: pf, amp: pa, phase: pp, matchPct: mp, locked: lk } = live.current;

      // Dashed amber reference trace
      ctx.beginPath();
      ctx.setLineDash([7, 6]);
      for (let x = 0; x <= w; x += 2) {
        const xn = x / w;
        const y = mid + Math.sin(xn * Math.PI * 2 * tg.freq + tg.phase * 0.0628 + t) * (tg.amp * 0.72);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#f5bd5c';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.setLineDash([]);

      // Player's live trace
      const good = mp >= 90;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const xn = x / w;
        const y = mid + Math.sin(xn * Math.PI * 2 * pf + pp * 0.0628 + t) * (pa * 0.72);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = lk ? '#4effb5' : good ? '#6fffc6' : '#4ee8f5';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = lk ? 18 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Sweep cursor
      const sweepX = (Math.sin(t * 1.4) * 0.5 + 0.5) * w;
      ctx.strokeStyle = 'rgba(110,255,200,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX, h);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const lockScan = () => {
    if (!canLock) return;
    audio.playScanPing(scanIdx);
    setLocked(true);
    setLockPulse((p) => p + 1);

    const timer = window.setTimeout(() => {
      if (scanIdx + 1 >= SCANS.length) {
        finishedRef.current = true;
        setFinished(true);
        audio.playMissionComplete();
        timersRef.current.push(window.setTimeout(() => completeRef.current(), 850));
      } else {
        const next = scanIdx + 1;
        // Start the next calibration slightly off-target so it requires tuning.
        setScanIdx(next);
        setFreq(SCANS[Math.max(0, next - 1)].freq);
        setAmp(SCANS[Math.max(0, next - 1)].amp);
        setPhase(SCANS[Math.max(0, next - 1)].phase);
        setLocked(false);
      }
    }, 720);
    timersRef.current.push(timer);
  };

  // Inline render function keeps the CRT at 60fps without remounting the sliders.
  const renderControl = ({
    label,
    valueText,
    value,
    targetValue,
    ok,
    min,
    max,
    step,
    onChange,
    unit,
  }: {
    label: string;
    valueText: string;
    value: number;
    targetValue: number;
    ok: boolean;
    min: number;
    max: number;
    step: number;
    onChange: (v: number) => void;
    unit: string;
  }) => {
    const tune = (delta: number) => {
      if (locked || finished) return;
      const next = Math.max(min, Math.min(max, Math.round((value + delta) / step) * step));
      onChange(next);
      audio.playValveRatchet(0.9 + next / 40);
    };

    return (
    <div
      className="p-3 rounded-xl border flex flex-col gap-2 transition-colors"
      style={{
        background: ok ? 'rgba(20,48,36,0.9)' : 'rgba(24,31,29,0.95)',
        borderColor: ok ? 'rgba(76,255,181,0.55)' : 'rgba(200,150,67,0.35)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-tech text-[10px] t-micro tracking-wider text-[#e8ca8a]">{label}</span>
        <span className="font-num text-[11px]" style={{ color: ok ? '#6ff5b8' : '#f0d7a0' }}>
          {valueText}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          if (locked || finished) return;
          onChange(Number(e.target.value));
          audio.playValveRatchet(0.85 + Number(e.target.value) / 60);
        }}
        aria-label={label}
        className="brass-slider w-full"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={locked || finished}
            onClick={() => tune(-step)}
            aria-label={mb.decreaseAria(label)}
            className="w-7 h-7 rounded bg-[#2e2219] border border-[#c89643]/40 text-[#f5dfb0] font-bold hover:bg-[#443123] cursor-pointer disabled:opacity-50"
          >
            −
          </button>
          <button
            type="button"
            disabled={locked || finished}
            onClick={() => tune(step)}
            aria-label={mb.increaseAria(label)}
            className="w-7 h-7 rounded bg-[#2e2219] border border-[#c89643]/40 text-[#f5dfb0] font-bold hover:bg-[#443123] cursor-pointer disabled:opacity-50"
          >
            +
          </button>
        </div>
        <span className="font-mono-tech text-[9px] t-micro text-[#cbb27f] text-right">
          {mi.targetLabel}{' '}
          <span className="font-num">
            {targetValue.toFixed(step < 1 ? 1 : 0)}
            {unit}
          </span>
          {ok && <span className="text-[#6ff5b8]"> ✓</span>}
        </span>
      </div>
    </div>
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* CRT Display */}
      <div className="relative rounded-xl border-2 border-[#3cd08b]/60 bg-[#06140f] overflow-hidden shadow-inner">
        <canvas ref={canvasRef} width={560} height={176} className="w-full h-40 sm:h-44 block" />
        <div className="absolute top-2 left-3 right-3 flex flex-wrap items-center justify-between gap-1 font-mono-tech text-[10px] sm:text-[11px] t-micro pointer-events-none">
          <span className="text-[#f5ca73]">
            <span className="font-num">{scanIdx + 1}/3</span> • {mi.scans[Math.min(scanIdx, 2)]}
          </span>
          <span className={locked ? 'text-[#5effb8] font-bold' : canLock ? 'text-[#f9df9a] font-bold' : 'text-[#89e8f5]'}>
            {locked ? mi.scanLocked : canLock ? mi.inTolerance : mi.matchPct(matchPct)}
          </span>
        </div>
        {lockPulse > 0 && (
          <span
            key={lockPulse}
            className="absolute inset-0 pointer-events-none border-2 border-[#4effb5]"
            style={{ animation: 'fadeIn 0.6s ease-out' }}
          />
        )}
      </div>

      {/* Explicit targets strip */}
      <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#101816]/85 border border-[#c89643]/30 px-3 py-2 font-mono-tech text-[10px] text-center">
        <div>
          <div className="text-[#9bbfa8] t-micro">{mi.freqShort}</div>
          <div className={`font-num ${freqOk ? 'text-[#6ff5b8] font-bold' : 'text-[#f5d9a0]'}`}>
            {target.freq.toFixed(1)} Hz
          </div>
        </div>
        <div>
          <div className="text-[#9bbfa8] t-micro">{mi.amp}</div>
          <div className={`font-num ${ampOk ? 'text-[#6ff5b8] font-bold' : 'text-[#f5d9a0]'}`}>
            {target.amp}%
          </div>
        </div>
        <div>
          <div className="text-[#9bbfa8] t-micro">{mi.phase}</div>
          <div className={`font-num ${phaseOk ? 'text-[#6ff5b8] font-bold' : 'text-[#f5d9a0]'}`}>
            {target.phase}°
          </div>
        </div>
      </div>

      {/* Three precision tuning controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {renderControl({
          label: mi.freq,
          valueText: `${freq.toFixed(1)} Hz`,
          value: freq,
          targetValue: target.freq,
          ok: freqOk,
          min: 1,
          max: 6,
          step: 0.1,
          onChange: setFreq,
          unit: ' Hz',
        })}
        {renderControl({
          label: mi.amp,
          valueText: `${Math.round(amp)}%`,
          value: amp,
          targetValue: target.amp,
          ok: ampOk,
          min: 20,
          max: 85,
          step: 1,
          onChange: setAmp,
          unit: '%',
        })}
        {renderControl({
          label: mi.phase,
          valueText: `${Math.round(phase)}°`,
          value: phase,
          targetValue: target.phase,
          ok: phaseOk,
          min: 0,
          max: 100,
          step: 1,
          onChange: setPhase,
          unit: '°',
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <span className="text-[11px] sm:text-xs t-sm text-[#bca57f] leading-relaxed">
          {finished
            ? mi.finishedHint
            : locked
              ? mi.lockedHint
              : canLock
                ? mi.canLockHint
                : mi.tuneHint}
        </span>
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <span className="font-mono-tech text-[10px] t-xs text-[#6cf5b8]">
            {mi.scansCount(Math.min(scanIdx + (finished ? 1 : 0), 3))}
          </span>
          <button
            type="button"
            onClick={lockScan}
            disabled={!canLock}
            className={`px-4 py-2 rounded-lg font-bold text-xs sm:text-sm t-btn cursor-pointer transition ${
              canLock ? 'brass-button animate-pulse-glow' : 'brass-panel text-[#9c8b6d]'
            }`}
          >
            {locked ? mi.btnLocked : mi.btnLock}
          </button>
        </div>
      </div>
    </div>
  );
};
