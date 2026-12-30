import { ExternalLink, FileText, Shield, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { PRIVACY_POLICY, TERMS_AND_CONDITIONS } from '../i18n/legalContent';
import { LegalDocKind } from './BrandFooter';

interface LegalModalProps {
  initialDoc: LegalDocKind;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ initialDoc, onClose }) => {
  const { lang, setLanguage, t } = useLanguage();
  const [activeDoc, setActiveDoc] = useState<LegalDocKind>(initialDoc);

  useEffect(() => {
    setActiveDoc(initialDoc);
  }, [initialDoc]);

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

  const doc = activeDoc === 'privacy' ? PRIVACY_POLICY[lang] : TERMS_AND_CONDITIONS[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-[#050b16]/82 backdrop-blur-md pt-safe pb-safe"
    >
      <div className="animate-modal-pop brass-panel relative w-full max-w-[700px] max-h-[88dvh] rounded-2xl border-2 border-[#d9aa57]/55 flex flex-col overflow-hidden">
        <span className="rivet absolute top-3 left-3 pointer-events-none z-10" />
        <span className="rivet absolute top-3 right-3 pointer-events-none z-10" />

        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-3 border-b border-[#c89643]/30 bg-gradient-to-b from-[#2f2116]/90 to-[#1d140e]/85">
          <div className="flex items-center gap-1.5 pl-1 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveDoc('privacy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs t-xs font-semibold border transition cursor-pointer ${
                activeDoc === 'privacy'
                  ? 'bg-[#3d2c1b] border-[#f0ca7d] text-[#fff2cf]'
                  : 'bg-transparent border-transparent text-[#cbb690] hover:bg-[#2c2015]'
              }`}
            >
              <Shield size={13} className="shrink-0" />
              <span>{t.legal.privacyTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveDoc('terms')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs t-xs font-semibold border transition cursor-pointer ${
                activeDoc === 'terms'
                  ? 'bg-[#3d2c1b] border-[#f0ca7d] text-[#fff2cf]'
                  : 'bg-transparent border-transparent text-[#cbb690] hover:bg-[#2c2015]'
              }`}
            >
              <FileText size={13} className="shrink-0" />
              <span>{t.legal.termsTab}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pr-1">
            {/* Quick EN / TA toggle inside legal sheet */}
            <div className="inline-flex rounded-lg bg-[#150f0a] border border-[#c89643]/35 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
                  lang === 'en' ? 'bg-[#3f2e1d] text-[#ffe8ad]' : 'text-[#baa580]'
                }`}
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                EN
              </button>
              <button
                type="button"
                lang="ta"
                onClick={() => setLanguage('ta')}
                className={`tamil-script px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
                  lang === 'ta' ? 'bg-[#3f2e1d] text-[#ffe8ad]' : 'text-[#baa580]'
                }`}
                style={{
                  fontFamily: "'Noto Sans Tamil', sans-serif",
                  fontSize: '0.68rem',
                  letterSpacing: 0,
                }}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.legal.close}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#332215] border border-[#c89643]/50 text-[#f5dfb0] hover:bg-[#4b321e] transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable document body */}
        <div className="flex-1 modal-scroll px-5 py-5 sm:px-7 sm:py-6 space-y-5 text-left select-text">
          <div>
            <h2
              id="legal-modal-title"
              className="font-display text-2xl t-h1 font-bold text-[#fbf2dc]"
            >
              {doc.title}
            </h2>
            <p className="mt-1 text-[11px] t-xs text-[#bfa982]">{t.legal.lastUpdated}</p>
            <p className="mt-3 text-sm t-body text-[#e6d5b8] leading-relaxed">{doc.intro}</p>
          </div>

          <div className="space-y-4">
            {doc.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-xl bg-[#16100b]/80 border border-[#c89643]/22 p-4 space-y-2"
              >
                <h3 className="font-display text-base t-h2 font-semibold text-[#f5d58c]">
                  {section.heading}
                </h3>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-xs sm:text-sm t-body text-[#dfd0b4] leading-relaxed">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm t-body text-[#d6c4a4] leading-relaxed">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="rounded-xl bg-[#14251e]/75 border border-[#3cd08b]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs t-sm">
            <span className="text-[#cdebd9]">
              {t.brand.poweredBy}{' '}
              <strong
                className="text-[#f5d58c]"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {t.brand.name}
              </strong>
            </span>
            <a
              href={t.brand.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#7ef2ba] hover:text-[#b2ffd9] underline underline-offset-2 font-medium"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              <span>dtacticsit.com</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex justify-end px-5 py-3 border-t border-[#c89643]/25 bg-[#18110c]/90">
          <button
            type="button"
            onClick={onClose}
            className="brass-button rounded-xl px-5 py-2 text-xs sm:text-sm t-btn font-bold cursor-pointer"
          >
            {t.legal.close}
          </button>
        </div>
      </div>
    </div>
  );
};
