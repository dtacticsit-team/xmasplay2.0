import { Globe, Sparkles } from 'lucide-react';
import React from 'react';
import { trackEvent } from '../analytics/dtAnalytics';
import { audio } from '../game/audio';
import { useLanguage } from '../i18n/LanguageContext';
import { Language } from '../i18n/translations';
import { BrandFooter, LegalDocKind } from './BrandFooter';

interface LanguageModalProps {
  onSelect: (lang: Language) => void;
  onOpenLegal: (doc: LegalDocKind) => void;
}

export const LanguageModal: React.FC<LanguageModalProps> = ({ onSelect, onOpenLegal }) => {
  const { t } = useLanguage();

  const pick = (lang: Language) => {
    audio.unlock();
    audio.playUiClick();
    trackEvent('language_selected', { lang, source: 'initial_modal' }, 'lang:initial');
    onSelect(lang);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#060c18]/78 backdrop-blur-md modal-scroll pt-safe pb-safe"
    >
      <div className="animate-modal-pop brass-panel relative w-full max-w-[540px] my-auto rounded-2xl border-2 border-[#d9aa57]/60 px-5 py-6 sm:px-8 sm:py-8 text-center">
        <span className="rivet absolute top-3 left-3 pointer-events-none" />
        <span className="rivet absolute top-3 right-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 left-3 pointer-events-none" />
        <span className="rivet absolute bottom-3 right-3 pointer-events-none" />

        {/* Decorative emblem */}
        <div className="mx-auto w-12 h-12 rounded-full bg-gradient-to-b from-[#3d2a18] to-[#21160d] border border-[#e5b864]/60 flex items-center justify-center shadow-[0_0_28px_rgba(240,202,125,0.22)]">
          <Globe size={22} className="text-[#f3cf80]" />
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] uppercase text-[#e6c483]">
          <Sparkles size={11} />
          <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{t.languageModal.eyebrow}</span>
        </div>

        {/* Bilingual title — both optically matched */}
        <h1
          id="lang-modal-title"
          className="mt-2.5 text-2xl sm:text-[1.75rem] font-bold text-[#fbf2dc] leading-snug"
          style={{ fontFamily: "'Fraunces', Georgia, serif" }}
        >
          {t.languageModal.titleEn}
        </h1>
        <p
          lang="ta"
          className="tamil-script mt-1 text-[1rem] sm:text-[1.15rem] font-semibold text-[#f2d79c]"
          style={{
            fontFamily: "'Noto Serif Tamil', 'Noto Sans Tamil', serif",
            letterSpacing: 0,
            lineHeight: 1.4,
          }}
        >
          {t.languageModal.titleTa}
        </p>

        {/* Two equally attractive typographic language options (NO national flags!) */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => pick('en')}
            className="group relative flex flex-col items-center justify-center gap-2.5 rounded-xl px-5 py-7 sm:py-8 bg-gradient-to-b from-[#2b2016] via-[#211810] to-[#17110c] border-2 border-[#c89643]/50 hover:border-[#f5d280] hover:from-[#38291b] hover:to-[#221810] shadow-[0_10px_26px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_32px_rgba(240,202,125,0.22)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d280]"
          >
            <div className="w-11 h-11 rounded-full border border-[#e5b864]/45 bg-[#362618]/70 flex items-center justify-center group-hover:border-[#ffe29e] transition-colors">
              <span
                className="text-base font-bold text-[#f4d282] tracking-wider"
                style={{ fontFamily: "'Fraunces', Georgia, serif" }}
              >
                EN
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span
                className="text-xl font-bold text-[#fbf2dc] group-hover:text-[#ffe7ad] transition-colors"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                English
              </span>
              <span
                className="text-xs text-[#cbb690]"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                {t.languageModal.englishDesc}
              </span>
            </div>
          </button>

          <button
            type="button"
            lang="ta"
            onClick={() => pick('ta')}
            className="group relative flex flex-col items-center justify-center gap-2.5 rounded-xl px-5 py-7 sm:py-8 bg-gradient-to-b from-[#2b2016] via-[#211810] to-[#17110c] border-2 border-[#c89643]/50 hover:border-[#f5d280] hover:from-[#38291b] hover:to-[#221810] shadow-[0_10px_26px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_32px_rgba(240,202,125,0.22)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d280]"
          >
            <div className="w-11 h-11 rounded-full border border-[#e5b864]/45 bg-[#362618]/70 flex items-center justify-center group-hover:border-[#ffe29e] transition-colors">
              <span
                className="tamil-script text-lg font-bold text-[#f4d282]"
                style={{ fontFamily: "'Noto Serif Tamil', 'Noto Sans Tamil', serif", letterSpacing: 0 }}
              >
                அ
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span
                className="tamil-script text-[1.12rem] font-bold text-[#fbf2dc] group-hover:text-[#ffe7ad] transition-colors"
                style={{
                  fontFamily: "'Noto Sans Tamil', system-ui, sans-serif",
                  letterSpacing: 0,
                  lineHeight: 1.38,
                }}
              >
                தமிழ்
              </span>
              <span
                className="tamil-script text-[0.7rem] text-[#cbb690]"
                style={{
                  fontFamily: "'Noto Sans Tamil', system-ui, sans-serif",
                  letterSpacing: 0,
                  lineHeight: 1.45,
                }}
              >
                {t.languageModal.tamilDesc}
              </span>
            </div>
          </button>
        </div>

        <p
          className="mt-5 text-[11px] text-[#bfa982]/90"
          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
        >
          {t.languageModal.subtitleEn}
        </p>
        <p
          lang="ta"
          className="tamil-script mt-0.5 text-[0.65rem] text-[#bfa982]/85"
          style={{
            fontFamily: "'Noto Sans Tamil', system-ui, sans-serif",
            letterSpacing: 0,
            lineHeight: 1.5,
          }}
        >
          {t.languageModal.subtitleTa}
        </p>

        <div className="mt-5 pt-4 border-t border-[#c89643]/25">
          <BrandFooter onOpenLegal={onOpenLegal} compact />
        </div>
      </div>
    </div>
  );
};
