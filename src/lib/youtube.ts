const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export const MAX_VIDEO_URL_LENGTH = 200;

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > MAX_VIDEO_URL_LENGTH) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;

  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  } else if (parsed.pathname.startsWith('/live/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  }

  if (!candidate || !VIDEO_ID_PATTERN.test(candidate)) return null;
  return candidate;
}

export function getYouTubeEmbedUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null;
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}

export function isValidMotivationVideoInput(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (trimmed === '') return true;
  return extractYouTubeVideoId(trimmed) !== null;
}
