import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { LetterItem } from '../types/gift';
import LockedTabView from './LockedTabView';

interface LetterSectionProps {
  letters: LetterItem[];
  onChangeLetters: (next: LetterItem[]) => void;
  isUnlocked: boolean;
  isEditorMode: boolean;
  countdownSummary: string;
  targetYear: number;
  onGoToTimer: () => void;
}

export default function LetterSection({
  letters,
  onChangeLetters,
  isUnlocked,
  isEditorMode,
  countdownSummary,
  targetYear,
  onGoToTimer,
}: LetterSectionProps) {
  const [authorInput, setAuthorInput] = useState('');
  const [relationInput, setRelationInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [signatureInput, setSignatureInput] = useState('');
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [readingIndex, setReadingIndex] = useState<number | null>(null);

  useEffect(() => {
    if (readingIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReadingIndex(null);
      if (e.key === 'ArrowRight') {
        setReadingIndex((prev) =>
          prev !== null && prev < letters.length - 1 ? prev + 1 : prev
        );
      }
      if (e.key === 'ArrowLeft') {
        setReadingIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readingIndex, letters.length]);

  if (!isUnlocked) {
    const summary =
      letters.length === 0
        ? undefined
        : letters.length === 1
          ? '1 carta guardada'
          : `${letters.length} cartas guardadas`;

    return (
      <LockedTabView
        sectionTitle="Cartas para você"
        itemSummary={summary}
        description="As cartas escritas pelas pessoas que te amam permanecem seladas aqui até a meia-noite de 9 de dezembro."
        countdownSummary={countdownSummary}
        targetYear={targetYear}
        onGoToTimer={onGoToTimer}
      />
    );
  }

  function resetForm() {
    setAuthorInput('');
    setRelationInput('');
    setTitleInput('');
    setBodyInput('');
    setSignatureInput('');
    setEditingLetterId(null);
    setFormError(null);
  }

  function handleSubmitLetter(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const cleanAuthor = authorInput.trim();
    const cleanBody = bodyInput.trim();

    if (!cleanAuthor) {
      setFormError('Informe o nome de quem escreveu a carta.');
      return;
    }

    if (!cleanBody) {
      setFormError('Escreva a mensagem da carta.');
      return;
    }

    const cleanRelation = relationInput.trim() || undefined;
    const cleanTitle = titleInput.trim() || `De ${cleanAuthor}`;
    const cleanSignature = signatureInput.trim() || undefined;

    if (editingLetterId) {
      onChangeLetters(
        letters.map((item) =>
          item.id === editingLetterId
            ? {
                ...item,
                author: cleanAuthor,
                relation: cleanRelation,
                title: cleanTitle,
                body: cleanBody,
                signature: cleanSignature,
              }
            : item
        )
      );
    } else {
      const nextLetter: LetterItem = {
        id: `letter-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: cleanAuthor,
        relation: cleanRelation,
        title: cleanTitle,
        body: cleanBody,
        signature: cleanSignature,
      };
      onChangeLetters([...letters, nextLetter]);
    }

    resetForm();
  }

  function handleStartEdit(letter: LetterItem) {
    setEditingLetterId(letter.id);
    setAuthorInput(letter.author);
    setRelationInput(letter.relation ?? '');
    setTitleInput(letter.title);
    setBodyInput(letter.body);
    setSignatureInput(letter.signature ?? '');
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRemoveLetter(id: string) {
    onChangeLetters(letters.filter((item) => item.id !== id));
    if (editingLetterId === id) resetForm();
    setReadingIndex(null);
  }

  function handleMoveLetter(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= letters.length) return;
    const copy = [...letters];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    onChangeLetters(copy);
  }

  const countText =
    letters.length === 0
      ? 'Nenhuma carta adicionada ainda'
      : letters.length === 1
        ? '1 carta'
        : `${letters.length} cartas`;

  const activeReadingLetter =
    readingIndex !== null && letters[readingIndex] ? letters[readingIndex] : null;

  return (
    <section
      aria-label="Cartas para você"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-24 pt-10 sm:px-8 sm:pb-32 sm:pt-14"
    >
      <div>
        <h2 className="font-serif text-3xl font-medium tracking-[-0.01em] text-[#f2f7ff] sm:text-4xl text-balance">
          Cartas para você
        </h2>
        <p className="mt-2 text-sm text-[#98b6d9] sm:text-base">
          <span>Mensagens de pessoas especiais para 9 de dezembro de {targetYear}</span>
          <span aria-hidden="true" className="mx-2 text-[#6e91ba]">
            ·
          </span>
          <span className="tabular-nums">{countText}</span>
        </p>
      </div>

      {/* Add / Edit Letter Form (Creator Mode Only) */}
      {isEditorMode && (
        <form
          onSubmit={handleSubmitLetter}
          className="metallic-plate mt-8 rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl font-medium text-[#f2f7ff] sm:text-2xl">
              {editingLetterId ? 'Editar carta' : 'Adicionar carta de alguém'}
            </h3>
            <p className="text-xs text-[#8fadcf]">
              Reúna cartas suas, de amigos e da família em um só lugar
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="letter-author" className="block text-xs font-medium text-[#b5cde8]">
                Quem escreveu
              </label>
              <input
                id="letter-author"
                type="text"
                value={authorInput}
                onChange={(e) => {
                  setAuthorInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Ex: Léo, Mãe, Ana..."
                maxLength={80}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="letter-relation" className="block text-xs font-medium text-[#b5cde8]">
                Relação (opcional)
              </label>
              <input
                id="letter-relation"
                type="text"
                value={relationInput}
                onChange={(e) => setRelationInput(e.target.value)}
                placeholder="Ex: Namorado, Irmã, Melhor amiga..."
                maxLength={60}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="letter-title" className="block text-xs font-medium text-[#b5cde8]">
                Título da carta (opcional)
              </label>
              <input
                id="letter-title"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Ex: Feliz aniversário, meu amor"
                maxLength={120}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="letter-body" className="block text-xs font-medium text-[#b5cde8]">
                Mensagem
              </label>
              <textarea
                id="letter-body"
                rows={6}
                value={bodyInput}
                onChange={(e) => {
                  setBodyInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Escreva ou cole aqui a carta dessa pessoa..."
                maxLength={6000}
                className="mt-1.5 w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-3 text-sm leading-relaxed text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="letter-signature"
                className="block text-xs font-medium text-[#b5cde8]"
              >
                Assinatura final (opcional)
              </label>
              <input
                id="letter-signature"
                type="text"
                value={signatureInput}
                onChange={(e) => setSignatureInput(e.target.value)}
                placeholder="Ex: Com todo o meu amor, Léo"
                maxLength={100}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 text-sm text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#fca5a5]">
              {formError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {editingLetterId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] rounded-xl border border-[#b4d2f5]/20 px-4 py-2 text-sm font-medium text-[#b8d2f0] whitespace-nowrap shrink-0 transition-colors hover:bg-[#132c4d] hover:text-white"
              >
                Cancelar edição
              </button>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#dcebff] px-5 py-2.5 text-sm font-semibold text-[#0a192e] whitespace-nowrap shrink-0 transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{editingLetterId ? 'Salvar alterações' : 'Adicionar carta'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Letters Collection Grid */}
      {letters.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#b4d2f5]/14 bg-[#0b1b30]/45 px-6 py-14 text-center">
          <Mail
            className="mx-auto h-7 w-7 text-[#7da3cf]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-3 font-serif text-xl text-[#dbeafe]">Nenhuma carta adicionada ainda</p>
          <p className="mt-1.5 text-sm text-[#8cabce]">
            {isEditorMode
              ? 'Adicione acima as cartas suas, dos amigos e da família para ela abrir no dia 9.'
              : 'As cartas aparecerão aqui no dia 9 de dezembro.'}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {letters.map((letter, index) => {
            const numberLabel = String(index + 1).padStart(2, '0');
            return (
              <article
                key={letter.id}
                className="metallic-plate group flex flex-col justify-between rounded-2xl border border-[#b4d2f5]/18 p-6 backdrop-blur-md transition-colors hover:border-[#b4d2f5]/35"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8cabce]">
                    <span className="font-mono tabular-nums">{numberLabel}</span>
                    {letter.relation && <span className="truncate">{letter.relation}</span>}
                  </div>

                  <p className="mt-3 text-sm text-[#a6c2e2]">De {letter.author}</p>

                  <h3 className="mt-1 font-serif text-2xl font-medium leading-snug text-[#f2f7ff]">
                    {letter.title}
                  </h3>

                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#c6daf2]">
                    {letter.body}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 border-t border-[#b4d2f5]/12 pt-4">
                  <button
                    type="button"
                    onClick={() => setReadingIndex(index)}
                    className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#dcebff] whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
                  >
                    <MailOpen className="h-4 w-4 text-[#9bc1eb]" aria-hidden="true" />
                    <span>Ler carta</span>
                  </button>

                  {isEditorMode && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveLetter(index, -1)}
                        disabled={index === 0}
                        aria-label={`Mover carta de ${letter.author} para cima`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-[#17365e] hover:text-white disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLetter(index, 1)}
                        disabled={index === letters.length - 1}
                        aria-label={`Mover carta de ${letter.author} para baixo`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-[#17365e] hover:text-white disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(letter)}
                        aria-label={`Editar carta de ${letter.author}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-[#17365e] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLetter(letter.id)}
                        aria-label={`Remover carta de ${letter.author}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-rose-950/70 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Letter Reading Modal */}
      {activeReadingLetter && readingIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reading-letter-title"
          onClick={() => setReadingIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040b16]/88 p-4 backdrop-blur-md sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="metallic-plate relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#b4d2f5]/24 backdrop-blur-md"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#b4d2f5]/14 px-6 py-5 sm:px-8">
              <div>
                <p className="text-xs text-[#95b5da]">
                  <span>De {activeReadingLetter.author}</span>
                  {activeReadingLetter.relation && (
                    <>
                      <span aria-hidden="true" className="mx-2 text-[#6488b3]">
                        ·
                      </span>
                      <span>{activeReadingLetter.relation}</span>
                    </>
                  )}
                  <span aria-hidden="true" className="mx-2 text-[#6488b3]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    {readingIndex + 1} / {letters.length}
                  </span>
                </p>
                <h3
                  id="reading-letter-title"
                  className="mt-1.5 font-serif text-2xl font-medium text-[#f2f7ff] sm:text-3xl text-balance"
                >
                  {activeReadingLetter.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setReadingIndex(null)}
                aria-label="Fechar carta"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-[#193a66]/70 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Letter Body */}
            <div className="overflow-y-auto px-6 py-7 sm:px-8 sm:py-9">
              <div className="mx-auto max-w-[65ch] space-y-5 text-base leading-[1.8] text-[#dceafa]">
                {activeReadingLetter.body
                  .split(/\n+/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>

              {(activeReadingLetter.signature || activeReadingLetter.author) && (
                <p className="mt-9 font-serif italic text-xl text-[#c7ddf6]">
                  {activeReadingLetter.signature || `— ${activeReadingLetter.author}`}
                </p>
              )}
            </div>

            {/* Modal Footer: Previous / Next Letter Navigation */}
            {letters.length > 1 && (
              <div className="flex items-center justify-between gap-3 border-t border-[#b4d2f5]/14 px-6 py-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => setReadingIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev))}
                  disabled={readingIndex === 0}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#b4d2f5]/20 px-3.5 py-2 text-xs font-medium text-[#d5e7fc] whitespace-nowrap shrink-0 transition-colors hover:bg-[#17365e] disabled:pointer-events-none disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Anterior</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReadingIndex((prev) =>
                      prev !== null && prev < letters.length - 1 ? prev + 1 : prev
                    )
                  }
                  disabled={readingIndex === letters.length - 1}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#b4d2f5]/20 px-3.5 py-2 text-xs font-medium text-[#d5e7fc] whitespace-nowrap shrink-0 transition-colors hover:bg-[#17365e] disabled:pointer-events-none disabled:opacity-35"
                >
                  <span>Próxima</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
