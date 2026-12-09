/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, KeyRound, Link2, Lock, LogOut, PartyPopper } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import AmbientParticles from './components/AmbientParticles';
import DailyHintSection from './components/DailyHintSection';
import EditorAuthModal from './components/EditorAuthModal';
import FloatingKitties from './components/FloatingKitties';
import LetterSection from './components/LetterSection';
import MusicSection from './components/MusicSection';
import PhotosSection from './components/PhotosSection';
import { DEFAULT_GIFT } from './data/defaultGift';
import { launchBirthdayConfetti } from './utils/celebration';
import {
  decodeGiftFromHash,
  encodeGiftToHash,
  type GiftData,
  type TabId,
} from './types/gift';
import { decodeSongsFromHash } from './types/music';

const STORAGE_KEY = 'nove_de_dezembro_gift_v3';
const LEGACY_STORAGE_KEY_V2 = 'nove_de_dezembro_gift_v2';
const LEGACY_SONGS_KEY = 'nove_de_dezembro_songs_v1';

function computeGiftFingerprint(data: GiftData): string {
  const parts = [
    data.editorPin,
    `s:${data.songs.length}:${data.songs.map((s) => `${s.id}|${s.title}|${s.url}`).join(',')}`,
    `p:${data.photos.length}:${data.photos.map((p) => `${p.id}|${p.caption}|${p.url.length}`).join(',')}`,
    `l:${data.letters.length}:${data.letters.map((l) => `${l.id}|${l.author}|${l.body.length}`).join(',')}`,
    `d:${data.dailyNotes.length}:${data.dailyNotes.map((n) => `${n.date}|${n.text.length}`).join(',')}`,
  ];
  return parts.join('::');
}

const DEFAULT_GIFT_FINGERPRINT = computeGiftFingerprint(DEFAULT_GIFT);

function hasAnyGiftContent(data: GiftData): boolean {
  return (
    data.songs.length > 0 ||
    data.photos.length > 0 ||
    data.letters.length > 0 ||
    data.dailyNotes.length > 0
  );
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isBirthday: boolean;
  targetYear: number;
}

function getTargetDate(now: Date): { target: Date; isTodayBirthday: boolean; targetYear: number } {
  const year = now.getFullYear();
  const isDec9 = now.getMonth() === 11 && now.getDate() === 9;

  if (isDec9) {
    return {
      target: new Date(year, 11, 9, 0, 0, 0, 0),
      isTodayBirthday: true,
      targetYear: year,
    };
  }

  let targetYear = year;
  const dec9ThisYear = new Date(year, 11, 9, 0, 0, 0, 0);
  if (now.getTime() >= dec9ThisYear.getTime()) {
    targetYear = year + 1;
  }

  return {
    target: new Date(targetYear, 11, 9, 0, 0, 0, 0),
    isTodayBirthday: false,
    targetYear,
  };
}

