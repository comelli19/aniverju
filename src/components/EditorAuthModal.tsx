import { FormEvent, useEffect, useRef, useState } from 'react';
import { KeyRound, X } from 'lucide-react';

interface EditorAuthModalProps {
  isOpen: boolean;
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export default function EditorAuthModal({
  isOpen,
  expectedPin,
  onSuccess,
  onClose,
}: EditorAuthModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pin.trim() === expectedPin.trim()) {
      setError(null);
      setPin('');
      onSuccess();
    } else {
      setError('Código incorreto. Apenas o criador pode editar esta página.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040c18]/80 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="metallic-plate relative w-full max-w-sm rounded-2xl border border-[#b4d2f5]/24 p-6 text-left backdrop-blur-md sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#9ebce0] transition-colors hover:bg-[#193a66]/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec2eb]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#b4d2f5]/25 bg-[#122b4d] text-[#d1e5fc]">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2
          id="editor-auth-title"
          className="mt-4 font-serif text-2xl font-medium text-[#f2f7ff]"
        >
          Modo edição
        </h2>
        <p className="mt-1.5 text-sm text-[#9bb8db]">
          Digite o código do criador para liberar e editar músicas, fotos e carta antes do dia 9.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="editor-pin-input" className="block text-xs font-medium text-[#b5cde8]">
              Código de acesso
            </label>
            <input
              ref={inputRef}
              id="editor-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError(null);
              }}
              placeholder="••••"
              maxLength={20}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#9ec2eb]/25 bg-[#081425]/80 px-4 py-2.5 font-mono text-base tracking-[0.25em] text-[#f2f7ff] placeholder:text-[#6684a8] focus:border-[#7eb0e8] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#fca5a5]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#b4d2f5]/20 px-4 py-2 text-sm font-medium text-[#b8d2f0] whitespace-nowrap shrink-0 transition-colors hover:bg-[#132c4d] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#dcebff] px-5 py-2 text-sm font-semibold text-[#0a192e] whitespace-nowrap shrink-0 transition-colors hover:bg-white"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
