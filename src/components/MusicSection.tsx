import { FormEvent, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Music, Plus, Trash2 } from 'lucide-react';
import {
  isValidHttpUrl,
  normalizeUrl,
  parseMusicUrl,
  type SongItem,
} from '../types/music';
import LockedTabView from './LockedTabView';

interface MusicSectionProps {
  songs: SongItem[];
  onChangeSongs: (next: SongItem[]) => void;
  isUnlocked: boolean;
  isEditorMode: boolean;
  countdownSummary: string;
  targetYear: number;
  onGoToTimer: () => void;
}

export default function MusicSection({
  songs,
  onChangeSongs,
  isUnlocked,
  isEditorMode,
  countdownSummary,
  targetYear,
  onGoToTimer,
}: MusicSectionProps) {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [artistInput, setArtistInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const detectedPlatform = useMemo(() => {
    if (!urlInput.trim()) return null;
    return parseMusicUrl(urlInput);
  }, [urlInput]);

  if (!isUnlocked) {
    const summary =
      songs.length === 0
        ? undefined
        : songs.length === 1
          ? '1 música guardada'
          : `${songs.length} músicas guardadas`;

    return (
      <LockedTabView
        sectionTitle="Nossas músicas"
        itemSummary={summary}
        description="A trilha sonora escolhida para você será revelada automaticamente quando o cronômetro zerar em 9 de dezembro."
        countdownSummary={countdownSummary}
        targetYear={targetYear}
        onGoToTimer={onGoToTimer}
      />
    );
  }

  function handleAddSong(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = titleInput.trim();
    const trimmedArtist = artistInput.trim();
    const trimmedUrl = urlInput.trim();
    const trimmedNote = noteInput.trim();

    if (!trimmedTitle) {
      setFormError('Escreva o nome da música.');
      return;
    }

    if (!isValidHttpUrl(trimmedUrl)) {
      setFormError('Cole um link válido do Spotify, YouTube ou outra plataforma.');
      return;
    }

    const newSong: SongItem = {
      id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: trimmedTitle,
      artist: trimmedArtist || 'Nossa trilha',
      url: normalizeUrl(trimmedUrl),
      note: trimmedNote || undefined,
    };

    onChangeSongs([...songs, newSong]);
    setUrlInput('');
    setTitleInput('');
    setArtistInput('');
    setNoteInput('');
  }

  function handleRemoveSong(id: string) {
    onChangeSongs(songs.filter((song) => song.id !== id));
  }

  function handleMoveSong(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= songs.length) return;
    const copy = [...songs];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    onChangeSongs(copy);
  }

  const trackCountText =
    songs.length === 0
      ? 'Nenhuma música adicionada ainda'
      : songs.length === 1
        ? '1 música guardada'
        : `${songs.length} músicas guardadas`;

  return (
    <section
      aria-label="Nossas músicas"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-24 pt-10 sm:px-8 sm:pb-32 sm:pt-14"
    >
      <div>
        <h2 className="font-serif text-3xl font-medium tracking-[-0.01em] text-[#f2f7ff] sm:text-4xl text-balance">
          Nossas músicas
        </h2>
        <p className="mt-2 text-sm text-[#98b6d9] sm:text-base">
          <span>Trilha sonora especial para 9 de dezembro</span>
          <span aria-hidden="true" className="mx-2 text-[#6e91ba]">
            ·
          </span>
          <span className="tabular-nums">{trackCountText}</span>
        </p>
      </div>

      <div className="mt-8 space-y-8">
        {/* Add Song Form (Editor Mode Only) */}
        {isEditorMode && (
          <form
            onSubmit={handleAddSong}
            className="metallic-plate rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-xl font-medium text-[#f2f7ff] sm:text-2xl">
                Adicionar música
              </h3>
              <p className="text-xs text-[#8fadcf]">
                Aceita links do Spotify, YouTube ou YouTube Music
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="song-url" className="block text-xs font-medium text-[#b5cde8]">
                  Link da música (Spotify ou YouTube)
                </label>
                <input
                  id="song-url"
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="https://open.spotify.com/track/... ou https://youtu.be/..."
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] transition-colors focus:border-[#7eb0e8] focus:outline-none"
                />
                {detectedPlatform && (
                  <p className="mt-1.5 text-xs text-[#9ac0eb]">
                    Detectado: {detectedPlatform.label}
                    {detectedPlatform.embedUrl
                      ? ' · player incorporado automaticamente'
                      : ' · abrirá como link externo'}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="song-title" className="block text-xs font-medium text-[#b5cde8]">
                  Nome da música
                </label>
                <input
                  id="song-title"
                  type="text"
                  value={titleInput}
                  onChange={(e) => {
                    setTitleInput(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Ex: Eu Sei Que Vou Te Amar"
                  maxLength={120}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] transition-colors focus:border-[#7eb0e8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="song-artist" className="block text-xs font-medium text-[#b5cde8]">
                  Artista
                </label>
                <input
                  id="song-artist"
                  type="text"
                  value={artistInput}
                  onChange={(e) => setArtistInput(e.target.value)}
                  placeholder="Ex: Tom Jobim"
                  maxLength={100}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] transition-colors focus:border-[#7eb0e8] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="song-note" className="block text-xs font-medium text-[#b5cde8]">
                  Recado sobre essa música (opcional)
                </label>
                <input
                  id="song-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Ex: Sempre me lembra daquele dia no carro..."
                  maxLength={240}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] transition-colors focus:border-[#7eb0e8] focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="mt-3 text-xs font-medium text-[#fca5a5]">
                {formError}
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#dcebff] px-5 py-2.5 text-sm font-semibold text-[#0a192e] whitespace-nowrap shrink-0 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Adicionar música</span>
              </button>
            </div>
          </form>
        )}

        {/* Song List */}
        {songs.length === 0 ? (
          <div className="rounded-2xl border border-[#b4d2f5]/14 bg-[#0b1b30]/45 px-6 py-12 text-center">
            <Music
              className="mx-auto h-7 w-7 text-[#7da3cf]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p className="mt-3 font-serif text-xl text-[#dbeafe]">Sua lista ainda está vazia</p>
            <p className="mt-1.5 text-sm text-[#8cabce]">
              {isEditorMode
                ? 'Cole acima o link de uma música do Spotify ou YouTube para começar a montar a trilha sonora.'
                : 'As músicas escolhidas aparecerão aqui.'}
            </p>
          </div>
        ) : (
          <ol className="space-y-5">
            {songs.map((song, index) => {
              const parsed = parseMusicUrl(song.url);
              const trackNumber = String(index + 1).padStart(2, '0');

              return (
                <li
                  key={song.id}
                  className="metallic-plate rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      <span className="pt-1 font-mono text-sm font-medium text-[#7fa4cf] tabular-nums">
                        {trackNumber}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-serif text-2xl font-medium leading-snug text-[#f2f7ff]">
                          {song.title}
                        </h4>
                        <p className="mt-1 text-sm text-[#98b7db]">
                          <span>{song.artist}</span>
                          <span aria-hidden="true" className="mx-2 text-[#678ab3]">
                            ·
                          </span>
                          <span>{parsed.label}</span>
                        </p>
                        {song.note && (
                          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#cfe0f5]">
                            &ldquo;{song.note}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-start">
                      <a
                        href={song.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir ${song.title} em nova aba`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#b4d2f5]/18 bg-[#0b1b31]/70 text-[#b4d0f0] transition-colors hover:border-[#b4d2f5]/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>

                      {isEditorMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMoveSong(index, -1)}
                            disabled={index === 0}
                            aria-label={`Mover ${song.title} para cima`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#b4d2f5]/18 bg-[#0b1b31]/70 text-[#b4d0f0] transition-colors hover:border-[#b4d2f5]/40 hover:text-white disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSong(index, 1)}
                            disabled={index === songs.length - 1}
                            aria-label={`Mover ${song.title} para baixo`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#b4d2f5]/18 bg-[#0b1b31]/70 text-[#b4d0f0] transition-colors hover:border-[#b4d2f5]/40 hover:text-white disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSong(song.id)}
                            aria-label={`Remover ${song.title}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#b4d2f5]/18 bg-[#0b1b31]/70 text-[#b4d0f0] transition-colors hover:border-rose-400/50 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Embedded Player */}
                  {parsed.embedUrl && parsed.platform === 'spotify' && (
                    <div className="mt-5 overflow-hidden rounded-xl border border-[#b4d2f5]/14 bg-[#081425]/60">
                      <iframe
                        title={`Player do Spotify para ${song.title}`}
                        src={parsed.embedUrl}
                        width="100%"
                        height="152"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="block w-full border-0"
                      />
                    </div>
                  )}

                  {parsed.embedUrl && parsed.platform === 'youtube' && (
                    <div className="mt-5 aspect-video w-full overflow-hidden rounded-xl border border-[#b4d2f5]/14 bg-[#081425]">
                      <iframe
                        title={`Player do YouTube para ${song.title}`}
                        src={parsed.embedUrl}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                        className="h-full w-full border-0"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
