import confetti from 'canvas-confetti';

const CELEBRATION_COLORS = ['#f8fafc', '#dbeafe', '#93c5fd', '#60a5fa', '#e2cfa3'];

/**
 * Triggers a refined celebratory confetti sequence matching the metallic-blue palette.
 * Returns a cleanup function that cancels any pending bursts.
 */
export function launchBirthdayConfetti(): () => void {
  if (typeof window === 'undefined') return () => {};

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return () => {};

  const timeouts: number[] = [];

  // Opening center burst
  confetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 42,
    origin: { x: 0.5, y: 0.58 },
    colors: CELEBRATION_COLORS,
    disableForReducedMotion: true,
    zIndex: 60,
  });

  // Twin side cannons staggered for a graceful arc
  const cannonSchedule = [260, 680, 1250];
  cannonSchedule.forEach((delay, step) => {
    const id = window.setTimeout(() => {
      const count = step === 2 ? 32 : 42;
      confetti({
        particleCount: count,
        angle: 60,
        spread: 58,
        origin: { x: 0, y: 0.72 },
        colors: CELEBRATION_COLORS,
        disableForReducedMotion: true,
        zIndex: 60,
      });
      confetti({
        particleCount: count,
        angle: 120,
        spread: 58,
        origin: { x: 1, y: 0.72 },
        colors: CELEBRATION_COLORS,
        disableForReducedMotion: true,
        zIndex: 60,
      });
    }, delay);
    timeouts.push(id);
  });

  return () => {
    timeouts.forEach((id) => window.clearTimeout(id));
  };
}