function calculateTimeLeft(): TimeLeft {
  const now = new Date();
  const { target, isTodayBirthday, targetYear } = getTargetDate(now);

  if (isTodayBirthday) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isBirthday: true,
      targetYear,
    };
  }

  const diff = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diff / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isBirthday: diff === 0,
    targetYear,
  };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function loadInitialGift(): { gift: GiftData; isSharedGiftUrl: boolean } {
  if (typeof window === 'undefined') {
    return { gift: DEFAULT_GIFT, isSharedGiftUrl: false };
  }

  const hash = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(hash);

  // Full gift hash (#d=...)
  const encodedGift = hashParams.get('d');
  if (encodedGift) {
    const decoded = decodeGiftFromHash(encodedGift);
    if (decoded) {
      return {
        gift: {
          ...DEFAULT_GIFT,
          songs: decoded.songs ?? DEFAULT_GIFT.songs,
          photos: decoded.photos ?? DEFAULT_GIFT.photos,
          letters: decoded.letters ?? DEFAULT_GIFT.letters,
          dailyNotes: decoded.dailyNotes ?? DEFAULT_GIFT.dailyNotes,
        },
        isSharedGiftUrl: true,
      };
    }
  }

  // Legacy songs-only hash (#m=...)
  const encodedSongs = hashParams.get('m');
  if (encodedSongs) {
    const decodedSongs = decodeSongsFromHash(encodedSongs);
    if (decodedSongs) {
      return {
        gift: {
          ...DEFAULT_GIFT,
          songs: decodedSongs,
        },
        isSharedGiftUrl: true,
      };
    }
  }

  const defaultHasContent = hasAnyGiftContent(DEFAULT_GIFT);

  try {
    // v3 storage binds local drafts to the deployed DEFAULT_GIFT fingerprint.
    // Whenever a new defaultGift.ts is deployed on Vercel, every browser immediately picks up the new content.
    const savedV3 = window.localStorage.getItem(STORAGE_KEY);
    if (savedV3) {
      const wrapper = JSON.parse(savedV3);
      if (
        wrapper &&
        typeof wrapper === 'object' &&
        wrapper.baseFingerprint === DEFAULT_GIFT_FINGERPRINT &&
        wrapper.gift &&
        typeof wrapper.gift === 'object'
      ) {
        const parsed = wrapper.gift;
        const candidate: GiftData = {
          editorPin:
            typeof parsed.editorPin === 'string' && parsed.editorPin.trim()
              ? parsed.editorPin
              : DEFAULT_GIFT.editorPin,
          songs: Array.isArray(parsed.songs) ? parsed.songs : DEFAULT_GIFT.songs,
          photos: Array.isArray(parsed.photos) ? parsed.photos : DEFAULT_GIFT.photos,
          letters: Array.isArray(parsed.letters) ? parsed.letters : DEFAULT_GIFT.letters,
          dailyNotes: Array.isArray(parsed.dailyNotes)
            ? parsed.dailyNotes
            : DEFAULT_GIFT.dailyNotes,
        };
        return { gift: candidate, isSharedGiftUrl: false };
      }
    }

    // Only migrate legacy v2/v1 browser drafts when the deployed DEFAULT_GIFT is still empty
    if (!defaultHasContent) {
      const savedV2 = window.localStorage.getItem(LEGACY_STORAGE_KEY_V2);
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        if (parsed && typeof parsed === 'object') {
          let letters = DEFAULT_GIFT.letters;
          if (Array.isArray(parsed.letters)) {
            letters = parsed.letters;
          } else if (
            parsed.letter &&
            typeof parsed.letter === 'object' &&
            typeof parsed.letter.body === 'string' &&
            parsed.letter.body.trim()
          ) {
            letters = [
              {
                id: 'migrated-letter-0',
                author:
                  typeof parsed.letter.signature === 'string' && parsed.letter.signature.trim()
                    ? parsed.letter.signature.trim()
                    : 'Com amor',
                title:
                  typeof parsed.letter.title === 'string' && parsed.letter.title.trim()
                    ? parsed.letter.title.trim()
                    : 'Para você, no seu dia',
                body: parsed.letter.body,
                signature:
                  typeof parsed.letter.signature === 'string' && parsed.letter.signature.trim()
                    ? parsed.letter.signature.trim()
                    : undefined,
              },
            ];
          }

          const candidate: GiftData = {
            editorPin:
              typeof parsed.editorPin === 'string' && parsed.editorPin.trim()
                ? parsed.editorPin
                : DEFAULT_GIFT.editorPin,
            songs: Array.isArray(parsed.songs) ? parsed.songs : DEFAULT_GIFT.songs,
            photos: Array.isArray(parsed.photos) ? parsed.photos : DEFAULT_GIFT.photos,
            letters,
            dailyNotes: Array.isArray(parsed.dailyNotes)
              ? parsed.dailyNotes
              : DEFAULT_GIFT.dailyNotes,
          };

          if (hasAnyGiftContent(candidate)) {
            return { gift: candidate, isSharedGiftUrl: false };
          }
        }
      }

      const legacySongsRaw = window.localStorage.getItem(LEGACY_SONGS_KEY);
      if (legacySongsRaw) {
        const legacySongs = JSON.parse(legacySongsRaw);
        if (Array.isArray(legacySongs) && legacySongs.length > 0) {
          return {
            gift: {
              ...DEFAULT_GIFT,
              songs: legacySongs,
            },
            isSharedGiftUrl: false,
          };
        }
      }
    }
  } catch {
    // Fallback cleanly if storage is unavailable
  }

  return { gift: DEFAULT_GIFT, isSharedGiftUrl: false };
}

