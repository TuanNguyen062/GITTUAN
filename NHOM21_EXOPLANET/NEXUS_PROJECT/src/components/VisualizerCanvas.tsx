import React, { useEffect, useRef } from 'react';
import { AudioReactiveMetrics, VisualizerStyle } from '../types/nexus';

interface VisualizerCanvasProps {
  style: VisualizerStyle;
  enabled: boolean;
  isPlaying: boolean;
  analyserRef: React.RefObject<AnalyserNode | null>;
  getMetrics: () => AudioReactiveMetrics;
  isSimulated: boolean;
  className?: string;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  style,
  enabled,
  isPlaying,
  analyserRef,
  getMetrics,
  isSimulated,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;
    let phase = 0;
    const freqArray = new Uint8Array(128);
    const waveArray = new Uint8Array(128);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (!enabled) {
        ctx.fillStyle = 'rgba(234, 246, 255, 0.25)';
        ctx.fillRect(0, h / 2 - 1, w, 2);
        return;
      }

      const metrics = getMetrics();
      phase += isPlaying && !reducedMotion ? 0.08 : 0.01;

      const analyser = analyserRef.current;
      const useRealAnalyser = Boolean(analyser && !isSimulated);

      if (useRealAnalyser && analyser) {
        analyser.getByteFrequencyData(freqArray);
        analyser.getByteTimeDomainData(waveArray);
      } else {
        for (let i = 0; i < freqArray.length; i++) {
          const norm = i / freqArray.length;
          const wave =
            Math.sin(phase * 1.9 + i * 0.28) * 0.35 +
            Math.cos(phase * 1.1 - i * 0.14) * 0.35 +
            0.3;
          const envelope = isPlaying
            ? Math.max(0.08, (1 - norm * 0.55) * wave * (0.45 + metrics.energy * 0.9))
            : 0.06;
          freqArray[i] = Math.min(255, Math.floor(envelope * 255));
          waveArray[i] = Math.floor(
            128 + (isPlaying ? Math.sin(phase * 2.5 + i * 0.25) * 58 * (0.4 + metrics.bass) : 2)
          );
        }
      }

      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#A855F7');
      grad.addColorStop(0.38, '#2563EB');
      grad.addColorStop(0.72, '#00F5FF');
      grad.addColorStop(1, '#FF2DAA');

      if (style === 'bars') {
        const barCount = 40;
        const gap = Math.max(2, w * 0.008);
        const barWidth = Math.max(2, (w - gap * (barCount - 1)) / barCount);

        for (let i = 0; i < barCount; i++) {
          const binIdx = Math.floor((i / barCount) * 72);
          const value = freqArray[binIdx] / 255;
          const barHeight = Math.max(4, value * (h * 0.86));
          const x = i * (barWidth + gap);
          const y = h - barHeight;

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, Math.min(4, barWidth / 2));
          ctx.fill();

          ctx.fillStyle = 'rgba(234, 246, 255, 0.85)';
          ctx.fillRect(x, Math.max(0, y - 3), barWidth, 2);
        }
      } else if (style === 'wave') {
        ctx.lineWidth = Math.max(2, w * 0.005);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        const slice = w / (waveArray.length - 1);
        for (let i = 0; i < waveArray.length; i++) {
          const v = waveArray[i] / 128.0;
          const y = (v * h) / 2;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.32)';
        ctx.beginPath();
        for (let i = 0; i < waveArray.length; i++) {
          const v = (255 - waveArray[i]) / 128.0;
          const y = (v * h) / 2;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        // Circular Visualizer
        const cx = w / 2;
        const cy = h / 2;
        const baseRadius = Math.min(w, h) * 0.25;
        const bars = 48;

        ctx.beginPath();
        ctx.arc(cx, cy, baseRadius * (0.88 + metrics.bass * 0.18), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();

        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const bin = freqArray[Math.floor((i / bars) * 64)] / 255;
          const innerR = baseRadius;
          const outerR = baseRadius + Math.max(5, bin * Math.min(w, h) * 0.22);

          const x1 = cx + Math.cos(angle) * innerR;
          const y1 = cy + Math.sin(angle) * innerR;
          const x2 = cx + Math.cos(angle) * outerR;
          const y2 = cy + Math.sin(angle) * outerR;

          ctx.strokeStyle =
            i % 3 === 0 ? '#00F5FF' : i % 3 === 1 ? '#A855F7' : '#FF2DAA';
          ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.012);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      if (!reducedMotion) {
        frameId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [analyserRef, enabled, getMetrics, isPlaying, isSimulated, style]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Hiển thị sóng âm Audio Visualizer"
      className={`h-full w-full ${className}`}
    />
  );
};
