import React, { useRef, useState } from 'react';
import { audio } from '../../game/audio';
import { CompletedMap, RoomId } from '../../game/types';
import { useLanguage } from '../../i18n/LanguageContext';

interface LoadingDockMissionProps {
  completed: CompletedMap;
  onComplete: () => void;
}

const SWITCH_IDS = ['brakes', 'chute', 'harness'] as const;

export const LoadingDockMission: React.FC<LoadingDockMissionProps> = ({
  completed,
  onComplete,
}) => {
  const { t, isTamil } = useLanguage();
  const ml = t.missions.loading;
  const [coversOpen, setCoversOpen] = useState([false, false, false]);
  const [switchesOn, setSwitchesOn] = useState([false, false, false]);
  const [leverPull, setLeverPull] = useState(0); // 0 (up) -> 100 (launched!)
  const [launched, setLaunched] = useState(false);
  const completedRef = useRef(false);

  const fireLaunch = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setLeverPull(100);
    setLaunched(true);
    audio.playLaunchLever();
    setTimeout(() => onComplete(), 500);
  };

  const subsystemsReady =
    completed.power &&
    completed.boiler &&
    completed.assembly &&
    completed.wrapping &&
    completed.inspection;

  const allSwitchesOn = switchesOn.every(Boolean);
  const canLaunch = allSwitchesOn && subsystemsReady;

  const toggleCover = (idx: number) => {
    audio.playSwitchClunk(false);
    setCoversOpen((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const toggleSwitch = (idx: number) => {
    if (!coversOpen[idx] || launched) return;
    audio.playSwitchClunk(true);
    setSwitchesOn((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleLeverChange = (val: number) => {
    if (!canLaunch || launched) return;
    setLeverPull(val);
    if (val >= 94) fireLaunch();
  };

  const quickLaunch = () => {
    if (!canLaunch || launched) return;
    fireLaunch();
  };

  const subsystemIds: RoomId[] = ['power', 'boiler', 'assembly', 'wrapping', 'inspection'];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {subsystemIds.map((id) => {
          const ready = completed[id];
          return (
            <span
              key={id}
              className={`px-2 py-1 rounded-md border text-[10px] t-micro font-mono-tech tracking-wide ${
                ready
                  ? 'bg-[#173628]/80 border-[#3cd08b]/50 text-[#7df0b8]'
                  : 'bg-[#2b211a]/80 border-[#c89643]/30 text-[#b39a75]'
              }`}
            >
              {ready ? '✓ ' : '○ '}
              {t.rooms[id].shortName}
            </span>
          );
        })}
      </div>

      {!subsystemsReady && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#4f261d]/70 border border-[#f08b54]/60 text-xs t-sm text-[#ffdcc4] flex flex-wrap items-center justify-between gap-2">
          <span className="flex-1 min-w-[180px]">{ml.needSubsystems}</span>
          <span className="font-mono-tech t-xs font-bold shrink-0">
            {ml.readyCount(subsystemIds.filter((id) => completed[id]).length)}
          </span>
        </div>
      )}

      {/* Three Safety Interlock Switches with Flip Covers */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {SWITCH_IDS.map((swId, idx) => {
          const sw = ml.switches[swId];
          const open = coversOpen[idx];
          const on = switchesOn[idx];
          return (
            <div
              key={swId}
              className="relative flex flex-col items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-[#191410] border border-[#c89643]/40 overflow-hidden"
            >
              <span
                className="w-3 h-3 rounded-full border border-[#120c08] shadow-inner shrink-0"
                style={{
                  backgroundColor: on ? '#42f5a7' : '#572222',
                  boxShadow: on ? '0 0 12px #42f5a7' : 'none',
                }}
              />
              <span className="font-mono-tech text-[10px] sm:text-[11px] t-micro text-center text-[#f2dba6] leading-snug min-h-[2.2em] flex items-center justify-center">
                {sw.label}
              </span>

              {/* Switch body */}
              <div className="relative w-14 h-20 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => toggleSwitch(idx)}
                  disabled={!open}
                  aria-label={sw.label}
                  className="w-10 h-16 rounded-lg bg-[#0d1012] border-2 border-[#c89643]/60 flex flex-col items-center justify-center cursor-pointer relative overflow-hidden"
                >
                  <div
                    className={`w-6 h-8 rounded bg-gradient-to-b from-[#e8e3d5] to-[#8a8275] transition-transform duration-150 ${
                      on ? '-translate-y-2.5 shadow-[0_6px_10px_rgba(0,0,0,0.6)]' : 'translate-y-2.5 shadow-[0_-6px_10px_rgba(0,0,0,0.6)]'
                    }`}
                  />
                </button>

                {/* Translucent red hinged safety cover */}
                {!open && (
                  <button
                    type="button"
                    onClick={() => toggleCover(idx)}
                    aria-label={ml.liftAria(sw.label)}
                    className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#c73438]/90 to-[#75181b]/92 border-2 border-[#f29696] flex items-center justify-center cursor-pointer hover:brightness-110 transition"
                  >
                    <span
                      className={`font-mono-tech text-[9px] t-micro font-bold tracking-widest text-white ${
                        isTamil ? '' : '-rotate-90'
                      }`}
                    >
                      {ml.lift}
                    </span>
                  </button>
                )}
              </div>

              <span className="text-[10px] t-micro text-[#baa684] text-center leading-tight">
                {sw.sub}
              </span>
            </div>
          );
        })}
      </div>

      {/* Massive Central Crimson Launch Lever */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-b from-[#211811] to-[#140e09] border border-[#c89643]/45">
        <div className="flex flex-col gap-1.5 flex-1 text-center sm:text-left">
          <div className="font-display text-lg t-h2 font-semibold text-[#fbf2dc]">
            {ml.leverTitle}
          </div>
          <p className="text-xs t-sm text-[#ccb893] leading-relaxed">
            {launched
              ? ml.leverLaunched
              : canLaunch
                ? ml.leverCanLaunch
                : allSwitchesOn
                  ? ml.leverWaitingRooms
                  : ml.leverFlipSwitches}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <div className="flex flex-col items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={leverPull}
              disabled={!canLaunch || launched}
              onChange={(e) => handleLeverChange(Number(e.target.value))}
              className="brass-slider w-32 sm:w-36 accent-[#d93a3e]"
              aria-label={ml.pullAria}
            />
            <span className="font-mono-tech text-[11px] t-xs text-[#f2cf7e]">
              {ml.pulledPct(Math.round(leverPull))}
            </span>
          </div>

          <button
            type="button"
            onClick={quickLaunch}
            disabled={!canLaunch || launched}
            className={`px-5 py-3 rounded-xl font-bold text-sm t-btn crimson-button cursor-pointer shrink-0 ${
              canLaunch && !launched ? 'animate-pulse-glow' : ''
            }`}
          >
            {launched ? ml.launching : ml.launch}
          </button>
        </div>
      </div>
    </div>
  );
};
