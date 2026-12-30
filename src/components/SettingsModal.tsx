import { Check, FileText, Globe, Shield, Volume2, VolumeX, X } from 'lucide-react';
import React, { useEffect } from 'react';
import { audio } from '../game/audio';
import { useLanguage } from '../i18n/LanguageContext';
import { Language } from '../i18n/translations';
import { trackEvent } from '../analytics/dtAnalytics';
import { BrandFooter, LegalDocKind } from './BrandFooter';

interface SettingsModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onOpenLegal: (doc: LegalDocKind) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  muted,
  onToggleMute,
  onOpenLegal,
  onClose,
}) => {
  const { lang, setLanguage, t } = useLanguage();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const chooseLang = (next: Language) => {
    audio.unlock();
    audio.playUiClick();
    trackEvent('language_selected', { lang: next, source: 'settings' });
    setLanguage(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070d18]/72 backdrop-blur-sm modal-scroll pt-safe pb-safe"
    >
      <div className="animate-modal-pop brass-panel relative w-full max-w-[440px] my-auto rounded-2xl border-2 border-[#d9aa57]/55 overflow-hidden">
        <span className="rivet absolute top-3 left-3 pointer-events-none" />
        <span className="rivet absolute top-3 right-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 left-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 right-3 pointer-events-none" />

        <div className="flex items-center justify-between px-6 pt-5 pb-3.5 border-b border-[#c89643]/25">
          <div className="pl-1">
            <div className="font-mono-tech text-[10px] t-micro tracking-[0.2em] uppercase text-[#e6c483]">
              {t.settings.eyebrow}
            </div>
            <h2
              id="settings-modal-title"
              className="font-display text-2xl t-h1 font-bold text-[#fbf2dc] mt-0.5"
            >
              {t.settings.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.hud.closePanel}
            className="mr-1 w-9 h-9 rounded-full flex items-center justify-center bg-[#332215] border border-[#c89643]/50 text-[#f5dfb0] hover:bg-[#4b321e] transition cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5">
          {/* Language switcher */}
          <div>
            <div className="flex items-center gap-2 text-xs t-sm font-semibold text-[#f2dba6]">
              <Globe size={15} className="text-[#e5b864]" />
              <span>{t.settings.languageLabel}</span>
            </div>
            <p className="mt-1 text-[11px] t-xs text-[#bfa982] leading-relaxed">
              {t.settings.languageHint}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => chooseLang('en')}
                className={`flex items-center justify-center gap-2.5 rounded-xl px-3 py-3 border-2 transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#362819] border-[#f5d280] text-[#fff4d4] shadow-[0_0_16px_rgba(240,202,125,0.2)]'
                    : 'bg-[#1b140e] border-[#c89643]/30 text-[#cbb690] hover:border-[#c89643]/65'
                }`}
              >
                <span
                  className="text-sm font-semibold"
                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                  English
                </span>
                {lang === 'en' && <Check size={14} className="text-[#6ff5b8]" />}
              </button>

              <button
                type="button"
                lang="ta"
                onClick={() => chooseLang('ta')}
                className={`flex items-center justify-center gap-2.5 rounded-xl px-3 py-3 border-2 transition cursor-pointer ${
                  lang === 'ta'
                    ? 'bg-[#362819] border-[#f5d280] text-[#fff4d4] shadow-[0_0_16px_rgba(240,202,125,0.2)]'
                    : 'bg-[#1b140e] border-[#c89643]/30 text-[#cbb690] hover:border-[#c89643]/65'
                }`}
              >
                <span
                  className="tamil-script text-[0.8rem] font-semibold"
                  style={{
                    fontFamily: "'Noto Sans Tamil', system-ui, sans-serif",
                    letterSpacing: 0,
                  }}
                >
                  தமிழ்
                </span>
                {lang === 'ta' && <Check size={14} className="text-[#6ff5b8]" />}
              </button>
            </div>
          </div>

          {/* Audio toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#19120c] border border-[#c89643]/30 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm t-sm font-semibold text-[#f2dfb3]">
              {muted ? (
                <VolumeX size={17} className="text-[#d9876c]" />
              ) : (
                <Volume2 size={17} className="text-[#6ff5b8]" />
              )}
              <span>{t.settings.audioLabel}</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`rounded-full px-3.5 py-1.5 text-xs t-xs font-semibold border transition cursor-pointer ${
                muted
                  ? 'bg-[#33201b] border-[#c86443]/50 text-[#f2c4b4]'
                  : 'bg-[#153527] border-[#3cd08b]/50 text-[#89f5c2]'
              }`}
            >
              {muted ? t.settings.audioOff : t.settings.audioOn}
            </button>
          </div>

          {/* Legal pages */}
          <div>
            <div className="text-xs t-xs font-semibold text-[#cbb690] mb-2">
              {t.settings.legalHeading}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 bg-[#1b140e] border border-[#c89643]/35 hover:border-[#f0ca7d]/70 text-xs t-xs font-medium text-[#f2dfb3] transition cursor-pointer"
              >
                <Shield size={14} className="text-[#e5b864] shrink-0" />
                <span>{t.brand.privacyPolicy}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 bg-[#1b140e] border border-[#c89643]/35 hover:border-[#f0ca7d]/70 text-xs t-xs font-medium text-[#f2dfb3] transition cursor-pointer"
              >
                <FileText size={14} className="text-[#e5b864] shrink-0" />
                <span>{t.brand.terms}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full brass-button rounded-xl py-2.5 text-sm t-btn font-bold cursor-pointer"
          >
            {t.settings.done}
          </button>

          <div className="pt-3 border-t border-[#c89643]/20">
            <BrandFooter showLegal={false} compact />
          </div>
        </div>
      </div>
    </div>
  );
};
