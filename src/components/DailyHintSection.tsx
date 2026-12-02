import { FormEvent, useMemo, useState } from 'react';
import { Gift, Heart, Lock, Plus, Trash2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { DailyNote, DailyNoteKind } from '../types/gift';

interface DailyHintSectionProps {
  notes: DailyNote[];
  onChangeNotes: (next: DailyNote[]) => void;
  isEditorMode: boolean;
  targetYear: number;
}

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortBrDate(iso: string): string {
  const [, m, d] = iso.split('-');
  if (!m || !d) return iso;
  return `${d}/${m}`;
}

const MONTHS_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function formatLongBrDate(iso: string): string {
  const [, m, d] = iso.split('-');
  const monthIdx = Number(m) - 1;
  const dayNum = Number(d);
  if (Number.isNaN(monthIdx) || Number.isNaN(dayNum) || !MONTHS_PT[monthIdx]) return iso;
  return `${dayNum} de ${MONTHS_PT[monthIdx]}`;
}

function buildCountdownPresetDates(targetYear: number): string[] {
  const dates: string[] = [];
  const end = new Date(targetYear, 11, 9); // Dec 9 of targetYear
  for (let offset = 9; offset >= 0; offset -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - offset);
    dates.push(formatLocalIsoDate(d));
  }
  return dates;
}

