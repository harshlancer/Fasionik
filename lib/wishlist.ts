const WISHLIST_KEY = 'fasionik_wishlist_v1';

export function readWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeWishlist(ids: string[]): string[] {
  if (typeof window === 'undefined') return ids;
  const unique = Array.from(new Set(ids));
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(unique));
  window.dispatchEvent(new Event('fasionik:wishlist'));
  return unique;
}

export function toggleWishlistId(productId: string): { ids: string[]; added: boolean } {
  const current = readWishlist();
  const exists = current.includes(productId);
  const next = exists ? current.filter((id) => id !== productId) : [productId, ...current];
  return { ids: writeWishlist(next), added: !exists };
}
