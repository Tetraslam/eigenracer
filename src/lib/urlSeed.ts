/** Read/write track seed in the URL for sharing. */

export function readSeedFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const seed = new URLSearchParams(window.location.search).get('seed');
  if (!seed) return null;
  return seed.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 8) || null;
}

export function writeSeedToUrl(seedLabel: string): void {
  if (typeof window === 'undefined' || !seedLabel) return;
  const url = new URL(window.location.href);
  url.searchParams.set('seed', seedLabel);
  window.history.replaceState({}, '', url.toString());
}

export function clearSeedFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('seed');
  window.history.replaceState({}, '', url.toString());
}
