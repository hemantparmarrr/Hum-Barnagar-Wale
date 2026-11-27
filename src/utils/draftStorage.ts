import { GrievanceCategory } from '../types';

export interface SocialPostDraft {
  postContent: string;
  selectedFeeling: string | null;
  selectedTags: string[];
  savedAt: string;
}

export interface CivicComplaintDraft {
  title: string;
  category: GrievanceCategory;
  wardLocality: string;
  customWard: string;
  address: string;
  description: string;
  userName: string;
  userMobile: string;
  photoUrlInput: string;
  hasLocation: boolean;
  savedAt: string;
}

export const getSocialPostDraftKey = (userId?: string | null): string =>
  `bn_draft_social_post_v1_${userId ? String(userId) : 'guest'}`;

export const getCivicComplaintDraftKey = (userId?: string | null): string =>
  `bn_draft_civic_complaint_v1_${userId ? String(userId) : 'guest'}`;

export const readDraft = <T,>(key: string): T | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

export const writeDraft = <T,>(key: string, value: T): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const clearDraft = (key: string): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
};

export const formatDraftSavedTime = (iso?: string | null): string => {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
};