interface TimeUnitProps {
  value: string;
  label: string;
}

function TimeUnit({ value, label }: TimeUnitProps) {
  return (
    <div className="flex flex-col items-center justify-center px-2 py-4 sm:px-5 sm:py-6 md:px-7 md:py-8">
      <span className="metallic-digit font-mono text-[clamp(3.25rem,11.2vw,9.25rem)] font-light leading-none tracking-[-0.04em] tabular-nums select-none">
        {value}
      </span>
      <span className="mt-3 sm:mt-4 text-xs sm:text-sm font-medium tracking-[0.06em] text-[#a5c0e0]">
        {label}
      </span>
    </div>
  );
}

function ColonDivider() {
  return (
    <span
      aria-hidden="true"
      className="hidden sm:inline-block pb-8 font-mono text-[clamp(2.5rem,7vw,5.75rem)] font-light leading-none text-[#a5c0e0]/45 select-none"
    >
      :
    </span>
  );
}

const TABS: { id: TabId; label: string; lockable: boolean }[] = [
  { id: 'cronometro', label: 'Cronômetro', lockable: false },
  { id: 'musicas', label: 'Músicas', lockable: true },
  { id: 'fotos', label: 'Fotos', lockable: true },
  { id: 'carta', label: 'Cartas', lockable: true },
];

