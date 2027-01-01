import React, { useEffect, useRef } from 'react';
import { AudioReactiveMetrics, StageMode } from '../types/nexus';

interface StageCanvasBackdropProps {
  mode: StageMode;
  intensity: number;
  isPlaying: boolean;
  getMetrics: () => AudioReactiveMetrics;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
}

const MODE_PALETTES: Record<StageMode, [string, string, string]> = {
  neon: ['#A855F7', '#00F5FF', '#FF2DAA'],
  concert: ['#2563EB', '#00F5FF', '#FF2DAA'],
  hologram: ['#00F5FF', '#38BDF8', '#A855F7'],
  galaxy: ['#A855F7', '#2563EB', '#EAF6FF'],
  dark: ['#2563EB', '#A855F7', '#1E293B'],
  music_only: ['#FF2DAA', '#A855F7', '#00F5FF'],
};

export const StageCanvasBackdrop: React.FC<StageCanvasBackdropProps> = ({
  mode,
  intensity,
  isPlaying,
  getMetrics,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowSpec = (navigator.hardwareConcurrency || 4) <= 2;
    const particleCount = reducedMotion ? 16 : isLowSpec ? 28 : 48;
    const palette = MODE_PALETTES[mode];

    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0008,
      vy: -0.0004 - Math.random() * 0.001,
      r: 1.2 + Math.random() * 2.4,
      color: palette[i % palette.length],
      alpha: 0.25 + Math.random() * 0.55,
    }));

    let frameId = 0;
    let time = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      const strength = Math.max(0, Math.min(1, intensity / 100));
      const metrics = getMetrics();
      const speedMul = isPlaying ? 1 + metrics.energy * 1.4 : 0.35;
      time += reducedMotion ? 0 : 0.016 * speedMul;

      ctx.clearRect(0, 0, w, h);

      if (strength > 0.02 && mode !== 'dark') {
        // Bass pulse floor glow
        const bassRadius = Math.max(w, h) * (0.4 + metrics.bass * 0.22 * strength);
        const radial = ctx.createRadialGradient(w * 0.5, h * 0.85, 10, w * 0.5, h * 0.85, bassRadius);
        radial.addColorStop(0, `${palette[0]}${Math.round(52 * strength).toString(16).padStart(2, '0')}`);
        radial.addColorStop(0.5, `${palette[1]}${Math.round(28 * strength).toString(16).padStart(2, '0')}`);
        radial.addColorStop(1, 'rgba(5, 5, 16, 0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, w, h);

        // Sweeping stage spotlights (soft, non-strobing)
        if (mode === 'concert' || mode === 'neon' || mode === 'music_only') {
          const beamCount = mode === 'concert' ? 4 : 2;
          for (let b = 0; b < beamCount; b++) {
            const originX = (w / (beamCount + 1)) * (b + 1);
            const sway = Math.sin(time * 0.9 + b * 1.7) * (w * 0.18);
            const beamGrad = ctx.createLinearGradient(originX, 0, originX + sway, h);
            const alpha = Math.min(0.24, (0.08 + metrics.mid * 0.14) * strength);
            beamGrad.addColorStop(0, `${palette[b % palette.length]}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
            beamGrad.addColorStop(1, 'rgba(5,5,16,0)');

            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(originX - 18, 0);
            ctx.lineTo(originX + 18, 0);
            ctx.lineTo(originX + sway + w * 0.12, h);
            ctx.lineTo(originX + sway - w * 0.12, h);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Hologram horizontal grid lines
        if (mode === 'hologram') {
          ctx.strokeStyle = `rgba(0, 245, 255, ${(0.08 + metrics.treble * 0.08) * strength})`;
          ctx.lineWidth = 1;
          const step = 36;
          for (let y = (time * 24) % step; y < h; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        }
      }

      // Floating cyber light particles
      particles.forEach((p) => {
        if (!reducedMotion) {
          p.x += p.vx * speedMul;
          p.y += p.vy * speedMul;
          if (p.y < -0.02) p.y = 1.02;
          if (p.x < -0.02) p.x = 1.02;
          if (p.x > 1.02) p.x = -0.02;
        }
        const px = p.x * w;
        const py = p.y * h;
        const pr = p.r * (1 + metrics.bass * 0.45 * strength);

        ctx.globalAlpha = p.alpha * Math.max(0.25, strength);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        frameId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [getMetrics, intensity, isPlaying, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};
