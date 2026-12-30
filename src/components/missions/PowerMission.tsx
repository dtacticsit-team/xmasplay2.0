import React, { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { useLanguage } from '../../i18n/LanguageContext';

interface WireDef {
  id: string;
  color: string;
  glow: string;
  label: string;
  glyph: string;
}

const WIRES: WireDef[] = [
  { id: 'red', color: '#e04f4f', glow: '#ff8a8a', label: 'A', glyph: '◆' },
  { id: 'blue', color: '#3b82f6', glow: '#93c5fd', label: 'B', glyph: '●' },
  { id: 'green', color: '#31c48d', glow: '#84e1bc', label: 'C', glyph: '▲' },
  { id: 'amber', color: '#f2b84b', glow: '#fde68a', label: 'D', glyph: '■' },
];

interface PowerMissionProps {
  onComplete: () => void;
}

export const PowerMission: React.FC<PowerMissionProps> = ({ onComplete }) => {
  const { t } = useLanguage();
  const mp = t.missions.power;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const shuffledRight = useMemo(() => {
    const arr = [...WIRES];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    // Guarantee at least one wire is displaced
    if (arr.every((w, idx) => w.id === WIRES[idx].id)) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  }, []);

  const [connections, setConnections] = useState<Record<string, boolean>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cursorPt, setCursorPt] = useState<{ x: number; y: number }>({ x: 200, y: 150 });
  const [sparkAt, setSparkAt] = useState<{ x: number; y: number; ok: boolean; key: number } | null>(null);
  const [finished, setFinished] = useState(false);
  const finishedRef = useRef(false);

  const leftY = (idx: number) => 56 + idx * 72;
  const rightY = (idx: number) => 56 + idx * 72;

  const toSvgPt = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * 560,
      y: ((clientY - rect.top) / rect.height) * 320,
    };
  };

  const triggerSpark = (x: number, y: number, ok: boolean) => {
    setSparkAt({ x, y, ok, key: Date.now() });
    setTimeout(() => setSparkAt(null), 420);
  };

  const attemptConnect = (leftId: string, rightId: string, rIdx: number) => {
    if (connections[leftId] || finishedRef.current) return;
    if (leftId === rightId) {
      audio.playWireSnap(true);
      const next = { ...connections, [leftId]: true };
      setConnections(next);
      setDraggingId(null);
      setSelectedId(null);
      triggerSpark(472, rightY(rIdx), true);

      if (Object.keys(next).length === WIRES.length) {
        finishedRef.current = true;
        setFinished(true);
        setTimeout(() => onComplete(), 650);
      }
    } else {
      audio.playWireSnap(false);
      triggerSpark(472, rightY(rIdx), false);
      setDraggingId(null);
    }
  };

  // Keep the latest handler available to the window-level drag listeners.
  const attemptRef = useRef(attemptConnect);
  attemptRef.current = attemptConnect;

  // Pointer-captured dragging: works on touch even when the finger leaves the SVG.
  useEffect(() => {
    if (!draggingId) return;
    const move = (e: PointerEvent) => setCursorPt(toSvgPt(e.clientX, e.clientY));
    const up = (e: PointerEvent) => {
      const pt = toSvgPt(e.clientX, e.clientY);
      let matchedIdx = -1;
      shuffledRight.forEach((_rw, idx) => {
        if (Math.hypot(pt.x - 472, pt.y - rightY(idx)) < 44) matchedIdx = idx;
      });
      if (matchedIdx !== -1) {
        attemptRef.current(draggingId, shuffledRight[matchedIdx].id, matchedIdx);
      } else {
        setDraggingId(null);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [draggingId, shuffledRight]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    setCursorPt(toSvgPt(e.clientX, e.clientY));
  };

  const handlePointerUp = () => {
    // Window-level listeners handle the actual drop so drags survive leaving the SVG.
    if (!draggingId) return;
  };

  const resetWires = () => {
    if (finished) return;
    setConnections({});
    setSelectedId(null);
    setDraggingId(null);
    audio.playUiClick();
  };

  const connectedCount = Object.keys(connections).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-xl border border-[#c89643]/40 bg-[#12171c] overflow-hidden shadow-inner">
        <svg
          ref={svgRef}
          viewBox="0 0 560 320"
          className="w-full h-auto block touch-none select-none"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {/* Steel cabinet interior plate */}
          <defs>
            <pattern id="grid-bg" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="560" height="320" fill="#171d23" />
          <rect width="560" height="320" fill="url(#grid-bg)" />

          {/* Copper left & right terminal rails */}
          <rect x="26" y="22" width="84" height="276" rx="10" fill="#2b211a" stroke="#b38337" strokeWidth="2" />
          <rect x="450" y="22" width="84" height="276" rx="10" fill="#2b211a" stroke="#b38337" strokeWidth="2" />

          {/* Connected braided wires */}
          {WIRES.map((wire, lIdx) => {
            if (!connections[wire.id]) return null;
            const rIdx = shuffledRight.findIndex((w) => w.id === wire.id);
            const y1 = leftY(lIdx);
            const y2 = rightY(rIdx);
            const sag = 34;
            return (
              <g key={`done-${wire.id}`}>
                <path
                  d={`M 88 ${y1} C 220 ${y1 + sag}, 340 ${y2 + sag}, 472 ${y2}`}
                  fill="none"
                  stroke="rgba(0,0,0,0.5)"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                <path
                  d={`M 88 ${y1} C 220 ${y1 + sag}, 340 ${y2 + sag}, 472 ${y2}`}
                  fill="none"
                  stroke={wire.color}
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d={`M 88 ${y1} C 220 ${y1 + sag}, 340 ${y2 + sag}, 472 ${y2}`}
                  fill="none"
                  stroke={wire.glow}
                  strokeWidth="2.5"
                  strokeDasharray="8 10"
                  opacity="0.85"
                />
              </g>
            );
          })}

          {/* Currently dragged live wire */}
          {draggingId && (() => {
            const lIdx = WIRES.findIndex((w) => w.id === draggingId);
            const wire = WIRES[lIdx];
            const y1 = leftY(lIdx);
            const mx = (88 + cursorPt.x) * 0.5;
            const my = (y1 + cursorPt.y) * 0.5 + 32;
            return (
              <g>
                <path
                  d={`M 88 ${y1} Q ${mx} ${my}, ${cursorPt.x} ${cursorPt.y}`}
                  fill="none"
                  stroke={wire.color}
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <circle cx={cursorPt.x} cy={cursorPt.y} r="9" fill={wire.glow} stroke="#fff" strokeWidth="2" />
              </g>
            );
          })()}

          {/* Left terminals */}
          {WIRES.map((wire, idx) => {
            const y = leftY(idx);
            const done = !!connections[wire.id];
            const active = draggingId === wire.id || selectedId === wire.id;
            return (
              <g
                key={`left-${wire.id}`}
                style={{ cursor: done ? 'default' : 'grab' }}
                onPointerDown={(e) => {
                  if (done) return;
                  e.stopPropagation();
                  audio.playUiClick();
                  setDraggingId(wire.id);
                  setSelectedId(wire.id);
                  setCursorPt(toSvgPt(e.clientX, e.clientY));
                }}
              >
                <rect x="38" y={y - 18} width="52" height="36" rx="6" fill="#17110d" stroke={active ? '#fff' : wire.color} strokeWidth={active ? 3 : 2} />
                <text x="58" y={y + 6} fill={wire.glow} fontSize="18" fontWeight="700" textAnchor="middle">
                  {wire.glyph}
                </text>
                <circle cx="88" cy={y} r="13" fill={done ? wire.color : '#222830'} stroke={wire.color} strokeWidth="3.5" />
                {active && <circle cx="88" cy={y} r="19" fill="none" stroke={wire.glow} strokeWidth="2" opacity="0.7" />}
              </g>
            );
          })}

          {/* Right sockets */}
          {shuffledRight.map((wire, idx) => {
            const y = rightY(idx);
            const done = !!connections[wire.id];
            return (
              <g
                key={`right-${wire.id}`}
                style={{ cursor: done ? 'default' : 'pointer' }}
                onPointerDown={() => {
                  if (selectedId && !done) {
                    attemptConnect(selectedId, wire.id, idx);
                  }
                }}
              >
                <rect x="470" y={y - 18} width="52" height="36" rx="6" fill="#17110d" stroke={wire.color} strokeWidth="2" />
                <text x="502" y={y + 6} fill={wire.glow} fontSize="18" fontWeight="700" textAnchor="middle">
                  {wire.glyph}
                </text>
                <circle
                  cx="472"
                  cy={y}
                  r="13"
                  fill={done ? wire.color : '#1b2026'}
                  stroke={done ? '#fff' : wire.color}
                  strokeWidth="3.5"
                />
                {done && <circle cx="472" cy={y} r="5" fill="#fff" />}
              </g>
            );
          })}

          {/* Spark burst feedback */}
          {sparkAt && (
            <g key={sparkAt.key}>
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i / 8) * Math.PI * 2;
                return (
                  <line
                    key={i}
                    x1={sparkAt.x + Math.cos(a) * 6}
                    y1={sparkAt.y + Math.sin(a) * 6}
                    x2={sparkAt.x + Math.cos(a) * 28}
                    y2={sparkAt.y + Math.sin(a) * 28}
                    stroke={sparkAt.ok ? '#7af5be' : '#ff994f'}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm t-sm px-1">
        <span className="text-[#ccb893] flex-1 min-w-[200px]">
          {finished ? mp.doneHint : mp.activeHint}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          {!finished && connectedCount > 0 && (
            <button
              type="button"
              onClick={resetWires}
              className="text-[10px] t-xs font-mono-tech tracking-wider uppercase text-[#bfa57a] underline decoration-dotted underline-offset-2 hover:text-[#f5dfb0] cursor-pointer"
            >
              {mp.reset}
            </button>
          )}
          <span className="font-mono-tech t-xs font-semibold text-[#f5d280]">
            {mp.wiredCount(connectedCount)}
          </span>
        </div>
      </div>
    </div>
  );
};
