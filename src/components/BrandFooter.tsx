import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export type LegalDocKind = 'privacy' | 'terms';

interface BrandFooterProps {
  onOpenLegal?: (doc: LegalDocKind) => void;
  showLegal?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Clean, tasteful text-based D'Tactics IT brand treatment (no fabricated logo).
 */
export const BrandFooter: React.FC<BrandFooterProps> = ({
  onOpenLegal,
  showLegal = true,
  compact = false,
  className = '',
}) => {
  const { t } = useLanguage();

  return (
    <footer
      className={`pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center ${
        compact ? 'text-[10px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
      } text-[#cdb995]/90 ${className}`}
    >
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <span className="opacity-85">{t.brand.poweredBy}</span>
        <a
          href={t.brand.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#f5d284] hover:text-[#ffe8ad] underline decoration-[#d4a44e]/45 underline-offset-2 hover:decoration-[#ffe8ad] transition-colors tracking-[0.02em]"
          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", letterSpacing: '0.02em' }}
        >
          {t.brand.name}
        </a>
      </span>

      {showLegal && onOpenLegal && (
        <span className="inline-flex items-center gap-x-3 gap-y-0.5 flex-wrap justify-center">
          <a
            href="#privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal('privacy');
            }}
            className="t-xs text-[#cbb792]/85 hover:text-[#fae2a8] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.brand.privacyPolicy}
          </a>
          <a
            href="#terms-and-conditions"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal('terms');
            }}
            className="t-xs text-[#cbb792]/85 hover:text-[#fae2a8] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.brand.terms}
          </a>
        </span>
      )}
    </footer>
  );
};
