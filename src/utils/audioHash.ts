/**
 * Shared deterministic FNV-1a hash used at build time (scripts/generate-audio.mjs)
 * and runtime (src/services/speechService.ts) to map Spanish text -> /audio/es_<hash>.mp3.
 */
export function normalizeAudioText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function hashAudioText(text: string): string {
  const normalized = normalizeAudioText(text);
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `es_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}
