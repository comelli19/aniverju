import { normalizeUrl, type SongItem } from './music';

export type TabId = 'cronometro' | 'musicas' | 'fotos' | 'carta';

export type DailyNoteKind = 'sobre-ela' | 'dica-presente';

export interface DailyNote {
  id: string;
  /** Local date in YYYY-MM-DD format */
  date: string;
  kind: DailyNoteKind;
  text: string;
}

export interface PhotoItem {
  id: string;
  url: string;
  caption: string;
  date?: string;
}

export interface LetterItem {
  id: string;
  author: string;
  relation?: string;
  title: string;
  body: string;
  signature?: string;
}

export interface GiftData {
  songs: SongItem[];
  photos: PhotoItem[];
  letters: LetterItem[];
  dailyNotes: DailyNote[];
  editorPin: string;
}

export function encodeGiftToHash(data: GiftData): string {
  try {
    // Only include external-URL photos in URL hash (base64 local uploads are too large for URL hashes)
    const shareablePhotos = data.photos
      .filter((p) => !p.url.startsWith('data:'))
      .map((p) => ({
        u: p.url,
        c: p.caption,
        ...(p.date ? { d: p.date } : {}),
      }));

    const compact = {
      s: data.songs.map((s) => ({
        t: s.title,
        a: s.artist,
        u: s.url,
        ...(s.note ? { n: s.note } : {}),
      })),
      p: shareablePhotos,
      ls: data.letters.map((l) => ({
        a: l.author,
        ...(l.relation ? { r: l.relation } : {}),
        t: l.title,
        b: l.body,
        ...(l.signature ? { g: l.signature } : {}),
      })),
      dn: data.dailyNotes.map((n) => ({
        d: n.date,
        k: n.kind === 'dica-presente' ? 'p' : 's',
        x: n.text,
      })),
    };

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

export function decodeGiftFromHash(encoded: string): Partial<GiftData> | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);

    if (!parsed || typeof parsed !== 'object') return null;

    const rawSongs: unknown[] = Array.isArray(parsed.s) ? parsed.s : [];
    const songs: SongItem[] = rawSongs
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter((item) => typeof item.t === 'string' && typeof item.u === 'string')
      .map((item, idx) => ({
        id: `shared-song-${idx}`,
        title: String(item.t).slice(0, 120),
        artist: typeof item.a === 'string' ? item.a.slice(0, 100) : '',
        url: normalizeUrl(String(item.u)),
        note: typeof item.n === 'string' ? item.n.slice(0, 240) : undefined,
      }));

    const rawPhotos: unknown[] = Array.isArray(parsed.p) ? parsed.p : [];
    const photos: PhotoItem[] = rawPhotos
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter((item) => typeof item.u === 'string')
      .map((item, idx) => ({
        id: `shared-photo-${idx}`,
        url: normalizeUrl(String(item.u)),
        caption: typeof item.c === 'string' ? item.c.slice(0, 120) : '',
        date: typeof item.d === 'string' ? item.d.slice(0, 40) : undefined,
      }));

    let letters: LetterItem[] = [];
    if (Array.isArray(parsed.ls)) {
      const rawLetters: unknown[] = parsed.ls;
      letters = rawLetters
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter((item) => typeof item.b === 'string' && item.b.trim().length > 0)
        .map((item, idx) => ({
          id: `shared-letter-${idx}`,
          author: typeof item.a === 'string' && item.a.trim() ? item.a.slice(0, 80) : 'Com carinho',
          relation: typeof item.r === 'string' && item.r.trim() ? item.r.slice(0, 60) : undefined,
          title:
            typeof item.t === 'string' && item.t.trim()
              ? item.t.slice(0, 120)
              : 'Para você, no seu dia',
          body: String(item.b).slice(0, 6000),
          signature: typeof item.g === 'string' && item.g.trim() ? item.g.slice(0, 100) : undefined,
        }));
    } else if (parsed.l && typeof parsed.l === 'object' && typeof parsed.l.b === 'string' && parsed.l.b.trim()) {
      letters = [
        {
          id: 'shared-letter-0',
          author:
            typeof parsed.l.g === 'string' && parsed.l.g.trim()
              ? parsed.l.g.slice(0, 80)
              : 'Com amor',
          title:
            typeof parsed.l.t === 'string' && parsed.l.t.trim()
              ? parsed.l.t.slice(0, 120)
              : 'Para você, no seu dia',
          body: String(parsed.l.b).slice(0, 6000),
          signature:
            typeof parsed.l.g === 'string' && parsed.l.g.trim()
              ? parsed.l.g.slice(0, 100)
              : undefined,
        },
      ];
    }

    const rawDailyNotes: unknown[] = Array.isArray(parsed.dn) ? parsed.dn : [];
    const dailyNotes: DailyNote[] = rawDailyNotes
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter(
        (item) =>
          typeof item.d === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.d) &&
          typeof item.x === 'string' &&
          item.x.trim().length > 0
      )
      .map((item, idx) => ({
        id: `shared-note-${idx}`,
        date: String(item.d),
        kind: item.k === 'p' ? 'dica-presente' : 'sobre-ela',
        text: String(item.x).slice(0, 320),
      }));

    return {
      songs,
      photos,
      letters,
      dailyNotes,
    };
  } catch {
    return null;
  }
}

export async function compressImageFile(file: File, maxDimension = 1200, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
