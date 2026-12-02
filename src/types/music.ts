export type MusicPlatform = 'spotify' | 'youtube' | 'link';

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  url: string;
  note?: string;
}

export interface ParsedMusicEmbed {
  platform: MusicPlatform;
  embedUrl: string | null;
  label: string;
}

export function parseMusicUrl(rawUrl: string): ParsedMusicEmbed {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { platform: 'link', embedUrl: null, label: 'Link' };
  }

  let normalized = trimmed;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // Spotify: open.spotify.com/track|album|playlist|episode/<id> (supports locale prefix like /intl-pt/)
    if (host === 'open.spotify.com' || host === 'play.spotify.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      const validTypes = ['track', 'album', 'playlist', 'episode'];
      const typeIndex = segments.findIndex((seg) => validTypes.includes(seg));
      if (typeIndex !== -1 && segments[typeIndex + 1]) {
        const type = segments[typeIndex];
        const id = segments[typeIndex + 1];
        return {
          platform: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
          label: 'Spotify',
        };
      }
    }

    // YouTube & YouTube Music
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtu.be'
    ) {
      let videoId: string | null = null;

      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      } else {
        videoId = parsed.searchParams.get('v');
      }

      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          platform: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          label: 'YouTube',
        };
      }
    }
  } catch {
    return { platform: 'link', embedUrl: null, label: 'Link' };
  }

  return { platform: 'link', embedUrl: null, label: 'Link externo' };
}

export function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(normalized);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}

export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function encodeSongsToHash(songs: SongItem[]): string {
  try {
    const compact = songs.map((s) => ({
      t: s.title,
      a: s.artist,
      u: s.url,
      ...(s.note ? { n: s.note } : {}),
    }));
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeSongsFromHash(encoded: string): SongItem[] | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return null;

    return parsed
      .filter((item) => item && typeof item.t === 'string' && typeof item.u === 'string')
      .map((item, idx) => ({
        id: `shared-${idx}-${Date.now()}`,
        title: String(item.t).slice(0, 120),
        artist: typeof item.a === 'string' ? item.a.slice(0, 100) : '',
        url: normalizeUrl(String(item.u)),
        note: typeof item.n === 'string' ? item.n.slice(0, 240) : undefined,
      }));
  } catch {
    return null;
  }
}
