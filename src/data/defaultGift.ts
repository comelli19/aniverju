import type { GiftData } from '../types/gift';
import { DEFAULT_SONGS } from './defaultSongs';

/**
 * Conteúdo padrão do presente.
 * O PIN inicial do Modo Editor é "0912" (9 de dezembro).
 */
export const DEFAULT_GIFT: GiftData = {
  editorPin: '0912',
  songs: DEFAULT_SONGS,
  photos: [],
  letters: [],
  dailyNotes: [],
};
