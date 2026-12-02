import { ArrowLeft, Lock } from 'lucide-react';

interface LockedTabViewProps {
  sectionTitle: string;
  description: string;
  itemSummary?: string;
  countdownSummary: string;
  targetYear: number;
  onGoToTimer: () => void;
}

export default function LockedTabView({
  sectionTitle,
  description,
  itemSummary,
  countdownSummary,
  targetYear,
  onGoToTimer,
}: LockedTabViewProps) {
  return (
    <section
      aria-label={`${sectionTitle} — bloqueado até 9 de dezembro`}
      className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-4xl flex-col items-center justify-center px-4 py-14 sm:px-8"
    >
      <div className="metallic-plate relative w-full overflow-hidden rounded-2xl border border-[#b4d2f5]/18 px-6 py-14 text-center backdrop-blur-md sm:px-12 sm:py-20">
        {/* Soft abstract blurred silhouette behind frosted glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-10 flex max-w-md flex-col gap-3 opacity-18 blur-[6px]"
        >
          <div className="h-11 w-full rounded-xl border border-[#b4d2f5]/20 bg-[#153156]/70" />
          <div className="h-11 w-5/6 mx-auto rounded-xl border border-[#b4d2f5]/20 bg-[#153156]/60" />
          <div className="h-11 w-4/6 mx-auto rounded-xl border border-[#b4d2f5]/20 bg-[#153156]/50" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#b4d2f5]/28 bg-[#12294a]/85 text-[#d1e5fc]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="mt-5 text-sm text-[#93b4db]">
            <span>{sectionTitle}</span>
            {itemSummary && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#6488b3]">
                  ·
                </span>
                <span className="tabular-nums">{itemSummary}</span>
              </>
            )}
          </p>

          <h2 className="mt-2 font-serif text-3xl font-medium text-[#f2f7ff] sm:text-4xl text-balance">
            Bloqueado até 9 de dezembro
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-[#a8c3e3] sm:text-base">
            {description}
          </p>

          <div className="mt-7 h-px w-20 bg-gradient-to-r from-transparent via-[#9ec2eb]/45 to-transparent" />

          <p className="mt-6 font-mono text-sm tracking-[0.04em] text-[#cde1f8] tabular-nums">
            Faltam {countdownSummary} · 09/12/{targetYear}
          </p>

          <button
            type="button"
            onClick={onGoToTimer}
            className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#b4d2f5]/25 bg-[#16365e] px-5 py-2.5 text-sm font-medium text-[#f2f7ff] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1f497d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar para o cronômetro</span>
          </button>
        </div>
      </div>
    </section>
  );
}
