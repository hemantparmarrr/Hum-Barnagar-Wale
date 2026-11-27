import {
  AbandonedDraftModuleKey,
  AbandonedDraftStage,
  User,
} from '../types';

export const ABANDONED_MODULE_LABELS: Record<AbandonedDraftModuleKey, string> = {
  rentals: 'किराए पर उपलब्ध',
  avashyakta: 'आवश्यकता',
  directory: 'स्थानीय बाजार',
  hospitals: 'अस्पताल और क्लिनिक',
  sahyog_individual: 'व्यक्तिगत सहयोग फॉर्म',
  sahyog_business: 'व्यावसायिक सहयोग फॉर्म',
};

/**
 * Clean form data for admin visibility:
 * - Keeps human-readable filled values
 * - Replaces huge base64 data URIs with a short label so sendBeacon/keepalive never exceeds payload caps
 */
export function sanitizeDraftFields(
  raw: Record<string, unknown>
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw || {})) {
    if (val === undefined || val === null) continue;
    if (Array.isArray(val)) {
      const items = val
        .map((v) => {
          if (typeof v === 'string') {
            return v.startsWith('data:image/') ? '[फोटो संलग्न]' : v.trim();
          }
          if (v && typeof v === 'object') {
            const obj = v as Record<string, unknown>;
            if (obj.label && obj.value) return `${String(obj.label)}: ${String(obj.value)}`;
            if (obj.name) return String(obj.name);
          }
          return '';
        })
        .filter(Boolean);
      if (items.length > 0) {
        cleaned[key] = items.join(', ').slice(0, 400);
      }
      continue;
    }
    if (typeof val === 'boolean') {
      continue;
    }
    const str = String(val).trim();
    if (!str) continue;
    if (str.startsWith('data:image/')) {
      cleaned[key] = '[फोटो अपलोड की गई]';
    } else {
      cleaned[key] = str.slice(0, 500);
    }
  }
  return cleaned;
}

export function hasMeaningfulDraftInput(
  cleaned: Record<string, string>,
  ignoreKeys: string[] = []
): boolean {
  const ignored = new Set(ignoreKeys);
  return Object.entries(cleaned).some(([k, v]) => !ignored.has(k) && v.trim().length > 0);
}

export function saveAbandonedFormDraft(params: {
  currentUser: User | null | undefined;
  module: AbandonedDraftModuleKey;
  stage: AbandonedDraftStage;
  formData: Record<string, unknown>;
  ignoreKeysForMeaningfulness?: string[];
  linkedItemId?: string;
  linkedTitle?: string;
  useBeacon?: boolean;
}): void {
  const {
    currentUser,
    module,
    stage,
    formData,
    ignoreKeysForMeaningfulness = [],
    linkedItemId,
    linkedTitle,
    useBeacon = false,
  } = params;

  if (!currentUser || (!currentUser.id && !currentUser.mobile && !currentUser.username)) {
    return;
  }

  const cleaned = sanitizeDraftFields(formData);
  if (
    stage === 'HALF_FILLED_FORM' &&
    !hasMeaningfulDraftInput(cleaned, ignoreKeysForMeaningfulness)
  ) {
    return;
  }

  const payload = {
    module,
    moduleLabel: ABANDONED_MODULE_LABELS[module] || module,
    stage,
    userId: currentUser.id,
    userName: currentUser.fullName,
    username: currentUser.username,
    userMobile: currentUser.mobile,
    userEmail: currentUser.email,
    userWard: currentUser.wardLocality,
    linkedItemId,
    linkedTitle,
    formData: cleaned,
  };

  try {
    const bodyStr = JSON.stringify(payload);
    if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([bodyStr], { type: 'application/json' });
      navigator.sendBeacon('/api/abandoned-drafts', blob);
      return;
    }
    fetch('/api/abandoned-drafts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyStr,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

export function clearAbandonedFormDraft(params: {
  currentUser: User | null | undefined;
  module: AbandonedDraftModuleKey;
  stage?: AbandonedDraftStage;
  linkedItemId?: string;
}): void {
  const { currentUser, module, stage, linkedItemId } = params;
  if (!currentUser || (!currentUser.id && !currentUser.mobile && !currentUser.username)) {
    return;
  }
  try {
    fetch('/api/abandoned-drafts/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module,
        stage,
        linkedItemId,
        userId: currentUser.id,
        userMobile: currentUser.mobile,
        username: currentUser.username,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
