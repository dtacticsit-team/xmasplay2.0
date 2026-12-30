import {
  CheckCircle2,
  ClipboardList,
  Eye,
  LocateFixed,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { ROOM_ORDER, ROOMS } from '../game/factoryData';
import { HudSnapshot, RoomId } from '../game/types';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandFooter, LegalDocKind } from './BrandFooter';

interface GameHUDProps {
  hud: HudSnapshot;
  onNavigateRoom: (roomId: RoomId) => void;
  onInteract: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onOpenLegal: (doc: LegalDocKind) => void;
  onJoystick: (dx: number, dy: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  onNavigateRoom,
  onInteract,
  onToggleCamera,
  onToggleMute,
  onOpenSettings,
  onTogglePause,
  onRestart,
  onOpenLegal,
  onJoystick,
}) => {
  const { t, isTamil } = useLanguage();
  // Start collapsed on narrow portrait phones so the factory world stays spacious
  const [clipboardOpen, setClipboardOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 768 && window.innerHeight >= 500
  );
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyActiveRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActiveRef.current) return;
    e.stopPropagation();
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyActiveRef.current = false;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const updateJoy = (clientX: number, clientY: number) => {
    const rect = joyBaseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const nearbyRoom = hud.nearbyMission ? ROOMS[hud.nearbyMission] : null;
  const toastText = hud.toast ? t.toasts[hud.toast.key] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 pt-safe pb-safe">
      {/* Top Row: Clipboard (Left) + Toast (Center) + Factory Output & Controls (Right) */}
      <div className="flex items-start justify-between gap-2 min-w-0">
        {/* Mission Clipboard */}
        <div className="pointer-events-auto flex flex-col items-start min-w-0 max-w-[52vw] sm:max-w-none">
          <button
            type="button"
            onClick={() => setClipboardOpen((o) => !o)}
            className="brass-panel rounded-xl px-2.5 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 text-xs t-xs font-semibold text-[#fae3aa] hover:brightness-110 transition cursor-pointer"
          >
            <ClipboardList size={15} className="text-[#f0ca7d] shrink-0" />
            <span className="font-mono-tech tracking-wider uppercase truncate">
              {t.hud.shiftTasks}
            </span>
            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#142e23] border border-[#3cd08b]/40 font-num text-[11px] text-[#74f5b8] shrink-0">
              {hud.completedCount}/6
            </span>
          </button>

          {clipboardOpen && (
            <div
              className={`mt-2 brass-panel rounded-xl p-2 sm:p-2.5 flex flex-col gap-1 max-h-[58dvh] modal-scroll ${
                isTamil ? 'w-48 sm:w-60' : 'w-44 sm:w-56'
              }`}
            >
              {ROOM_ORDER.map((id) => {
                const room = ROOMS[id];
                const rt = t.rooms[id];
                const done = hud.completed[id];
                const active = hud.currentRoom === id;
                const lockedLoading = id === 'loading' && hud.completedCount < 5;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onNavigateRoom(id);
                      if (window.innerWidth < 768) setClipboardOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs t-xs transition cursor-pointer ${
                      done
                        ? 'bg-[#173628]/70 text-[#8ef2c1]'
                        : active
                          ? 'bg-[#402e1e]/85 text-[#fff1cf] border border-[#f0ca7d]/50'
                          : 'hover:bg-[#332418]/75 text-[#dfd0b4]'
                    }`}
                  >
                    <span className="shrink-0">
                      {done ? (
                        <CheckCircle2 size={14} className="text-[#45e59d]" />
                      ) : (
                        <span
                          className="block w-3.5 h-3.5 rounded-full border-2"
                          style={{
                            borderColor: lockedLoading ? '#8c7258' : room.accentColor,
                            backgroundColor: active ? `${room.accentColor}44` : 'transparent',
                          }}
                        />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div
                        className={`font-semibold leading-snug ${
                          done ? 'line-through opacity-80' : ''
                        }`}
                      >
                        {rt.shortName}
                      </div>
                    </div>
                  </button>
                );
              })}
              <div className="pt-1 mt-0.5 border-t border-[#c89643]/20 text-[10px] t-micro text-[#bba782] px-1 leading-snug">
                {t.hud.clickTaskHint}
              </div>
            </div>
          )}
        </div>

        {/* Center Status Toast (Desktop/Tablet) */}
        {hud.toast && toastText && (
          <div
            key={hud.toast.id}
            className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-full brass-panel text-xs t-sm font-medium text-[#fbf1dc] shadow-xl max-w-md text-center animate-float-slow"
            style={{ borderColor: `${hud.toast.accent}99` }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: hud.toast.accent }}
            />
            <span>{toastText}</span>
          </div>
        )}

        {/* Right: Output Gauge, Gifts/s & Utility Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          <div className="brass-panel rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-end leading-none">
              <span className="font-mono-tech text-[8.5px] sm:text-[9px] t-micro tracking-[0.14em] uppercase text-[#c9b084] text-right">
                {t.hud.factoryOutput}
              </span>
              <span
                className="font-num text-base sm:text-xl font-bold mt-0.5"
                style={{
                  color: hud.outputPercent === 100 ? '#6ef5b7' : '#f7d88b',
                }}
              >
                {hud.outputPercent}%
              </span>
            </div>

            <div className="w-px h-6 sm:h-7 bg-[#c89643]/30" />

            <div className="flex flex-col items-end leading-none">
              <span className="font-mono-tech text-[8.5px] sm:text-[9px] t-micro tracking-[0.14em] uppercase text-[#c9b084] text-right">
                {t.hud.giftsPerSec}
              </span>
              <span className="font-num text-base sm:text-xl font-bold text-[#fbf2dc] mt-0.5">
                {hud.giftsPerSec.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onToggleCamera}
              disabled={hud.phase === 'mission'}
              title={t.hud.toggleCameraTitle}
              aria-label={t.hud.toggleCameraTitle}
              className="brass-panel rounded-lg px-2 sm:px-2.5 py-2 text-xs t-xs font-medium text-[#f2dfb3] hover:brightness-115 flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {hud.cameraMode === 'overview' ? <LocateFixed size={15} /> : <Eye size={15} />}
              <span className="hidden md:inline">
                {hud.cameraMode === 'overview' ? t.hud.follow : t.hud.overview}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={t.hud.toggleAudioTitle}
              aria-label={t.hud.toggleAudioTitle}
              className="brass-panel rounded-lg p-2 text-[#f2dfb3] hover:brightness-115 cursor-pointer"
            >
              {hud.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title={t.hud.settingsTitle}
              aria-label={t.hud.settingsTitle}
              className="brass-panel rounded-lg p-2 text-[#f2dfb3] hover:brightness-115 cursor-pointer"
            >
              <Settings size={15} />
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              title={t.hud.pauseTitle}
              aria-label={t.hud.pauseTitle}
              className="brass-panel rounded-lg p-2 text-[#f2dfb3] hover:brightness-115 cursor-pointer"
            >
              {hud.phase === 'paused' ? <Play size={15} /> : <Pause size={15} />}
            </button>

            <button
              type="button"
              onClick={onRestart}
              title={t.hud.restartTitle}
              aria-label={t.hud.restartTitle}
              className="brass-panel rounded-lg p-2 text-[#f2dfb3] hover:brightness-115 cursor-pointer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Compact mobile/tablet toast */}
      {hud.toast && toastText && hud.phase === 'playing' && (
        <div
          key={`m-${hud.toast.id}`}
          className="lg:hidden self-center mt-2 flex items-center gap-2 px-3.5 py-1.5 rounded-full brass-panel text-[11px] t-xs font-medium text-[#fbf1dc] shadow-xl max-w-[90vw] text-center"
          style={{ borderColor: `${hud.toast.accent}99` }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: hud.toast.accent }}
          />
          <span className="leading-snug">{toastText}</span>
        </div>
      )}

      {/* Bottom area: Joystick + FIX prompt + Controls hint + slim D'Tactics IT footer */}
      <div className="flex flex-col gap-1.5 mt-auto">
        <div className="flex items-end justify-between gap-2">
          {/* Touch Virtual Joystick (visible on touch or compact viewports) */}
          <div
            className={`pointer-events-auto shrink-0 ${hud.isTouch ? 'block' : 'block sm:hidden'}`}
          >
            <div
              ref={joyBaseRef}
              onPointerDown={handleJoyStart}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#1a1410]/65 border-2 border-[#c89643]/55 backdrop-blur-sm touch-none flex items-center justify-center"
            >
              <div
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#f0ca7d] to-[#b5812d] border-2 border-[#fff0cf] shadow-lg pointer-events-none"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>
          </div>

          {/* Contextual FIX CTA Button */}
          <div className="flex-1 flex justify-center min-w-0">
            {nearbyRoom && !hud.completed[nearbyRoom.id] && hud.phase === 'playing' && (
              <button
                type="button"
                onClick={onInteract}
                className="pointer-events-auto brass-button animate-pulse-glow rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base t-btn font-bold cursor-pointer max-w-full"
              >
                <Wrench size={17} className="shrink-0" />
                <span className="truncate">
                  {t.hud.fixStation(t.rooms[nearbyRoom.id].shortName)}
                </span>
                <span className="hidden sm:inline font-num text-[11px] px-1.5 py-0.5 rounded bg-[#211509]/25 border border-[#211509]/30 shrink-0">
                  E / Space
                </span>
              </button>
            )}
          </div>

          {/* Subtle desktop controls caption */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg brass-panel text-[11px] t-xs text-[#cbb690] shrink-0">
            <span>{t.hud.controlsMove}</span>
            <span className="opacity-40">•</span>
            <span>{t.hud.controlsRun}</span>
            <span className="opacity-40">•</span>
            <span>{t.hud.controlsMap}</span>
          </div>
        </div>

        {/* Tasteful unobtrusive game interface footer */}
        <div className="flex justify-center">
          <div className="pointer-events-auto rounded-full bg-[#0e0a07]/72 border border-[#c89643]/25 px-3 py-0.5 backdrop-blur-sm">
            <BrandFooter onOpenLegal={onOpenLegal} compact />
          </div>
        </div>
      </div>
    </div>
  );
};
