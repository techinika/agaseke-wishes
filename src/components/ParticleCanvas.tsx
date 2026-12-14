import { useEffect, useRef } from 'react';
import type { ParticleKind, TemplatePalette } from '../types/card';

interface ParticleCanvasProps {
  kind: ParticleKind;
  palette: TemplatePalette;
  reducedMotion: boolean;
  burstKey?: number;
  contained?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  spin: number;
  color: string;
  isBurst?: boolean;
  isTrail?: boolean;
}

const CONFETTI_COLORS = ['#FFD400', '#FF3B4E', '#34D399', '#60A5FA', '#FFF6EC', '#F472B6'];

function getColorsForKind(kind: ParticleKind, palette: TemplatePalette): string[] {
  switch (kind) {
    case 'confetti':
      return CONFETTI_COLORS;
    case 'snow':
      return ['#FFFFFF', '#E0F2FE', '#FFF6EC'];
    case 'gold-sparkles':
      return ['#FFD400', '#F7CE68', '#FFFBEB', palette.accent];
    case 'fireworks':
      return ['#FF3B4E', '#FFD400', '#60A5FA', '#F472B6', '#34D399'];
    case 'sun-motes':
      return ['#FDE047', '#F59E0B', '#FFFBEB', palette.accent];
    case 'rising-stars':
      return ['#F7CE68', '#FFF6EC', '#FBBF24', palette.accent];
    case 'petals':
      return ['#FB7185', '#F472B6', '#FDBA74', palette.accent];
    default:
      return [palette.accent, '#FFD400', '#FFFFFF'];
  }
}