export default function App() {
  const [{ gift: initialGift, isSharedGiftUrl }] = useState(() => loadInitialGift());
  const [gift, setGift] = useState<GiftData>(initialGift);
  const [activeTab, setActiveTab] = useState<TabId>('cronometro');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft());
  const prefersReducedMotion = useReducedMotion();
  const hasCelebratedRef = useRef(false);
  const tabTransitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 250);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (tabTransitionTimerRef.current !== null) {
        window.clearTimeout(tabTransitionTimerRef.current);
      }
    };
  }, []);

  function handleTabChange(nextTab: TabId) {
    if (nextTab === activeTab) return;

    if (tabTransitionTimerRef.current !== null) {
      window.clearTimeout(tabTransitionTimerRef.current);
      tabTransitionTimerRef.current = null;
    }

    setActiveTab(nextTab);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });

    if (prefersReducedMotion) {
      setIsTabLoading(false);
      return;
    }

    setIsTabLoading(true);
    tabTransitionTimerRef.current = window.setTimeout(() => {
      setIsTabLoading(false);
      tabTransitionTimerRef.current = null;
    }, 220);
  }

  // Automatically launch confetti once as soon as the countdown reaches zero (Dec 9)
  useEffect(() => {
    if (timeLeft.isBirthday && !hasCelebratedRef.current) {
      hasCelebratedRef.current = true;
      return launchBirthdayConfetti();
    }
    if (!timeLeft.isBirthday) {
      hasCelebratedRef.current = false;
    }
  }, [timeLeft.isBirthday]);

  // Persist changes locally only when creator is actively editing, tagged with the current deployed baseFingerprint
  useEffect(() => {
    if (!isEditorMode) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          baseFingerprint: DEFAULT_GIFT_FINGERPRINT,
          gift,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [gift, isEditorMode]);

  // By default (for her), ONLY the Cronômetro tab is unlocked before Dec 9.
  // The other 3 tabs unlock automatically at Dec 9 00:00, or when the creator unlocks Editor Mode with the PIN.
  const areOtherTabsUnlocked = timeLeft.isBirthday || isEditorMode;

  const countdownSummary = `${timeLeft.days}d ${padTwo(timeLeft.hours)}:${padTwo(timeLeft.minutes)}:${padTwo(timeLeft.seconds)}`;

  function buildDefaultGiftFileContent(): string {
    return `import type { GiftData } from '../types/gift';\n\n/**\n * Conteúdo salvo do presente.\n * Substitua o arquivo src/data/defaultGift.ts no seu projeto e faça o deploy na Vercel.\n */\nexport const DEFAULT_GIFT: GiftData = ${JSON.stringify(gift, null, 2)};\n`;
  }

  function handleDownloadDefaultGiftTs() {
    const fileContent = buildDefaultGiftFileContent();
    const blob = new Blob([fileContent], { type: 'text/typescript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'defaultGift.ts';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleCopyDefaultGiftCode() {
    const fileContent = buildDefaultGiftFileContent();
    try {
      await navigator.clipboard.writeText(fileContent);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = fileContent;
      textarea.className = 'fixed opacity-0 pointer-events-none';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2600);
    }
  }

  async function handleCopyShareLink() {
    const base = `${window.location.origin}${window.location.pathname}`;
    const encoded = encodeGiftToHash(gift);
    const shareUrl = encoded ? `${base}#d=${encoded}` : base;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.className = 'fixed opacity-0 pointer-events-none';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    }
  }

  return (
    <div className="metallic-blue-canvas relative flex min-h-screen w-full flex-col overflow-x-hidden">
      {/* Subtle brushed-metal grain & ambient sheen */}
      <div
        aria-hidden="true"
        className="metallic-sheen pointer-events-none fixed inset-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-48 left-1/2 h-[34rem] w-[64rem] -translate-x-1/2 rounded-full bg-[#5a94d6]/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-48 left-1/2 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-[#244e85]/20 blur-[120px]"
      />
      <AmbientParticles />
      <FloatingKitties />

      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#b4d2f5]/14 bg-[#091526]/78 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('cronometro')}
            className="font-serif text-lg font-medium tracking-[0.01em] text-[#f2f7ff] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 sm:text-xl"
          >
            9 de Dezembro
          </button>

          {/* Zone 2: 4 clean single-line tab links */}
          <nav
            aria-label="Seções do site"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isLocked = tab.lockable && !areOtherTabsUnlocked;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex min-h-[40px] items-center gap-1.5 px-0.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9ec2eb] ${
                    isActive
                      ? 'text-[#f2f7ff]'
                      : isLocked
                        ? 'text-[#7999be] hover:text-[#b4d0f0]'
                        : 'text-[#a3c0e2] hover:text-[#f2f7ff]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isLocked && <Lock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />}
                  {isActive && (
                    <motion.span
                      layoutId="desktop-tab-indicator"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#b9d7fa]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {isEditorMode ? (
              <button
                type="button"
                onClick={() => {
                  setIsEditorMode(false);
                  handleTabChange('cronometro');
                }}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#b4d2f5]/28 bg-[#183963] px-3.5 py-2 text-xs font-medium text-[#f2f7ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#224e85] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sair da edição</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#b4d2f5]/18 bg-[#0e223d]/80 px-3.5 py-2 text-xs font-medium text-[#a9c4e4] whitespace-nowrap shrink-0 transition-colors hover:border-[#b4d2f5]/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact mobile tab row */}
        <nav
          aria-label="Seções do site (mobile)"
          className="flex items-center justify-around border-t border-[#b4d2f5]/10 px-2 md:hidden"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const isLocked = tab.lockable && !areOtherTabsUnlocked;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex min-h-[42px] items-center gap-1 px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#f2f7ff]'
                    : isLocked
                      ? 'text-[#7999be]'
                      : 'text-[#a3c0e2]'
                }`}
              >
                <span>{tab.label}</span>
                {isLocked && <Lock className="h-3 w-3 opacity-75" aria-hidden="true" />}
                {isActive && (
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[#b9d7fa]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Subtle metallic top transition progress bar */}
        <AnimatePresence>
          {isTabLoading && !prefersReducedMotion && (
            <motion.div
              key="tab-loading-bar"
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0.9 }}
              animate={{ scaleX: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#5a94d6]/40 via-[#dcebff] to-[#9ec2eb]/60"
            />
          )}
        </AnimatePresence>
      </header>

      {/* Editor-only utility bar (never shown to her) */}
      {isEditorMode && (
        <div className="relative z-20 border-b border-[#b4d2f5]/14 bg-[#102645]/85">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
            <p className="text-xs text-[#c7dcf5]">
              <span>Modo edição ativo</span>
              <span aria-hidden="true" className="mx-2 text-[#6f93be]">
                ·
              </span>
              <span>As abas Músicas, Fotos e Cartas seguem bloqueadas para ela até 09/12.</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyDefaultGiftCode}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#b4d2f5]/25 bg-[#16365e] px-3.5 py-1.5 text-xs font-medium text-[#edf4ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f497d]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Código copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar p/ GitHub</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadDefaultGiftTs}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#b4d2f5]/25 bg-[#16365e] px-3.5 py-1.5 text-xs font-medium text-[#edf4ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f497d]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Baixar p/ Vercel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  launchBirthdayConfetti();
                }}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#b4d2f5]/25 bg-[#16365e] px-3.5 py-1.5 text-xs font-medium text-[#edf4ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f497d]"
              >
                <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Testar confete</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#dcebff] px-3.5 py-1.5 text-xs font-semibold text-[#09172b] whitespace-nowrap shrink-0 transition-colors hover:bg-white"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Link copiado</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar link para ela</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Tab Content with loading state & scale/depth Framer Motion transition */}
      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {isTabLoading ? (
            <motion.div
              key="tab-loading-state"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-4xl flex-col items-center justify-center px-4 py-16 text-center"
            >
              <div className="relative flex h-12 w-12 items-center justify-center">
                <motion.span
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                  className="h-11 w-11 rounded-full border-2 border-[#b4d2f5]/18 border-t-[#dcebff]"
                />
              </div>
              <p className="mt-4 font-serif italic text-lg text-[#b9d4f2]">
                Abrindo {TABS.find((t) => t.id === activeTab)?.label.toLowerCase()}...
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: 14, filter: 'blur(4px)' }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.98, y: -10, filter: 'blur(3px)' }
              }
              transition={{
                duration: prefersReducedMotion ? 0 : 0.32,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {activeTab === 'cronometro' && (
                <section
                  aria-label="Contagem regressiva até 9 de dezembro"
                  className="mx-auto flex min-h-[calc(100vh-5.5rem)] w-full max-w-6xl flex-col items-center justify-center px-4 py-14 text-center sm:px-8"
                >
                  <p className="font-serif italic text-xl sm:text-2xl md:text-[1.75rem] tracking-[0.03em] text-[#c7dcf4]/90">
                    Contagem regressiva para
                  </p>

                  <h1 className="mt-2 font-serif font-medium text-4xl sm:text-5xl md:text-6xl tracking-[-0.015em] text-[#f2f7ff] text-balance">
                    9 de Dezembro
                  </h1>

                  <div className="mt-6 h-px w-24 bg-gradient-to-r from-transparent via-[#9ec2eb]/55 to-transparent" />

                  {timeLeft.isBirthday ? (
                    <div className="metallic-plate mt-10 w-full max-w-3xl rounded-2xl border border-[#b4d2f5]/20 px-8 py-14 backdrop-blur-md">
                      <p className="metallic-digit font-mono text-[clamp(3.25rem,10vw,7.5rem)] font-light leading-none tracking-[-0.04em] tabular-nums">
                        00:00:00
                      </p>
                      <p className="mt-6 font-serif text-2xl sm:text-3xl text-[#edf4ff]">
                        Chegou o dia 9 de dezembro.
                      </p>
                      <p className="mt-2 text-sm text-[#a6c2e2]">
                        Todas as abas agora estão abertas para você explorar.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          launchBirthdayConfetti();
                        }}
                        className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#b4d2f5]/25 bg-[#16365e] px-5 py-2.5 text-sm font-medium text-[#f2f7ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f497d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                      >
                        <PartyPopper className="h-4 w-4" aria-hidden="true" />
                        <span>Celebrar novamente</span>
                      </button>
                    </div>
                  ) : (
                    <div className="metallic-plate mt-10 w-full rounded-2xl border border-[#b4d2f5]/18 px-3 py-6 sm:px-6 sm:py-8 md:px-10 md:py-10 backdrop-blur-md">
                      <div className="grid grid-cols-2 gap-y-4 sm:flex sm:items-center sm:justify-between md:justify-center md:gap-2">
                        <TimeUnit
                          value={padTwo(timeLeft.days)}
                          label={timeLeft.days === 1 ? 'Dia' : 'Dias'}
                        />
                        <ColonDivider />
                        <TimeUnit
                          value={padTwo(timeLeft.hours)}
                          label={timeLeft.hours === 1 ? 'Hora' : 'Horas'}
                        />
                        <ColonDivider />
                        <TimeUnit
                          value={padTwo(timeLeft.minutes)}
                          label={timeLeft.minutes === 1 ? 'Minuto' : 'Minutos'}
                        />
                        <ColonDivider />
                        <TimeUnit
                          value={padTwo(timeLeft.seconds)}
                          label={timeLeft.seconds === 1 ? 'Segundo' : 'Segundos'}
                        />
                      </div>
                    </div>
                  )}

                  <p className="mt-8 text-sm tracking-[0.06em] text-[#8eadcf]">
                    <span>09 · 12 · {timeLeft.targetYear}</span>
                    <span aria-hidden="true" className="mx-2 text-[#6488b3]">
                      ·
                    </span>
                    <span>00:00</span>
                  </p>

                  <DailyHintSection
                    notes={gift.dailyNotes}
                    onChangeNotes={(dailyNotes) => setGift((prev) => ({ ...prev, dailyNotes }))}
                    isEditorMode={isEditorMode}
                    targetYear={timeLeft.targetYear}
                  />
                </section>
              )}

              {activeTab === 'musicas' && (
                <MusicSection
                  songs={gift.songs}
                  onChangeSongs={(songs) => setGift((prev) => ({ ...prev, songs }))}
                  isUnlocked={areOtherTabsUnlocked}
                  isEditorMode={isEditorMode}
                  countdownSummary={countdownSummary}
                  targetYear={timeLeft.targetYear}
                  onGoToTimer={() => handleTabChange('cronometro')}
                />
              )}

              {activeTab === 'fotos' && (
                <PhotosSection
                  photos={gift.photos}
                  onChangePhotos={(photos) => setGift((prev) => ({ ...prev, photos }))}
                  isUnlocked={areOtherTabsUnlocked}
                  isEditorMode={isEditorMode}
                  countdownSummary={countdownSummary}
                  targetYear={timeLeft.targetYear}
                  onGoToTimer={() => handleTabChange('cronometro')}
                />
              )}

              {activeTab === 'carta' && (
                <LetterSection
                  letters={gift.letters}
                  onChangeLetters={(letters) => setGift((prev) => ({ ...prev, letters }))}
                  isUnlocked={areOtherTabsUnlocked}
                  isEditorMode={isEditorMode}
                  countdownSummary={countdownSummary}
                  targetYear={timeLeft.targetYear}
                  onGoToTimer={() => handleTabChange('cronometro')}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <EditorAuthModal
        isOpen={showAuthModal}
        expectedPin={gift.editorPin}
        onSuccess={() => {
          setShowAuthModal(false);
          setIsEditorMode(true);
        }}
        onClose={() => setShowAuthModal(false)}
      />
    </div>
  );
}
