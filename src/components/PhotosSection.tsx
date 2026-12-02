import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Check, Image as ImageIcon, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { compressImageFile, type PhotoItem } from '../types/gift';
import { isValidHttpUrl, normalizeUrl } from '../types/music';
import LockedTabView from './LockedTabView';

interface PhotosSectionProps {
  photos: PhotoItem[];
  onChangePhotos: (next: PhotoItem[]) => void;
  isUnlocked: boolean;
  isEditorMode: boolean;
  countdownSummary: string;
  targetYear: number;
  onGoToTimer: () => void;
}

const POLAROID_TILTS = [
  'sm:-rotate-[1.4deg]',
  'sm:rotate-[1.1deg]',
  'sm:-rotate-[0.8deg]',
  'sm:rotate-[1.5deg]',
  'sm:-rotate-[1.1deg]',
  'sm:rotate-[0.7deg]',
];

export default function PhotosSection({
  photos,
  onChangePhotos,
  isUnlocked,
  isEditorMode,
  countdownSummary,
  targetYear,
  onGoToTimer,
}: PhotosSectionProps) {
  const [photoUrl, setPhotoUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  // Inline caption editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState('');
  const [editingDate, setEditingDate] = useState('');

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto]);

  if (!isUnlocked) {
    const summary =
      photos.length === 0
        ? undefined
        : photos.length === 1
          ? '1 foto guardada'
          : `${photos.length} fotos guardadas`;

    return (
      <LockedTabView
        sectionTitle="Nossas fotos"
        itemSummary={summary}
        description="As memórias em formato Polaroid escolhidas para esse dia ficam guardadas aqui e abrem automaticamente quando o cronômetro zerar."
        countdownSummary={countdownSummary}
        targetYear={targetYear}
        onGoToTimer={onGoToTimer}
      />
    );
  }

  function handleAddByUrl(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!isValidHttpUrl(photoUrl)) {
      setError('Cole um link válido de imagem ou envie uma foto do seu aparelho.');
      return;
    }

    const item: PhotoItem = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: normalizeUrl(photoUrl),
      caption: caption.trim().slice(0, 90) || 'Nosso momento',
      date: dateLabel.trim().slice(0, 40) || undefined,
    };

    onChangePhotos([...photos, item]);
    setPhotoUrl('');
    setCaption('');
    setDateLabel('');
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file);
      const item: PhotoItem = {
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: dataUrl,
        caption: caption.trim().slice(0, 90) || 'Nosso momento',
        date: dateLabel.trim().slice(0, 40) || undefined,
      };
      onChangePhotos([...photos, item]);
      setCaption('');
      setDateLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar a foto.');
    } finally {
      setUploading(false);
    }
  }

  function handleRemovePhoto(id: string) {
    onChangePhotos(photos.filter((p) => p.id !== id));
    if (lightboxPhoto?.id === id) setLightboxPhoto(null);
    if (editingId === id) setEditingId(null);
  }

  function startEditingCaption(photo: PhotoItem) {
    setEditingId(photo.id);
    setEditingCaption(photo.caption);
    setEditingDate(photo.date ?? '');
  }

  function saveEditingCaption(id: string) {
    const cleanCaption = editingCaption.trim().slice(0, 90);
    const cleanDate = editingDate.trim().slice(0, 40);
    onChangePhotos(
      photos.map((photo) =>
        photo.id === id
          ? {
              ...photo,
              caption: cleanCaption || 'Nosso momento',
              date: cleanDate || undefined,
            }
          : photo
      )
    );
    setEditingId(null);
  }

  const countText =
    photos.length === 0
      ? 'Nenhuma foto adicionada ainda'
      : photos.length === 1
        ? '1 Polaroid'
        : `${photos.length} Polaroids`;

  return (
    <section
      aria-label="Nossas fotos"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-24 pt-10 sm:px-8 sm:pb-32 sm:pt-14"
    >
      <div>
        <h2 className="font-serif text-3xl font-medium tracking-[-0.01em] text-[#f2f7ff] sm:text-4xl text-balance">
          Nossas fotos
        </h2>
        <p className="mt-2 text-sm text-[#98b6d9] sm:text-base">
          <span>Mural Polaroid reservado para 9 de dezembro</span>
          <span aria-hidden="true" className="mx-2 text-[#6e91ba]">
            ·
          </span>
          <span className="tabular-nums">{countText}</span>
        </p>
      </div>

      {isEditorMode && (
        <form
          onSubmit={handleAddByUrl}
          className="metallic-plate mt-8 rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl font-medium text-[#f2f7ff] sm:text-2xl">
              Adicionar Polaroid
            </h3>
            <p className="text-xs text-[#8fadcf]">
              Você também pode editar a legenda diretamente em cada foto abaixo
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="photo-caption" className="block text-xs font-medium text-[#b5cde8]">
                Legenda curta (até 90 caracteres)
              </label>
              <input
                id="photo-caption"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Ex: Nosso pôr do sol favorito"
                maxLength={90}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="photo-date" className="block text-xs font-medium text-[#b5cde8]">
                Data ou lugar (opcional)
              </label>
              <input
                id="photo-date"
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="Ex: Outubro de 2026"
                maxLength={40}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="photo-url" className="block text-xs font-medium text-[#b5cde8]">
                Link da imagem (recomendado para enviar pelo link compartilhado)
              </label>
              <input
                id="photo-url"
                type="text"
                value={photoUrl}
                onChange={(e) => {
                  setPhotoUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#fca5a5]">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#b4d2f5]/25 bg-[#15345c] px-4 py-2 text-sm font-medium text-[#f2f7ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1e467a]">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? 'Enviando...' : 'Escolher do celular/PC'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                disabled={uploading}
                className="sr-only"
              />
            </label>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#dcebff] px-5 py-2.5 text-sm font-semibold text-[#0a192e] whitespace-nowrap shrink-0 transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Adicionar por link</span>
            </button>
          </div>
        </form>
      )}

      {photos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#b4d2f5]/14 bg-[#0b1b30]/45 px-6 py-14 text-center">
          <ImageIcon
            className="mx-auto h-7 w-7 text-[#7da3cf]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-3 font-serif text-xl text-[#dbeafe]">Nenhuma Polaroid ainda</p>
          <p className="mt-1.5 text-sm text-[#8cabce]">
            {isEditorMode
              ? 'Envie fotos do seu aparelho ou cole links acima para montar o mural Polaroid.'
              : 'As fotos desta galeria aparecerão aqui.'}
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-9">
          {photos.map((photo, index) => {
            const isBroken = Boolean(brokenIds[photo.id]);
            const isEditing = editingId === photo.id;
            const tiltClass = POLAROID_TILTS[index % POLAROID_TILTS.length];

            return (
              <figure
                key={photo.id}
                className={`group relative rounded-[4px] bg-[#f4f6fa] p-3 pb-5 shadow-[0_22px_45px_-18px_rgba(3,9,20,0.78)] transition-transform duration-200 motion-reduce:transform-none ${
                  isEditing ? 'rotate-0' : `${tiltClass} hover:rotate-0 hover:-translate-y-1`
                }`}
              >
                {/* Photo frame (classic 1:1 / slightly portrait Polaroid window) */}
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="block w-full overflow-hidden bg-[#10223b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f497d]"
                >
                  <div className="aspect-square w-full overflow-hidden">
                    {isBroken ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#16345c] to-[#0b1a30] px-4 text-center text-[#b7d1ee]">
                        <ImageIcon className="h-7 w-7 opacity-65" aria-hidden="true" />
                        <span className="mt-2 text-xs">{photo.caption}</span>
                      </div>
                    ) : (
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setBrokenIds((prev) => ({
                            ...prev,
                            [photo.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                </button>

                {/* Polaroid bottom chin: handwritten-style serif caption + inline editing */}
                <figcaption className="mt-4 min-h-[3.75rem] px-1">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingCaption}
                        onChange={(e) => setEditingCaption(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEditingCaption(photo.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        maxLength={90}
                        placeholder="Escreva uma legenda curta..."
                        aria-label="Editar legenda da foto"
                        autoFocus
                        className="w-full rounded-md border border-[#b6c7de] bg-white px-2.5 py-1.5 text-sm text-[#132238] placeholder:text-[#7c8fa8] focus:border-[#29558c] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editingDate}
                        onChange={(e) => setEditingDate(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEditingCaption(photo.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        maxLength={40}
                        placeholder="Data ou lugar (opcional)"
                        aria-label="Editar data da foto"
                        className="w-full rounded-md border border-[#d2ddec] bg-white px-2.5 py-1 text-xs text-[#3b4e68] placeholder:text-[#8a9cb3] focus:border-[#29558c] focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex min-h-[34px] items-center rounded-md px-2.5 text-xs font-medium text-[#4a5d78] transition-colors hover:bg-[#e4ebf5]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditingCaption(photo.id)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#16365e] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1f497d]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salvar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 text-center">
                        <p className="font-serif italic text-[1.2rem] leading-snug text-[#132238] break-words">
                          {photo.caption}
                        </p>
                        {photo.date && (
                          <p className="mt-1 font-mono text-[11px] tracking-[0.04em] text-[#5c708a]">
                            {photo.date}
                          </p>
                        )}
                      </div>

                      {isEditorMode && (
                        <button
                          type="button"
                          onClick={() => startEditingCaption(photo)}
                          aria-label={`Editar legenda de ${photo.caption}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#526782] transition-colors hover:bg-[#e3eaf4] hover:text-[#132238]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </figcaption>

                {isEditorMode && (
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photo.id)}
                    aria-label={`Remover foto ${photo.caption}`}
                    className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#071324]/75 text-white backdrop-blur-sm transition-colors hover:bg-rose-900/90"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </figure>
            );
          })}
        </div>
      )}

      {/* Fullscreen Polaroid Lightbox */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.caption}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040b16]/90 p-4 backdrop-blur-md sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            aria-label="Fechar foto"
            className="fixed right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#b4d2f5]/25 bg-[#0b1c33]/90 text-white transition-colors hover:bg-[#193b69]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-[6px] bg-[#f4f6fa] p-4 pb-6 shadow-2xl sm:p-5 sm:pb-7"
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption}
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-full bg-[#0a182b] object-contain"
            />
            <div className="mt-5 text-center">
              <p className="font-serif italic text-2xl text-[#132238]">{lightboxPhoto.caption}</p>
              {lightboxPhoto.date && (
                <p className="mt-1 font-mono text-xs tracking-[0.04em] text-[#5c708a]">
                  {lightboxPhoto.date}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
