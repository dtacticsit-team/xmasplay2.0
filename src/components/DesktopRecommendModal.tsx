import { ArrowRight, Laptop, Monitor, Smartphone, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { audio } from '../game/audio';
import { useLanguage } from '../i18n/LanguageContext';

interface DesktopRecommendModalProps {
  onDismiss: () => void;
}

function detectCompactOrTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth < 1024;
  const ua = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );
  return ua || (coarse && narrow) || window.innerWidth < 768;
}

export const DesktopRecommendModal: React.FC<DesktopRecommendModalProps> = ({ onDismiss }) => {
  const { t } = useLanguage();
  const [isMobileOrTablet, setIsMobileOrTablet] = useState<boolean>(() =>
    detectCompactOrTouchDevice()
  );

  useEffect(() => {
    const onResize = () => setIsMobileOrTablet(detectCompactOrTouchDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const close = () => {
    audio.unlock();
    audio.playUiClick();
    onDismiss();
  };

  // On desktop/laptop, show a subtle, compact, non-intrusive card instead of a heavy full-screen blocker
  if (!isMobileOrTablet) {
    return (
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="desktop-rec-title"
        className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto animate-modal-pop brass-panel relative w-full max-w-[620px] rounded-2xl border border-[#e0b25c]/65 p-3.5 sm:p-4 flex items-stretch gap-4 shadow-[0_20px_54px_rgba(0,0,0,0.72)]">
          <button
            type="button"
            onClick={close}
            aria-label={t.desktopModal.dismiss}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center bg-[#2d1f14] border border-[#c89643]/40 text-[#f2dba6] hover:bg-[#46301f] transition cursor-pointer"
          >
            <X size={14} />
          </button>

          <div className="w-40 sm:w-48 min-h-[120px] rounded-xl overflow-hidden border border-[#c89643]/45 shrink-0 bg-[#120d0a]">
            <img
              src="./images/desktop-cozy.jpg"
              alt="Desktop and laptop workshop preview"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 pr-5 text-left">
            <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] t-micro tracking-[0.16em] uppercase text-[#e6c483]">
              <Monitor size={12} />
              <span>{t.desktopModal.badge}</span>
            </div>
            <h2
              id="desktop-rec-title"
              className="font-display text-base sm:text-lg t-h2 font-bold text-[#fbf2dc] mt-0.5 leading-snug"
            >
              {t.desktopModal.title}
            </h2>
            <p className="text-xs t-sm text-[#d6c29f] mt-1 leading-relaxed">
              {t.desktopModal.desktopNote}
            </p>
            <p className="text-[11px] t-xs text-[#f0ca7d]/90 mt-1 flex items-center gap-1.5">
              <Laptop size={12} className="shrink-0" />
              <span>{t.desktopModal.startOnDesktop}</span>
            </p>
            <div className="mt-2.5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={close}
                className="brass-button rounded-full px-4 py-1.5 text-xs t-btn font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t.desktopModal.continueAnyway}</span>
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={close}
                className="text-xs t-xs text-[#cbb690] hover:text-[#fae2a8] px-2 py-1 transition cursor-pointer"
              >
                {t.desktopModal.dismiss}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // On mobile/tablet, show a warm, welcoming centered recommendation (never blocks play!)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-rec-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060c18]/78 backdrop-blur-md modal-scroll pt-safe pb-safe"
    >
      <div className="animate-modal-pop brass-panel relative w-full max-w-[440px] my-auto rounded-2xl border-2 border-[#d9aa57]/60 overflow-hidden">
        <button
          type="button"
          onClick={close}
          aria-label={t.desktopModal.dismiss}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-[#18110b]/85 border border-[#e0b25c]/60 text-[#fae2a8] hover:bg-[#342316] transition cursor-pointer backdrop-blur-sm"
        >
          <X size={16} />
        </button>

        {/* Illustration header */}
        <div className="relative w-full aspect-[16/9] bg-[#0f1624] overflow-hidden border-b border-[#c89643]/35">
          <img
            src="./images/desktop-cozy.jpg"
            alt="Desktop and laptop setup displaying the Christmas workshop"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1e150e] to-transparent" />
        </div>

        <div className="px-5 pt-3 pb-5 sm:px-6 sm:pb-6 text-center">
          <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] t-micro tracking-[0.18em] uppercase text-[#e6c483]">
            <Monitor size={12} />
            <span>{t.desktopModal.badge}</span>
          </div>

          <h2
            id="desktop-rec-title"
            className="font-display text-xl t-h1 font-bold text-[#fbf2dc] mt-1.5 leading-snug"
          >
            {t.desktopModal.title}
          </h2>

          <p className="mt-2.5 text-sm t-body text-[#e2d0b0] leading-relaxed">
            {t.desktopModal.body}
          </p>

          <div className="mt-3.5 rounded-xl bg-[#142a21]/80 border border-[#3cd08b]/35 px-3.5 py-2.5 text-left flex items-start gap-2.5">
            <Smartphone size={16} className="text-[#6ef5b7] shrink-0 mt-0.5" />
            <p className="text-xs t-sm text-[#c7eedb] leading-relaxed">
              {t.desktopModal.mobileNote}
            </p>
          </div>

          <p className="mt-3 text-[11px] t-xs text-[#f0ca7d]/90 leading-relaxed">
            {t.desktopModal.startOnDesktop}
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={close}
              className="w-full brass-button rounded-xl py-3 px-5 text-sm t-btn font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.desktopModal.continueAnyway}</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={close}
              className="w-full py-2 text-xs t-xs text-[#c7b18a] hover:text-[#fae2a8] transition cursor-pointer"
            >
              {t.desktopModal.dismiss}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