export default function DailyHintSection({
  notes,
  onChangeNotes,
  isEditorMode,
  targetYear,
}: DailyHintSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const todayIso = formatLocalIsoDate(new Date());

  const sortedNotes = useMemo(
    () => [...notes].sort((a, b) => a.date.localeCompare(b.date)),
    [notes]
  );

  // Default selected day: today if present, otherwise most recent unlocked note, otherwise first note
  const defaultSelectedDate = useMemo(() => {
    const exactToday = sortedNotes.find((n) => n.date === todayIso);
    if (exactToday) return exactToday.date;
    const unlocked = sortedNotes.filter((n) => n.date <= todayIso);
    if (unlocked.length > 0) return unlocked[unlocked.length - 1].date;
    return sortedNotes[0]?.date ?? todayIso;
  }, [sortedNotes, todayIso]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultSelectedDate);

  // Editor form state
  const presetDates = useMemo(() => buildCountdownPresetDates(targetYear), [targetYear]);
  const [dateInput, setDateInput] = useState<string>(() => todayIso);
  const [kindInput, setKindInput] = useState<DailyNoteKind>('sobre-ela');
  const [textInput, setTextInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Ensure selectedDate stays valid when notes change
  const activeDate = useMemo(() => {
    if (sortedNotes.some((n) => n.date === selectedDate)) return selectedDate;
    return defaultSelectedDate;
  }, [sortedNotes, selectedDate, defaultSelectedDate]);

  const activeNote = sortedNotes.find((n) => n.date === activeDate) ?? null;
  const isActiveNoteUnlocked = activeNote ? activeNote.date <= todayIso || isEditorMode : false;

  // In visitor mode, hide the entire block cleanly if no daily notes were configured yet
  if (!isEditorMode && sortedNotes.length === 0) {
    return null;
  }

  function handleSelectPresetDate(iso: string) {
    setDateInput(iso);
    const existing = notes.find((n) => n.date === iso);
    if (existing) {
      setKindInput(existing.kind);
      setTextInput(existing.text);
    } else {
      setTextInput('');
    }
    setFormError(null);
  }

  function handleSaveDailyNote(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const cleanDate = dateInput.trim();
    const cleanText = textInput.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      setFormError('Escolha uma data válida.');
      return;
    }

    if (!cleanText) {
      setFormError('Escreva a frase ou dica para este dia.');
      return;
    }

    const existing = notes.find((n) => n.date === cleanDate);
    if (existing) {
      onChangeNotes(
        notes.map((n) =>
          n.date === cleanDate
            ? { ...n, kind: kindInput, text: cleanText.slice(0, 320) }
            : n
        )
      );
    } else {
      const created: DailyNote = {
        id: `note-${cleanDate}-${Date.now()}`,
        date: cleanDate,
        kind: kindInput,
        text: cleanText.slice(0, 320),
      };
      onChangeNotes([...notes, created]);
    }

    setSelectedDate(cleanDate);
    setTextInput('');
  }

  function handleRemoveNote(dateIso: string) {
    onChangeNotes(notes.filter((n) => n.date !== dateIso));
    if (dateInput === dateIso) {
      setTextInput('');
    }
  }

  const unlockedCount = sortedNotes.filter((n) => n.date <= todayIso).length;

  return (
    <div className="mx-auto mt-10 w-full max-w-3xl text-left">
      {/* Daily Phrase / Hint Card (Visible to her right beneath the countdown) */}
      {sortedNotes.length > 0 && (
        <div className="metallic-plate rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-medium text-[#f2f7ff] sm:text-2xl">
              Frase do dia
            </h2>
            <p className="text-xs text-[#8cabce] tabular-nums">
              {unlockedCount} de {sortedNotes.length}{' '}
              {sortedNotes.length === 1 ? 'dia liberado' : 'dias liberados'}
            </p>
          </div>

          {/* Interactive day selector strip */}
          <div
            role="tablist"
            aria-label="Dias com frases e dicas"
            className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {sortedNotes.map((note) => {
              const isUnlocked = note.date <= todayIso || isEditorMode;
              const isSelected = note.date === activeDate;
              const isToday = note.date === todayIso;

              return (
                <button
                  key={note.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDate(note.date)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs whitespace-nowrap shrink-0 tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb] ${
                    isSelected
                      ? 'border-[#b9d7fa]/55 bg-[#234c7d] text-white'
                      : isUnlocked
                        ? 'border-[#b4d2f5]/16 bg-[#0b1c33]/70 text-[#b7d2f0] hover:border-[#b4d2f5]/35 hover:text-white'
                        : 'border-[#b4d2f5]/10 bg-[#081425]/50 text-[#6e8eb5] hover:text-[#9ab8db]'
                  }`}
                >
                  <span>{formatShortBrDate(note.date)}</span>
                  {isToday && <span className="font-sans text-[11px] text-[#dcebff]">· hoje</span>}
                  {!isUnlocked && <Lock className="h-3 w-3 opacity-75" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {/* Selected Day Phrase Content */}
          <div className="mt-5 border-t border-[#b4d2f5]/12 pt-5">
            <AnimatePresence mode="wait" initial={false}>
              {activeNote && isActiveNoteUnlocked ? (
                <motion.div
                  key={activeNote.date}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex items-center gap-2 text-xs text-[#95b5da]">
                    {activeNote.kind === 'dica-presente' ? (
                      <Gift className="h-3.5 w-3.5 text-[#c8e0fb]" aria-hidden="true" />
                    ) : (
                      <Heart className="h-3.5 w-3.5 text-[#c8e0fb]" aria-hidden="true" />
                    )}
                    <span>{formatLongBrDate(activeNote.date)}</span>
                    <span aria-hidden="true" className="text-[#6488b3]">
                      ·
                    </span>
                    <span>
                      {activeNote.kind === 'dica-presente'
                        ? 'Dica de presente'
                        : 'Algo que você ama'}
                    </span>
                    {isEditorMode && activeNote.date > todayIso && (
                      <>
                        <span aria-hidden="true" className="text-[#6488b3]">
                          ·
                        </span>
                        <span className="text-[#cbdcf5]">bloqueada para ela até a data</span>
                      </>
                    )}
                  </div>

                  <p className="mt-3 font-serif italic text-2xl leading-relaxed text-[#f2f7ff] sm:text-[1.7rem]">
                    &ldquo;{activeNote.text}&rdquo;
                  </p>
                </motion.div>
              ) : activeNote ? (
                <motion.div
                  key={`locked-${activeNote.date}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center py-4 text-center"
                >
                  <Lock className="h-4 w-4 text-[#8aaad0]" aria-hidden="true" />
                  <p className="mt-2 font-serif text-xl text-[#dbeafe]">
                    Libera em {formatLongBrDate(activeNote.date)}
                  </p>
                  <p className="mt-1 text-xs text-[#8aaad0]">
                    Volte nesse dia para descobrir a nova frase ou dica surpresa.
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Creator Editor Panel for Daily Phrases & Gift Hints */}
      {isEditorMode && (
        <form
          onSubmit={handleSaveDailyNote}
          className="metallic-plate mt-6 rounded-2xl border border-[#b4d2f5]/18 p-5 backdrop-blur-md sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl font-medium text-[#f2f7ff] sm:text-2xl">
              Programar frases e dicas por dia
            </h3>
            <p className="text-xs text-[#8fadcf]">
              Cada frase só aparece para ela na data escolhida
            </p>
          </div>

          {/* Quick date selector for the countdown days up to Dec 9 */}
          <div className="mt-4">
            <p className="text-xs font-medium text-[#b5cde8]">
              Escolha o dia (clique em um dia da contagem ou selecione abaixo)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {presetDates.map((iso) => {
                const hasNote = notes.some((n) => n.date === iso);
                const isSelected = dateInput === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleSelectPresetDate(iso)}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? 'border-[#dcebff] bg-[#2a5487] text-white'
                        : hasNote
                          ? 'border-[#7eb0e8]/45 bg-[#132e52] text-[#dcebff] hover:bg-[#1b3f6e]'
                          : 'border-[#b4d2f5]/16 bg-[#081425]/65 text-[#8eaed2] hover:border-[#b4d2f5]/35 hover:text-white'
                    }`}
                  >
                    {formatShortBrDate(iso)}
                    {hasNote ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="daily-note-date" className="block text-xs font-medium text-[#b5cde8]">
                Data de liberação
              </label>
              <input
                id="daily-note-date"
                type="date"
                value={dateInput}
                onChange={(e) => handleSelectPresetDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-2.5 font-mono text-sm text-[#f2f7ff] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#b5cde8]">Tipo da frase</span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 p-1">
                <button
                  type="button"
                  onClick={() => setKindInput('sobre-ela')}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    kindInput === 'sobre-ela'
                      ? 'bg-[#2a5487] text-white'
                      : 'text-[#9bb8db] hover:text-white'
                  }`}
                >
                  Algo sobre ela
                </button>
                <button
                  type="button"
                  onClick={() => setKindInput('dica-presente')}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    kindInput === 'dica-presente'
                      ? 'bg-[#2a5487] text-white'
                      : 'text-[#9bb8db] hover:text-white'
                  }`}
                >
                  Dica de presente
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="daily-note-text" className="block text-xs font-medium text-[#b5cde8]">
                Frase ou dica para {formatLongBrDate(dateInput)}
              </label>
              <textarea
                id="daily-note-text"
                rows={3}
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Ex: Sei que você ama café gelado de manhã… e a pista de hoje tem a ver com algo que você queria muito usar nas férias."
                maxLength={320}
                className="mt-1.5 w-full rounded-xl border border-[#9ec2eb]/22 bg-[#081425]/75 px-4 py-3 text-sm leading-relaxed text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#fca5a5]">
              {formError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
            {notes.some((n) => n.date === dateInput) && (
              <button
                type="button"
                onClick={() => handleRemoveNote(dateInput)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-400/35 px-4 py-2 text-xs font-medium text-rose-200 whitespace-nowrap shrink-0 transition-colors hover:bg-rose-950/60"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remover dia</span>
              </button>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#dcebff] px-5 py-2.5 text-sm font-semibold text-[#0a192e] whitespace-nowrap shrink-0 transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>
                {notes.some((n) => n.date === dateInput) ? 'Atualizar frase' : 'Salvar frase do dia'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
