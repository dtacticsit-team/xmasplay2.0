import {
  CheckCircle2,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { initAnalyticsOnce, trackEvent } from './analytics/dtAnalytics';
import { BrandFooter, LegalDocKind } from './components/BrandFooter';
import { ChristmasFinale } from './components/ChristmasFinale';
import { loadFinaleSprites } from './components/finaleSprites';
import { DesktopRecommendModal } from './components/DesktopRecommendModal';
import { GameHUD } from './components/GameHUD';
import { LanguageModal } from './components/LanguageModal';
import { LegalModal } from './components/LegalModal';
import { MissionOverlay } from './components/MissionOverlay';
import { AssemblyMission } from './components/missions/AssemblyMission';
import { BoilerMission } from './components/missions/BoilerMission';
import { InspectionMission } from './components/missions/InspectionMission';
import { LoadingDockMission } from './components/missions/LoadingDockMission';
import { PowerMission } from './components/missions/PowerMission';
import { WrappingMission } from './components/missions/WrappingMission';
import { SettingsModal } from './components/SettingsModal';
import { audio } from './game/audio';
import { NorthPoleGameEngine } from './game/engine';
import { HudSnapshot, RoomId } from './game/types';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  completed: {
    power: false,
    boiler: false,
    assembly: false,
    wrapping: false,
    inspection: false,
    loading: false,
  },
  completedCount: 0,
  outputPercent: 0,
  giftsPerSec: 0,
  totalGiftsLoaded: 0,
  currentRoom: 'power',
  nearbyMission: null,
  activeMission: null,
  cameraMode: 'overview',
  muted: false,
  toast: null,
  shiftTimeSec: 0,
  isTouch: false,
};

