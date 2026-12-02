import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftSpeed: number;
  phase: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
}

const PARTICLE_COLORS = [
  '220, 235, 255', // soft silver ice
  '174, 210, 248', // metallic sky blue
  '242, 229, 198', // warm champagne starlight
];

function createParticle(width: number, height: number, scatterY: boolean): Particle {
  const colorPick = Math.random();
  const color =
    colorPick < 0.58
      ? PARTICLE_COLORS[0]
      : colorPick < 0.86
        ? PARTICLE_COLORS[1]
        : PARTICLE_COLORS[2];

  return {
    x: Math.random() * width,
    y: scatterY ? Math.random() * height : height + 10 + Math.random() * 30,
    radius: 1 + Math.random() * 1.9,
    speedY: 0.08 + Math.random() * 0.17,
    driftAmplitude: 0.12 + Math.random() * 0.25,
    driftSpeed: 0.0003 + Math.random() * 0.00045,
    phase: Math.random() * Math.PI * 2,
    baseAlpha: 0.14 + Math.random() * 0.24,
    twinkleSpeed: 0.0006 + Math.random() * 0.0011,
    twinklePhase: Math.random() * Math.PI * 2,
    color,
  };
}

export default function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const canvasEl: HTMLCanvasElement = canvas;
    const context: CanvasRenderingContext2D = ctx;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = reducedMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let rafId = 0;

    function computeCount(w: number): number {
      if (w < 640) return 22;
      if (w < 1024) return 30;
      return 38;
    }

    function setupCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvasEl.width = Math.floor(width * dpr);
      canvasEl.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = computeCount(width);
      particles = Array.from({ length: targetCount }, () =>
        createParticle(width, height, true)
      );
    }

    function drawFrame(now: number, animate: boolean) {
      context.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (animate) {
          p.y -= p.speedY;
          p.x += Math.sin(now * p.driftSpeed + p.phase) * p.driftAmplitude;

          if (p.y < -16) {
            particles[i] = createParticle(width, height, false);
            continue;
          }
          if (p.x < -16) p.x = width + 12;
          if (p.x > width + 16) p.x = -12;
        }

        const twinkle = animate
          ? 0.65 + 0.35 * Math.sin(now * p.twinkleSpeed + p.twinklePhase)
          : 0.85;
        const alpha = p.baseAlpha * twinkle;

        // Soft ambient halo
        const haloRadius = p.radius * 3.4;
        const gradient = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);
        gradient.addColorStop(0, `rgba(${p.color}, ${alpha})`);
        gradient.addColorStop(0.45, `rgba(${p.color}, ${alpha * 0.35})`);
        gradient.addColorStop(1, `rgba(${p.color}, 0)`);

        context.fillStyle = gradient;
        context.beginPath();
        context.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
        context.fill();

        // Crisp delicate core
        context.fillStyle = `rgba(${p.color}, ${Math.min(0.65, alpha * 1.45)})`;
        context.beginPath();
        context.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
        context.fill();
      }
    }

    function loop(now: number) {
      if (!document.hidden && !prefersReduced) {
        drawFrame(now, true);
      }
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(loop);
      }
    }

    setupCanvas();

    if (prefersReduced) {
      drawFrame(performance.now(), false);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    function handleResize() {
      setupCanvas();
      if (prefersReduced) {
        drawFrame(performance.now(), false);
      }
    }

    function handleReducedMotionChange(event: MediaQueryListEvent) {
      prefersReduced = event.matches;
      window.cancelAnimationFrame(rafId);
      if (prefersReduced) {
        drawFrame(performance.now(), false);
      } else {
        rafId = window.requestAnimationFrame(loop);
      }
    }

    window.addEventListener('resize', handleResize);
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
