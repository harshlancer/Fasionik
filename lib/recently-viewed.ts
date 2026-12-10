const RECENT_KEY = 'fasionik_recently_viewed_v1';

export function readRecentlyViewed(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(productId: string): void {
  if (typeof window === 'undefined' || !productId) return;
  const current = readRecentlyViewed().filter((id) => id !== productId);
  const next = [productId, ...current].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}
