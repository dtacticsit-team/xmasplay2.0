import React, { useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { useLanguage } from '../../i18n/LanguageContext';

type JamId = 'crate' | 'coal' | 'cane' | 'gear';

interface JamItem {
  id: JamId;
  x: number; // percent 0..100 inside arena
  y: number;
  rot: number;
  metal: boolean;
  cleared: boolean;
}

interface AssemblyMissionProps {
  onComplete: () => void;
}

export const AssemblyMission: React.FC<AssemblyMissionProps> = ({ onComplete }) => {
  const { t } = useLanguage();
  const ma = t.missions.assembly;
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [items, setItems] = useState<JamItem[]>([
    { id: 'crate', x: 34, y: 49, rot: -8, metal: false, cleared: false },
    { id: 'coal', x: 52, y: 42, rot: 14, metal: false, cleared: false },
    { id: 'cane', x: 65, y: 54, rot: -26, metal: false, cleared: false },
    { id: 'gear', x: 46, y: 60, rot: 22, metal: true, cleared: false },
  ]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const finishedRef = useRef(false);

  const clearedCount = items.filter((i) => i.cleared).length;

  const markCleared = (id: string) => {
    if (finishedRef.current) return;
    const target = items.find((it) => it.id === id);
    if (!target || target.cleared) return;
    audio.playTossClatter(target.metal);
    const next = items.map((it) => (it.id === id ? { ...it, cleared: true } : it));
    setItems(next);
    setDragging(null);
    if (next.every((it) => it.cleared)) {
      finishedRef.current = true;
      setFinished(true);
      setTimeout(() => onComplete(), 650);
    }
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    const item = items.find((it) => it.id === dragging);
    setDragging(null);
    if (item && (item.y < 24 || item.y > 76 || item.x < 8 || item.x > 92)) {
      markCleared(item.id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    setItems((prev) =>
      prev.map((it) => (it.id === dragging ? { ...it, x: xPct, y: yPct } : it))
    );

    // Clear once dragged off belt track (top/bottom discard chutes!)
    if (yPct < 24 || yPct > 76 || xPct < 8 || xPct > 92) {
      setDragging(null);
      markCleared(dragging);
    }
  };

  const renderSvgProp = (id: string) => {
    if (id === 'crate') {
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-xl">
          <rect x="10" y="12" width="60" height="56" rx="5" fill="#9c6a38" stroke="#472b11" strokeWidth="4" />
          <line x1="12" y1="28" x2="68" y2="28" stroke="#613d1c" strokeWidth="3" />
          <line x1="12" y1="50" x2="68" y2="50" stroke="#613d1c" strokeWidth="3" />
          <line x1="14" y1="14" x2="66" y2="66" stroke="#c78e52" strokeWidth="6" opacity="0.6" />
          <circle cx="20" cy="20" r="2.5" fill="#d9c2a3" />
          <circle cx="60" cy="60" r="2.5" fill="#d9c2a3" />
        </svg>
      );
    }
    if (id === 'coal') {
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-xl">
          <path
            d="M 28 20 Q 40 8 52 20 L 62 56 Q 62 72 40 72 Q 18 72 18 56 Z"
            fill="#2a2d33"
            stroke="#594a3c"
            strokeWidth="3.5"
          />
          <rect x="28" y="20" width="24" height="6" rx="3" fill="#b38850" />
          <circle cx="34" cy="44" r="6" fill="#434852" />
          <circle cx="46" cy="52" r="5" fill="#3a3e47" />
        </svg>
      );
    }
    if (id === 'cane') {
      return (
        <svg viewBox="0 0 90 90" className="w-full h-full drop-shadow-xl">
          <path
            d="M 22 72 L 54 24 C 60 14 74 18 72 30"
            fill="none"
            stroke="#faf3ed"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M 22 72 L 54 24 C 60 14 74 18 72 30"
            fill="none"
            stroke="#c93035"
            strokeWidth="15"
            strokeDasharray="10 12"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-xl">
        <circle cx="40" cy="40" r="26" fill="#c79134" stroke="#593a09" strokeWidth="4" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <rect
              key={i}
              x="34"
              y="4"
              width="12"
              height="16"
              rx="2"
              fill="#e3b154"
              stroke="#593a09"
              strokeWidth="2.5"
              transform={`rotate(${(a * 180) / Math.PI} 40 40)`}
            />
          );
        })}
        <circle cx="40" cy="40" r="11" fill="#231c15" stroke="#f5d58e" strokeWidth="3" />
      </svg>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={arenaRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (dragging) handlePointerUp();
        }}
        className="relative h-72 sm:h-80 rounded-xl border border-[#c89643]/45 overflow-hidden bg-[#1a1510] touch-none select-none"
      >
        {/* Top & bottom discard zone bins */}
        <div className="absolute inset-x-0 top-0 h-[22%] bg-[#1d3026]/65 border-b border-dashed border-[#4ee39d]/50 flex items-center justify-center px-2 text-center">
          <span className="font-mono-tech text-[11px] t-xs tracking-[0.2em] uppercase text-[#7ef2ba]/85">
            {ma.dropTop}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[#1d3026]/65 border-t border-dashed border-[#4ee39d]/50 flex items-center justify-center px-2 text-center">
          <span className="font-mono-tech text-[11px] t-xs tracking-[0.2em] uppercase text-[#7ef2ba]/85">
            {ma.dropBottom}
          </span>
        </div>

        {/* Slatted wooden moving conveyor track */}
        <div
          className="absolute inset-x-0 top-[24%] bottom-[24%] flex items-center overflow-hidden border-y-4 border-[#9e7330] px-2"
          style={{
            background: finished
              ? 'repeating-linear-gradient(90deg, #323940 0px, #323940 28px, #4e565e 28px, #4e565e 32px)'
              : 'repeating-linear-gradient(90deg, #272b30 0px, #272b30 28px, #3f454c 28px, #3f454c 32px)',
          }}
        >
          {finished && (
            <div className="w-full text-center font-mono-tech text-sm t-sm tracking-[0.25em] text-[#78f5b8] uppercase animate-pulse">
              {ma.beltRunning}
            </div>
          )}
        </div>

        {/* Draggable jam obstructions */}
        {items.map((item) => {
          if (item.cleared) return null;
          const isDrag = dragging === item.id;
          const label = ma.items[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                audio.playUiClick();
                setDragging(item.id);
              }}
              onDoubleClick={() => markCleared(item.id)}
              title={ma.dragTitle(label)}
              className="absolute w-20 h-20 -ml-10 -mt-10 flex items-center justify-center cursor-grab active:cursor-grabbing transition-transform"
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `rotate(${item.rot}deg) scale(${isDrag ? 1.12 : 1})`,
                zIndex: isDrag ? 30 : 10,
              }}
            >
              {renderSvgProp(item.id)}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5 px-1">
        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-1 rounded-md border px-2 py-1 ${
              item.cleared
                ? 'border-[#3cd08b]/40 bg-[#142e23]/70'
                : 'border-[#c89643]/30 bg-[#201811]/80'
            }`}
          >
            <span className={`text-[10px] sm:text-[11px] t-xs leading-snug ${item.cleared ? 'text-[#7df0b8]' : 'text-[#d8c3a0]'}`}>
              {item.cleared ? '✓ ' : '• '}
              {ma.items[item.id]}
            </span>
            {!item.cleared && (
              <button
                type="button"
                onClick={() => markCleared(item.id)}
                className="shrink-0 rounded bg-[#3a2a1b] border border-[#c89643]/40 px-2 py-0.5 text-[9px] t-micro font-semibold text-[#f5dfb0] hover:bg-[#4f3925] cursor-pointer"
              >
                {ma.toss}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm t-sm px-1">
        <span className="text-[#ccb893] flex-1 min-w-[200px]">
          {finished ? ma.doneHint : ma.activeHint}
        </span>
        <span className="font-mono-tech t-xs font-semibold text-[#f5d280] shrink-0">
          {ma.clearedCount(clearedCount)}
        </span>
      </div>
    </div>
  );
};
