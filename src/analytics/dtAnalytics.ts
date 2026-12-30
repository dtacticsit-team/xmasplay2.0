/**
 * D'Tactics IT — DTCampaign analytics adapter
 *
 * The official DTCampaign Analytics SDK v2.0.0 is served verbatim from
 * `/shared/analytics.js` (see `public/shared/analytics.js`) and is initialized
 * once per page load by the inline snippet in `index.html`, using the existing
 * campaign configuration below.
 *
 * This module is a thin, failure-safe wrapper around `window.DTCampaign.track`:
 *  - it never calls `DTCampaign.init()` again once the SDK is ready;
 *  - only as a fallback (if the inline init did not run) it calls init once;
 *  - it forwards only non-sensitive, primitive properties (never greeting card
 *    messages, recipient names, sender names, or contact data);
 *  - analytics errors are swallowed so gameplay is never interrupted.
 *  - consent is handled by the SDK itself (dtc_consent / setConsent).
 */

export interface DTCampaignConfig {
  campaignId: string;
  campaignName?: string;
  endpoint: string;
}

/** Keep in sync with the DTCampaign.init(...) snippet in index.html. */
export const DT_CAMPAIGN_CONFIG: DTCampaignConfig = {
  campaignId: 'find_your_name_2.0',
  campaignName: 'Find Your Name 2.0',
  endpoint:
    'https://script.google.com/macros/s/AKfycby8oOjJaAZGGoGRmsrCf3X3fybLLWpnmhwflY8O9JGGuDDbtuHqQA-U7maxDgEFyjuO/exec',
};

interface DTCampaignDebugState {
  ready?: boolean;
  queueSize?: number;
  sentCount?: number;
  [key: string]: unknown;
}

interface DTCampaignSdk {
  __loaded?: boolean;
  init?: (config: DTCampaignConfig) => void;
  track?: (
    eventName: string,
    properties?: Record<string, string | number | boolean>
  ) => void;
  setConsent?: (allowed: boolean) => void;
  _debug?: () => DTCampaignDebugState;
}

declare global {
  interface Window {
    DTCampaign?: DTCampaignSdk;
  }
}

let enabled = false;
let fallbackInitAttempted = false;
const sentOnceKeys = new Set<string>();

// Never allow these keys through, even if some caller passes them by mistake.
const BLOCKED_PROP_KEYS = new Set([
  'message',
  'to',
  'from',
  'toName',
  'fromName',
  'recipient',
  'sender',
  'greeting',
  'content',
  'text',
]);

function sdkIsReady(sdk: DTCampaignSdk | undefined): boolean {
  try {
    if (!sdk) return false;
    if (typeof sdk._debug === 'function') {
      return Boolean(sdk._debug()?.ready);
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Idempotently ensure analytics is active. The SDK is normally already
 * initialized by index.html; this never duplicates that init.
 */
export function initAnalyticsOnce(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const sdk = window.DTCampaign;
    if (!sdk) {
      enabled = false;
      return false;
    }

    // Normal path: inline snippet in index.html already initialized the SDK.
    if (sdkIsReady(sdk)) {
      enabled = true;
      return true;
    }

    // Fallback path only: initialize a single time with the same config.
    if (!fallbackInitAttempted && typeof sdk.init === 'function') {
      fallbackInitAttempted = true;
      sdk.init({ ...DT_CAMPAIGN_CONFIG });
      enabled = sdkIsReady(sdk);
      return enabled;
    }

    enabled = false;
    return false;
  } catch {
    enabled = false;
    return false;
  }
}

export function isAnalyticsActive(): boolean {
  return enabled;
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean>,
  dedupeKey?: string
): void {
  try {
    if (typeof window === 'undefined') return;
    if (!enabled) initAnalyticsOnce();
    if (!enabled) return;

    const sdk = window.DTCampaign;
    if (!sdk || typeof sdk.track !== 'function' || !sdkIsReady(sdk)) return;

    if (dedupeKey) {
      if (sentOnceKeys.has(dedupeKey)) return;
      sentOnceKeys.add(dedupeKey);
    }

    // Strict non-PII allowlist: primitives only, sensitive keys stripped.
    const safeProps: Record<string, string | number | boolean> = {};
    if (properties) {
      for (const [key, value] of Object.entries(properties)) {
        if (BLOCKED_PROP_KEYS.has(key)) continue;
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
          safeProps[key] = value;
        }
      }
    }

    sdk.track(eventName, safeProps);
  } catch {
    // Analytics failures must never interrupt gameplay.
  }
}

export function resetRunEventDedupe(): void {
  for (const key of Array.from(sentOnceKeys)) {
    if (key.startsWith('run:')) {
      sentOnceKeys.delete(key);
    }
  }
}