function GameShell() {
  const {
    lang,
    t,
    hasChosenLanguage,
    desktopRecDismissed,
    setLanguage,
    confirmInitialLanguage,
    dismissDesktopRec,
  } = useLanguage();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<NorthPoleGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [flash, setFlash] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKind | null>(null);
  const lastCountRef = useRef<number | null>(null);

  // Trigger golden "Station Restored" banner only when completing a room mid-play (not on initial saved-progress load)
  useEffect(() => {
    if (lastCountRef.current === null) {
      if (hud.phase === 'playing') lastCountRef.current = hud.completedCount;
      return;
    }
    if (hud.phase === 'playing' && hud.completedCount > lastCountRef.current) {
      setFlash((f) => f + 1);
    }
    lastCountRef.current = hud.completedCount;
  }, [hud.completedCount, hud.phase]);

  // Initialize DTCampaign analytics once per page load & preload finale sprites cleanly
  useEffect(() => {
    initAnalyticsOnce();
    void loadFinaleSprites();
  }, []);

  // Unlock Jingle Bells background music + workshop audio on first user interaction anywhere in the app
  useEffect(() => {
    const unlockOnce = () => {
      audio.unlock();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        audio.unlock();
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockOnce, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlockOnce, { capture: true });
      window.removeEventListener('keydown', unlockOnce, { capture: true });
      window.removeEventListener('touchstart', unlockOnce, { capture: true });
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Mount simulation engine once
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new NorthPoleGameEngine(canvasRef.current, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keep canvas renderer synchronized with active language
  useEffect(() => {
    engineRef.current?.setLanguage(lang);
  }, [lang]);

  // Block engine keyboard/canvas controls while any modal dialog is active
  const showLanguageModal = !hasChosenLanguage;
  const showDesktopModal = hasChosenLanguage && !desktopRecDismissed && hud.phase === 'title';

  useEffect(() => {
    const blocked = showLanguageModal || showDesktopModal || settingsOpen || legalDoc !== null;
    engineRef.current?.setInputBlocked(blocked);
  }, [showLanguageModal, showDesktopModal, settingsOpen, legalDoc]);

  const handleBeginOrContinue = () => {
    if (!desktopRecDismissed) dismissDesktopRec();
    lastCountRef.current = hud.completedCount;
    engineRef.current?.startGame();
  };

  const handleRestart = () => {
    lastCountRef.current = 0;
    setFlash(0);
    setSettingsOpen(false);
    setLegalDoc(null);
    engineRef.current?.restartGame();
  };

  const renderMissionContent = (roomId: RoomId) => {
    const finish = () => engineRef.current?.completeMission(roomId);
    switch (roomId) {
      case 'power':
        return <PowerMission onComplete={finish} />;
      case 'boiler':
        return <BoilerMission onComplete={finish} />;
      case 'assembly':
        return <AssemblyMission onComplete={finish} />;
      case 'wrapping':
        return <WrappingMission onComplete={finish} />;
      case 'inspection':
        return <InspectionMission onComplete={finish} />;
      case 'loading':
        return <LoadingDockMission completed={hud.completed} onComplete={finish} />;
    }
  };

  const hasSavedProgress = hud.completedCount > 0 && !hud.completed.loading;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#07101f]">
      {/* Full-viewport live isometric 2.5D game world */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none cursor-crosshair"
      />

      {/* Golden station-restored feedback */}
      {flash > 0 && hud.phase === 'playing' && (
        <div
          key={flash}
          className="pointer-events-none fixed inset-0 z-30 flex items-start justify-center pt-[16vh] px-4"
        >
          <div className="completion-banner flex flex-col items-center gap-2 text-center">
            <div className="flex items-center gap-2 rounded-full border border-[#f5d280]/70 bg-[#0e2a1e]/88 px-5 py-2.5 shadow-[0_0_40px_rgba(245,210,128,0.35)] backdrop-blur-sm">
              <CheckCircle2 size={18} className="text-[#6ff5b8] shrink-0" />
              <span className="font-mono-tech text-xs sm:text-sm t-sm font-bold tracking-[0.2em] uppercase text-[#f9edcf]">
                {t.hud.stationRestored}
              </span>
            </div>
            <span className="font-display text-sm sm:text-base t-body text-[#f5d9a0] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              {t.hud.roomsOnline(hud.completedCount)}
            </span>
          </div>
        </div>
      )}

      {/* Atmospheric Title Screen floating directly over live flickering factory */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 py-4 sm:py-8 md:py-10 pt-safe pb-safe pointer-events-none bg-gradient-to-b from-[#060d19]/58 via-transparent to-[#060d19]/82 modal-scroll">
          {/* Top-right Settings quick button (shows active language) */}
          <div className="w-full max-w-6xl flex justify-end pointer-events-none shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.hud.settingsTitle}
              className="pointer-events-auto brass-panel rounded-full px-3.5 py-2 flex items-center gap-2 text-xs t-xs font-semibold text-[#f5e1b5] hover:brightness-115 transition cursor-pointer"
            >
              <span
                style={{
                  fontFamily:
                    lang === 'ta'
                      ? "'Noto Sans Tamil', sans-serif"
                      : "'Plus Jakarta Sans', sans-serif",
                  fontSize: lang === 'ta' ? '0.72rem' : '0.75rem',
                }}
              >
                {lang === 'ta' ? 'தமிழ்' : 'English'}
              </span>
              <Settings size={14} className="text-[#e5b864]" />
            </button>
          </div>

          {/* Center-top Hero Title */}
          <div className="flex flex-col items-center text-center my-auto py-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full brass-panel text-[11px] t-xs font-mono-tech tracking-[0.2em] uppercase text-[#f3ce82]">
              <Sparkles size={13} className="shrink-0" />
              <span>
                {hasSavedProgress
                  ? t.titleScreen.badgeWithProgress(hud.completedCount)
                  : t.titleScreen.badge}
              </span>
            </div>

            <h1 className="font-display t-hero text-4xl sm:text-6xl lg:text-7xl font-bold text-[#fbf2dc] tracking-tight mt-3 sm:mt-4 drop-shadow-[0_6px_28px_rgba(0,0,0,0.88)]">
              {t.titleScreen.title}
            </h1>

            {t.titleScreen.subtitleBrand && (
              <div
                className="mt-1 text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-[#f0ca7d]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                style={{ fontFamily: "'Fraunces', Georgia, serif", letterSpacing: '0.16em' }}
              >
                {t.titleScreen.subtitleBrand}
              </div>
            )}

            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base t-body text-[#e6d5b8] max-w-lg leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]">
              {t.titleScreen.description}
            </p>
          </div>

          {/* Bottom CTA + Controls Hint + D'Tactics IT Brand Footer */}
          <div className="pointer-events-auto flex flex-col items-center gap-3 shrink-0 w-full">
            <button
              type="button"
              onClick={handleBeginOrContinue}
              className="brass-button animate-pulse-glow rounded-full px-8 sm:px-10 py-3.5 sm:py-4 flex items-center gap-3 text-base sm:text-lg t-btn-lg font-bold tracking-wide cursor-pointer"
            >
              <Play size={20} fill="currentColor" className="shrink-0" />
              <span>
                {hasSavedProgress ? t.titleScreen.continueShift : t.titleScreen.beginShift}
              </span>
            </button>

            <div className="text-[11px] sm:text-xs t-xs font-mono-tech text-[#cbb894]/92 tracking-wider text-center max-w-xl px-2">
              {hud.isTouch ? t.titleScreen.controlsTouch : t.titleScreen.controlsDesktop}
            </div>

            <div className="mt-1 rounded-full bg-[#0a0806]/65 border border-[#c89643]/25 px-4 py-1.5 backdrop-blur-sm">
              <BrandFooter onOpenLegal={setLegalDoc} />
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay Minimal Brass HUD */}
      {(hud.phase === 'playing' || hud.phase === 'mission' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          onNavigateRoom={(id) => engineRef.current?.navigateToRoom(id)}
          onInteract={() => engineRef.current?.interactNearby()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenSettings={() => setSettingsOpen(true)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestart={handleRestart}
          onOpenLegal={setLegalDoc}
          onJoystick={(dx, dy) => engineRef.current?.setJoystick(dx, dy)}
        />
      )}

      {/* Interactive Mechanical Mission Workbench Console */}
      {hud.phase === 'mission' && hud.activeMission && (
        <MissionOverlay
          roomId={hud.activeMission}
          onClose={() => engineRef.current?.closeMission()}
        >
          {renderMissionContent(hud.activeMission)}
        </MissionOverlay>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070d18]/68 backdrop-blur-sm modal-scroll pt-safe pb-safe"
        >
          <div className="animate-modal-pop brass-panel relative rounded-2xl p-6 sm:p-7 w-full max-w-sm my-auto flex flex-col items-center gap-4 text-center border border-[#d9aa57]/55">
            <span className="rivet absolute top-3 left-3 pointer-events-none" />
            <span className="rivet absolute top-3 right-3 pointer-events-none" />
            <span className="rivet absolute bottom-3 left-3 pointer-events-none" />
            <span className="rivet absolute bottom-3 right-3 pointer-events-none" />

            <div>
              <div className="font-mono-tech text-[11px] t-xs tracking-[0.22em] uppercase text-[#e6c483]">
                {t.pause.eyebrow}
              </div>
              <h2
                id="pause-modal-title"
                className="font-display text-3xl t-h1 font-bold text-[#fbf2dc] mt-1"
              >
                {t.pause.title}
              </h2>
              <p className="text-xs t-sm text-[#ccb792] mt-1.5">
                {t.hud.restoredCount(hud.completedCount, hud.outputPercent)}
              </p>
            </div>

            {/* Inline quick language switcher */}
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  trackEvent('language_selected', { lang: 'en', source: 'pause' });
                  setLanguage('en');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2 px-2.5 border text-xs font-semibold transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#362819] border-[#f5d280] text-[#fff4d4]'
                    : 'bg-[#1a130d] border-[#c89643]/30 text-[#cbb690] hover:border-[#c89643]/60'
                }`}
              >
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>English</span>
              </button>
              <button
                type="button"
                lang="ta"
                onClick={() => {
                  trackEvent('language_selected', { lang: 'ta', source: 'pause' });
                  setLanguage('ta');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2 px-2.5 border text-xs font-semibold transition cursor-pointer ${
                  lang === 'ta'
                    ? 'bg-[#362819] border-[#f5d280] text-[#fff4d4]'
                    : 'bg-[#1a130d] border-[#c89643]/30 text-[#cbb690] hover:border-[#c89643]/60'
                }`}
              >
                <span
                  className="tamil-script"
                  style={{ fontFamily: "'Noto Sans Tamil', sans-serif", fontSize: '0.72rem', letterSpacing: 0 }}
                >
                  தமிழ்
                </span>
              </button>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="brass-button rounded-xl py-3 font-bold text-sm t-btn flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play size={16} fill="currentColor" />
                <span>{t.pause.resume}</span>
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="brass-panel rounded-xl py-2.5 font-semibold text-sm t-btn text-[#f2dfb3] flex items-center justify-center gap-2 hover:brightness-115 cursor-pointer"
              >
                {hud.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>{hud.muted ? t.pause.unmuteAudio : t.pause.muteAudio}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="crimson-button rounded-xl py-2.5 font-semibold text-sm t-btn flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw size={16} />
                <span>{t.pause.restartFactory}</span>
              </button>
            </div>

            <div className="w-full pt-3 border-t border-[#c89643]/20">
              <BrandFooter onOpenLegal={setLegalDoc} compact />
            </div>
          </div>
        </div>
      )}

      {/* Cinematic Santa's Sleigh Finale + Customizable Bilingual Greeting Card (2 buttons only) */}
      {hud.phase === 'finale' && (
        <ChristmasFinale
          shiftTimeSec={hud.shiftTimeSec}
          onReplay={handleRestart}
          onOpenLegal={setLegalDoc}
        />
      )}

      {/* First-Load Language Selection Modal */}
      {showLanguageModal && (
        <LanguageModal
          onSelect={confirmInitialLanguage}
          onOpenLegal={setLegalDoc}
        />
      )}

      {/* Second Onboarding Modal: Desktop Experience Recommendation (never blocks mobile!) */}
      {showDesktopModal && <DesktopRecommendModal onDismiss={dismissDesktopRec} />}

      {/* Settings Modal (Language, Audio, Legal) */}
      {settingsOpen && (
        <SettingsModal
          muted={hud.muted}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenLegal={setLegalDoc}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Bilingual Privacy Policy & Terms and Conditions Modal */}
      {legalDoc && (
        <LegalModal initialDoc={legalDoc} onClose={() => setLegalDoc(null)} />
      )}
    </div>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <GameShell />
    </LanguageProvider>
  );
}

export default App;
