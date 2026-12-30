import React, { useEffect, useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { useLanguage } from '../../i18n/LanguageContext';

interface BoilerMissionProps {
  onComplete: () => void;
}

// Pressure dynamics: equilibrium = 20 + 0.95 * intake - 0.45 * release.
// Green "safe" band = 58..82 PSI. Damper removes needle turbulence.
const SAFE_MIN = 58;
const SAFE_MAX = 82;
const TARGET_CENTER = 70;

export const BoilerMission: React.FC<BoilerMissionProps> = ({ onComplete }) => {
  const { t, isTamil } = useLanguage();
  const mb = t.missions.boiler;
  const [intake, setIntake] = useState(30);
  const [release, setRelease] = useState(70);
  const [damper, setDamper] = useState(20);

  const [pressure, setPressure] = useState(34);
  const [stability, setStability] = useState(0);
  const [done, setDone] = useState(false);

  // Keep mutable simulation inputs/outputs in refs so the RAF loop never
  // restarts when the parent HUD re-renders or callbacks change identity.
  const valves = useRef({ intake, release, damper });
  const sim = useRef({ pressure: 34, stability: 0 });
  const doneRef = useRef(false);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const completedRef = useRef(false);
  const lastUiRef = useRef(0);

  valves.current = { intake, release, damper };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const started = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (!doneRef.current) {
        const { intake: inVal, release: relVal, damper: dampVal } = valves.current;
        const equilibrium = 20 + inVal * 0.95 - relVal * 0.45;
        const turbulence = ((100 - dampVal) / 100) * 13;
        const t = (now - started) / 1000;
        const wave =
          Math.sin(t * 1.9) * turbulence * 0.62 +
          Math.sin(t * 3.3 + 1.1) * turbulence * 0.38;
        const target = Math.max(0, Math.min(100, equilibrium + wave));

        const s = sim.current;
        // Smooth needle movement toward the coupled pressure target.
        s.pressure += (target - s.pressure) * Math.min(1, dt * 3.4);
        const inZone = s.pressure >= SAFE_MIN && s.pressure <= SAFE_MAX;
        s.stability = inZone
          ? Math.min(100, s.stability + dt * 40)
          : Math.max(0, s.stability - dt * 24);

        if (s.stability >= 100 && !completedRef.current) {
          completedRef.current = true;
          doneRef.current = true;
          setDone(true);
          audio.playSteamHiss(1);
          audio.playMissionComplete();
          setTimeout(() => completeRef.current(), 850);
        }

        // Throttle React UI updates to ~40fps while keeping the sim smooth.
        if (now - lastUiRef.current > 24) {
          lastUiRef.current = now;
          setPressure(s.pressure);
          setStability(s.stability);
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const equilibrium = 20 + intake * 0.95 - release * 0.45;
  const inZone = pressure >= SAFE_MIN && pressure <= SAFE_MAX;
  const steady = damper >= 92;
  const needleAngle = -125 + (Math.max(0, Math.min(100, pressure)) / 100) * 250;

  const tune = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    current: number,
    delta: number
  ) => {
    if (done) return;
    const next = Math.max(0, Math.min(100, Math.round((current + delta) * 10) / 10));
    setter(next);
    audio.playValveRatchet(0.8 + (next / 100) * 0.55);
  };

  const applyPreset = () => {
    if (done) return;
    setIntake(72);
    setRelease(38);
    setDamper(100);
    audio.playSwitchClunk(true);
    audio.playValveRatchet(1.1);
  };

  // Build the safe/danger gauge arcs geometrically (0 PSI = -125°, 100 = +125°).
  const polar = (psi: number, r = 72) => {
    const a = ((-125 + (psi / 100) * 250) * Math.PI) / 180;
    return { x: 100 + Math.sin(a) * r, y: 100 - Math.cos(a) * r };
  };
  const arcPath = (fromPsi: number, toPsi: number) => {
    const a = polar(fromPsi);
    const b = polar(toPsi);
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A 72 72 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  };

  // Rendered as a plain function (not a nested component) so the 40fps gauge
  // updates never remount the sliders or steal keyboard focus.
  const renderValveCard = ({
    label,
    sub,
    value,
    color,
    onChange,
  }: {
    label: string;
    sub: string;
    value: number;
    color: string;
    onChange: React.Dispatch<React.SetStateAction<number>>;
  }) => (
    <div
      className="flex flex-col items-center gap-2 p-2.5 sm:p-3 rounded-xl bg-[#1a130e]/92 border"
      style={{ borderColor: `${color}77` }}
    >
      <span className="font-mono-tech text-[10px] sm:text-[11px] t-micro tracking-widest uppercase text-[#e8ca8a] text-center leading-snug">
        {label}
      </span>

      <button
        type="button"
        aria-label={mb.rotateAria(label)}
        disabled={done}
        onClick={() => tune(onChange, value, 10)}
        className="relative w-[68px] h-[68px] sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-70"
        style={{ transform: `rotate(${(value / 100) * 260 - 40}deg)` }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
          <circle cx="50" cy="50" r="41" fill="none" stroke={color} strokeWidth="11" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <line x1="50" y1="10" x2="50" y2="90" stroke={color} strokeWidth="8" />
          <line x1="10" y1="50" x2="90" y2="50" stroke={color} strokeWidth="8" />
          <circle cx="50" cy="50" r="14" fill="#d4a24a" stroke="#36220a" strokeWidth="3" />
          <circle cx="50" cy="12" r="4.5" fill="#fff4d6" />
        </svg>
      </button>

      <div className="flex items-center gap-1 w-full">
        <button
          type="button"
          onClick={() => tune(onChange, value, -5)}
          disabled={done}
          aria-label={mb.decreaseAria(label)}
          className="w-7 h-7 rounded bg-[#2e2219] border border-[#c89643]/40 text-[#f5dfb0] font-bold hover:bg-[#443123] active:bg-[#553d29] cursor-pointer disabled:opacity-50 shrink-0"
        >
          −
        </button>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => {
            if (done) return;
            onChange(Number(e.target.value));
            audio.playValveRatchet(0.8 + (Number(e.target.value) / 100) * 0.5);
          }}
          aria-label={label}
          className="brass-slider flex-1 min-w-[34px]"
        />
        <button
          type="button"
          onClick={() => tune(onChange, value, 5)}
          disabled={done}
          aria-label={mb.increaseAria(label)}
          className="w-7 h-7 rounded bg-[#2e2219] border border-[#c89643]/40 text-[#f5dfb0] font-bold hover:bg-[#443123] active:bg-[#553d29] cursor-pointer disabled:opacity-50 shrink-0"
        >
          +
        </button>
      </div>

      <div className="flex items-center justify-between gap-1 w-full px-0.5">
        <span className="font-num text-[10px] text-[#f5dba4] shrink-0">{Math.round(value)}%</span>
        <span className="text-[9px] t-micro text-[#baa580] text-right leading-tight">{sub}</span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3.5">
      {/* Main analog gauge + stability panel */}
      <div
        className="flex flex-col sm:flex-row items-center justify-around gap-4 rounded-xl p-3 sm:p-4 border transition-colors"
        style={{
          borderColor: done ? '#52e6a4' : inZone ? '#3cd08b88' : '#c8964344',
          background: done
            ? 'linear-gradient(180deg,#14291f,#0e1c15)'
            : 'linear-gradient(180deg,#1a120d,#120c08)',
          boxShadow: inZone ? '0 0 32px rgba(60,208,139,0.18)' : 'none',
        }}
      >
        <div className="relative w-40 h-40 sm:w-44 sm:h-44 shrink-0">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <circle cx="100" cy="100" r="93" fill="#291d14" stroke="#d19d47" strokeWidth="7" />
            <circle cx="100" cy="100" r="79" fill="#f3e5c7" />

            {/* Low band */}
            <path d={arcPath(0, SAFE_MIN)} fill="none" stroke="#c78a4a" strokeWidth="14" opacity="0.9" />
            {/* Safe zone — wide, obvious emerald band */}
            <path d={arcPath(SAFE_MIN, SAFE_MAX)} fill="none" stroke="#2ea86f" strokeWidth="18" />
            <path
              d={arcPath(SAFE_MIN, SAFE_MAX)}
              fill="none"
              stroke="#7bf3b7"
              strokeWidth="3"
              strokeDasharray="5 4"
              opacity="0.9"
            />
            {/* Danger band */}
            <path d={arcPath(SAFE_MAX, 100)} fill="none" stroke="#cf3c38" strokeWidth="14" opacity="0.9" />

            {Array.from({ length: 11 }).map((_, i) => {
              const psi = i * 10;
              const p1 = polar(psi, 58);
              const p2 = polar(psi, 72);
              return (
                <line
                  key={i}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#3a2818"
                  strokeWidth={i % 5 === 0 ? 3.5 : 2}
                />
              );
            })}
            {[0, 50, 100].map((psi) => {
              const p = polar(psi, 45);
              return (
                <text
                  key={psi}
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  fill="#5d4327"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {psi}
                </text>
              );
            })}

            <text x="100" y="154" textAnchor="middle" fill="#3a2818" fontSize="17" fontWeight="800" fontFamily="JetBrains Mono">
              {Math.round(pressure)} PSI
            </text>
            <text
              x="100"
              y="170"
              textAnchor="middle"
              fill={inZone ? '#1d7d4e' : '#a8362a'}
              fontSize={isTamil ? '6.6' : '9'}
              fontWeight="800"
              letterSpacing={isTamil ? '0' : '1'}
              fontFamily={isTamil ? '"Noto Sans Tamil", sans-serif' : '"Plus Jakarta Sans", sans-serif'}
            >
              {inZone ? mb.safeZone : pressure < SAFE_MIN ? mb.lowSteam : mb.overpressure}
            </text>

            <g transform={`rotate(${needleAngle.toFixed(2)} 100 100)`}>
              <polygon points="96,104 104,104 100,26" fill="#b82727" />
              <polygon points="100,26 97,40 103,40" fill="#ffd27d" />
              <circle cx="100" cy="100" r="10" fill="#2e2015" stroke="#c89643" strokeWidth="3" />
              <circle cx="100" cy="100" r="3" fill="#f5d27a" />
            </g>
          </svg>

          {/* Safe band legend */}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0f1c15]/90 border border-[#3cd08b]/60 px-2.5 py-0.5 font-mono-tech text-[9px] t-micro tracking-wider text-[#82f0ba]">
            {mb.safeRange(SAFE_MIN, SAFE_MAX)}
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-start gap-2 w-full sm:w-auto sm:flex-1 sm:pl-2">
          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
            <span className="font-mono-tech text-[11px] t-xs tracking-widest uppercase text-[#e6c483]">
              {mb.pressureLock}
            </span>
            {steady && (
              <span className="px-1.5 py-0.5 rounded bg-[#173a2b] border border-[#3cd08b]/40 text-[9px] t-micro text-[#7df0b8] font-mono-tech">
                {mb.steady}
              </span>
            )}
          </div>

          <div className="w-full sm:w-52 h-3.5 rounded-full bg-[#10181a] border border-[#c89643]/50 overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-100"
              style={{
                width: `${stability}%`,
                background: done
                  ? 'linear-gradient(90deg,#35c987,#8fffc7)'
                  : inZone
                    ? 'linear-gradient(90deg,#2fb879,#7ff2bc)'
                    : 'linear-gradient(90deg,#b86f2e,#f2be5c)',
                boxShadow: inZone ? '0 0 12px rgba(80,240,160,0.55)' : 'none',
              }}
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-num text-2xl font-bold text-[#f7e7c4]">
              {Math.round(stability)}%
            </span>
            <span className="text-[10px] t-xs text-[#baa580]">
              {done ? mb.furnaceOnline : mb.holdSteady}
            </span>
          </div>

          <div className="text-[11px] sm:text-xs t-sm leading-relaxed text-[#ccb792] max-w-[260px] text-center sm:text-left">
            {done ? (
              <span className="text-[#7df0b8] font-semibold">{mb.doneMessage}</span>
            ) : (
              <>
                {mb.equilibriumPrefix}{' '}
                <span className="font-num text-[#f2d391]">{Math.round(equilibrium)} PSI</span>.{' '}
                {equilibrium < SAFE_MIN
                  ? mb.tipLow
                  : equilibrium > SAFE_MAX
                    ? mb.tipHigh
                    : mb.tipInRange}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={applyPreset}
            disabled={done}
            className="mt-0.5 text-[10px] t-xs font-mono-tech tracking-wider uppercase text-[#c8b28a] underline decoration-dotted underline-offset-2 hover:text-[#f5dfb0] disabled:opacity-40 cursor-pointer"
          >
            {mb.presetButton}
          </button>
        </div>
      </div>

      {/* Three responsive valve controls */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2 sm:gap-3">
        {renderValveCard({ label: mb.intake, sub: mb.intakeSub, value: intake, color: '#cf443c', onChange: setIntake })}
        {renderValveCard({ label: mb.release, sub: mb.releaseSub, value: release, color: '#3b82b8', onChange: setRelease })}
        {renderValveCard({ label: mb.damper, sub: mb.damperSub, value: damper, color: '#d99f3d', onChange: setDamper })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs t-xs px-1">
        <span className="text-[#bca57f] flex-1 min-w-[200px]">{mb.footerHint(TARGET_CENTER)}</span>
        <span className="font-mono-tech font-semibold shrink-0" style={{ color: inZone ? '#6cf5b8' : '#f5d280' }}>
          {inZone ? mb.holding : mb.tuning}
        </span>
      </div>
    </div>
  );
};
