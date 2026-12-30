import { X } from 'lucide-react';
import React from 'react';
import { ROOMS } from '../game/factoryData';
import { RoomId } from '../game/types';
import { useLanguage } from '../i18n/LanguageContext';

interface MissionOverlayProps {
  roomId: RoomId;
  onClose: () => void;
  children: React.ReactNode;
}

export const MissionOverlay: React.FC<MissionOverlayProps> = ({
  roomId,
  onClose,
  children,
}) => {
  const { t } = useLanguage();
  const room = ROOMS[roomId];
  const rt = t.rooms[roomId];

  return (
    <div className="fixed inset-0 z-40 flex items-start sm:items-center justify-center p-2.5 sm:p-5 bg-[#070d18]/68 backdrop-blur-[3px] modal-scroll pt-safe pb-safe">
      <div
        className="animate-modal-pop relative w-full max-w-[680px] my-auto rounded-2xl overflow-hidden brass-panel border-2"
        style={{
          borderColor: `${room.accentColor}99`,
          boxShadow: `0 24px 64px rgba(0,0,0,0.75), 0 0 40px ${room.accentColor}22`,
        }}
      >
        {/* Corner brass rivets */}
        <span className="rivet absolute top-3 left-3 pointer-events-none" />
        <span className="rivet absolute top-3 right-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 left-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 right-3 pointer-events-none" />

        {/* Diegetic console header */}
        <div className="flex items-start sm:items-center justify-between gap-2 px-5 sm:px-6 pt-4 pb-3 border-b border-[#c89643]/30 bg-gradient-to-b from-[#2f2116]/90 to-[#1d140e]/80">
          <div className="pl-2 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
                style={{ backgroundColor: room.accentColor }}
              />
              <span className="font-mono-tech text-[11px] t-xs tracking-[0.2em] uppercase text-[#e6c483]">
                {rt.name}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-2xl t-h2 font-semibold text-[#fbf2dc] leading-snug mt-0.5">
              {rt.missionTitle}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label={t.hud.closePanel}
            className="mr-1 shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-[#332215] border border-[#c89643]/50 text-[#f5dfb0] hover:bg-[#4b321e] transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="px-5 sm:px-6 pt-2.5 pb-1 text-xs sm:text-sm t-sm text-[#dac7a5] leading-relaxed">
          {rt.missionBrief}
        </p>

        <div className="p-3.5 sm:p-6 pt-3">{children}</div>
      </div>
    </div>
  );
};