export function ParticleCanvas({
  kind,
  palette,
  reducedMotion,
  burstKey = 0,
  contained = false,
}: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dimsRef = useRef({ w: 320, h: 420 });
  const pointerRef = useRef({
    x: -999,
    y: -999,
    vx: 0,
    vy: 0,
    active: false,
    lastSpawnX: -999,
    lastSpawnY: -999,
  });

  // Spawn an extra festive burst when the user opens the envelope or previews an effect
  useEffect(() => {
    if (reducedMotion || burstKey === 0) return;
    const w = contained ? dimsRef.current.w : window.innerWidth;
    const h = contained ? dimsRef.current.h : window.innerHeight;
    const cx = w / 2;
    const cy = h * 0.45;
    const paletteSet = getColorsForKind(kind, palette);
    const burstCount = contained ? 20 : 28;
    const speedScale = contained ? 0.65 : 1;

    const burst: Particle[] = Array.from({ length: burstCount }, (_, i) => {
      const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.25;
      const speed = (2.4 + Math.random() * 4.2) * speedScale;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2 * speedScale,
        size: (contained ? 2.8 : 3.5) + Math.random() * (contained ? 2.6 : 3.5),
        alpha: 0.98,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.14,
        color: paletteSet[i % paletteSet.length],
        isBurst: true,
      };
    });
    particlesRef.current = [...particlesRef.current.slice(0, contained ? 24 : 36), ...burst];
  }, [burstKey, kind, palette, reducedMotion, contained]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let paused = document.hidden;
    const count = contained ? (kind === 'confetti' ? 22 : 18) : kind === 'confetti' ? 34 : 28;

    const measure = () => {
      if (contained && canvas.parentElement) {
        return {
          w: Math.max(160, canvas.parentElement.clientWidth),
          h: Math.max(160, canvas.parentElement.clientHeight),
        };
      }
      return { w: window.innerWidth, h: window.innerHeight };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { w, h } = measure();
      dimsRef.current = { w, h };
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const colors = getColorsForKind(kind, palette);
    const { w: initW, h: initH } = dimsRef.current;
    const activeBursts = particlesRef.current.filter((p) => p.isBurst);

    const ambient = Array.from({ length: count }, (_, i) => {
      const rising = kind === 'rising-stars' || kind === 'sun-motes';
      const speedScale = contained ? 0.72 : 1;
      return {
        x: Math.random() * initW,
        y: Math.random() * initH,
        vx: (Math.random() - 0.5) * (kind === 'confetti' || kind === 'fireworks' ? 1.0 : 0.45) * speedScale,
        vy:
          (rising
            ? -(0.35 + Math.random() * 0.65)
            : kind === 'confetti'
            ? 0.9 + Math.random() * 1.1
            : 0.4 + Math.random() * 0.75) * speedScale,
        size:
          kind === 'confetti'
            ? (contained ? 2.8 : 3.5) + Math.random() * (contained ? 2.5 : 3.5)
            : kind === 'snow'
            ? 2 + Math.random() * 2.8
            : 2 + Math.random() * 2.5,
        alpha: kind === 'confetti' ? 0.88 : 0.42 + Math.random() * 0.5,
        phase: i * 0.6,
        spin: (Math.random() - 0.5) * 0.08,
        color: colors[i % colors.length],
      };
    });
    particlesRef.current = [...ambient, ...activeBursts];

    const spawnPointerTrail = (clientX: number, clientY: number) => {
      if (contained) return;
      const ptr = pointerRef.current;
      const dx = clientX - ptr.x;
      const dy = clientY - ptr.y;
      ptr.vx = Math.max(-10, Math.min(10, dx * 0.25));
      ptr.vy = Math.max(-10, Math.min(10, dy * 0.25));
      ptr.x = clientX;
      ptr.y = clientY;
      ptr.active = true;

      const dist = Math.hypot(clientX - ptr.lastSpawnX, clientY - ptr.lastSpawnY);
      if (dist >= 14) {
        ptr.lastSpawnX = clientX;
        ptr.lastSpawnY = clientY;
        const trailColor = colors[Math.floor(Math.random() * colors.length)];
        const trailCount = dist > 40 ? 2 : 1;
        const additions: Particle[] = Array.from({ length: trailCount }, () => ({
          x: clientX + (Math.random() - 0.5) * 8,
          y: clientY + (Math.random() - 0.5) * 8,
          vx: ptr.vx * 0.22 + (Math.random() - 0.5) * 0.8,
          vy: ptr.vy * 0.22 - 0.35 + (Math.random() - 0.5) * 0.8,
          size: 2.2 + Math.random() * 2.2,
          alpha: 0.85,
          phase: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.16,
          color: trailColor,
          isTrail: true,
        }));
        if (particlesRef.current.length < 75) {
          particlesRef.current.push(...additions);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => spawnPointerTrail(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => spawnPointerTrail(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) spawnPointerTrail(touch.clientX, touch.clientY);
    };
    const onPointerEnd = () => {
      pointerRef.current.active = false;
    };

    let last = performance.now();
    const tick = (now: number) => {
      if (paused) return;
      const dt = Math.min((now - last) / 16.67, 2.5);
      last = now;

      const { w, h } = dimsRef.current;
      const ptr = pointerRef.current;
      ctx.clearRect(0, 0, w, h);

      const nextList: Particle[] = [];
      for (const p of particlesRef.current) {
        p.phase += (p.spin || 0.025) * dt;
        if (p.isBurst) {
          p.vy += 0.085 * dt;
          p.vx *= 0.985;
          p.alpha -= 0.014 * dt;
          if (p.alpha <= 0.02) continue;
        } else if (p.isTrail) {
          p.vx *= 0.96;
          p.vy = p.vy * 0.96 + 0.02 * dt;
          p.alpha -= 0.024 * dt;
          if (p.alpha <= 0.02) continue;
        } else if (!contained && ptr.active) {
          // Gentle magnetic drift toward/around active cursor or reading finger
          const dx = ptr.x - p.x;
          const dy = ptr.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 12 && dist < 150) {
            const pull = ((150 - dist) / 150) * 0.08 * dt;
            p.x += (dx / dist) * pull * 4 + ptr.vx * pull * 0.6;
            p.y += (dy / dist) * pull * 4 + ptr.vy * pull * 0.6;
          }
        }

        p.x += (p.vx + Math.sin(p.phase) * 0.3) * dt;
        p.y += p.vy * dt;

        if (!p.isBurst && !p.isTrail) {
          if (p.y > h + 14) p.y = -14;
          if (p.y < -14) p.y = h + 14;
          if (p.x > w + 14) p.x = -14;
          if (p.x < -14) p.x = w + 14;
        }

        const twinkle =
          kind === 'gold-sparkles' || kind === 'fireworks' || kind === 'rising-stars' || p.isTrail
            ? 0.45 + 0.55 * Math.abs(Math.sin(p.phase * 1.8))
            : 1;

        ctx.globalAlpha = Math.max(0, p.alpha * twinkle);
        ctx.fillStyle = p.color;

        if (kind === 'confetti' || (p.isBurst && kind !== 'snow' && kind !== 'petals')) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.scale(1, Math.cos(p.phase * 1.5) || 0.4);
          ctx.fillRect(-p.size, -p.size * 0.48, p.size * 2, p.size * 0.96);
          ctx.restore();
        } else if (kind === 'petals') {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 1.35, p.size * 0.75, p.phase, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'gold-sparkles' || kind === 'rising-stars' || p.isTrail) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase * 0.7);
          const s = p.size * 1.35;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.38, -s * 0.38);
          ctx.lineTo(s, 0);
          ctx.lineTo(s * 0.38, s * 0.38);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.38, s * 0.38);
          ctx.lineTo(-s, 0);
          ctx.lineTo(-s * 0.38, -s * 0.38);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        nextList.push(p);
      }
      particlesRef.current = nextList;
      ctx.globalAlpha = 1;
      animId = window.requestAnimationFrame(tick);
    };

    const onVis = () => {
      paused = document.hidden;
      if (!paused) {
        last = performance.now();
        animId = window.requestAnimationFrame(tick);
      } else {
        window.cancelAnimationFrame(animId);
      }
    };

    let ro: ResizeObserver | null = null;
    if (contained && canvas.parentElement && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(canvas.parentElement);
    }

    if (!contained) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('pointerup', onPointerEnd, { passive: true });
      window.addEventListener('touchend', onPointerEnd, { passive: true });
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    if (!paused) {
      animId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(animId);
      ro?.disconnect();
      if (!contained) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('pointerup', onPointerEnd);
        window.removeEventListener('touchend', onPointerEnd);
      }
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [kind, palette, reducedMotion, contained]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        contained
          ? 'pointer-events-none absolute inset-0 w-full h-full z-20'
          : 'pointer-events-none fixed inset-0 w-full h-full z-0'
      }
    />
  );
}
