import React, { useEffect, useRef } from 'react';
import forestBackdrop from '../assets/images/forest_sunlit_backdrop_1796824292245.jpg';
import sunsetBackdrop from '../assets/images/sunset_lake_backdrop_1796824288563.jpg';
import nightBackdrop from '../assets/images/night_lake_backdrop_1796824291329.jpg';

interface NatureBackgroundProps {
  isDark: boolean;
}

interface MistPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  alpha: number;
  phase: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  twinkleSpeed: number;
  hueOffset: number;
}

interface Bird {
  x: number;
  yRatio: number;
  speed: number;
  scale: number;
  wingPhase: number;
  wingSpeed: number;
  glideTimer: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

export const NatureBackground: React.FC<NatureBackgroundProps> = ({ isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Initialize layered atmospheric mist wisps
    const mistPuffs: MistPuff[] = Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) * width * 1.3 - width * 0.15,
      y: height * (0.14 + (i % 4) * 0.14),
      rx: Math.max(180, width * (0.18 + (i % 3) * 0.08)),
      ry: Math.max(48, height * (0.055 + (i % 2) * 0.035)),
      vx: 6 + (i % 3) * 3.5, // px per second
      alpha: 0.06 + (i % 3) * 0.025,
      phase: i * 1.1,
    }));

    // Initialize depth-of-field light motes / fireflies
    const motes: Mote[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + (i % 4) * 0.85,
      vx: 4 + Math.random() * 8,
      vy: -3 - Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.9 + Math.random() * 1.4,
      hueOffset: Math.random(),
    }));

    // Initialize realistic distant soaring birds (articulated 2-joint wings)
    const birds: Bird[] = [
      { x: width * 0.18, yRatio: 0.17, speed: 16, scale: 0.95, wingPhase: 0.0, wingSpeed: 4.8, glideTimer: 0 },
      { x: width * 0.13, yRatio: 0.19, speed: 15.5, scale: 0.78, wingPhase: 1.4, wingSpeed: 5.1, glideTimer: 1.2 },
      { x: width * 0.62, yRatio: 0.13, speed: 12, scale: 0.65, wingPhase: 2.8, wingSpeed: 4.4, glideTimer: 2.5 },
    ];

    // Subtle stars for dark night sky
    const stars: Star[] = Array.from({ length: 36 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.42,
      r: 0.6 + Math.random() * 1.0,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.2,
    }));

    let darkBlend = isDarkRef.current ? 1 : 0;
    let animId = 0;
    let lastTime = performance.now();

    const drawSoftMist = (tSec: number, dt: number) => {
      for (const puff of mistPuffs) {
        puff.x += puff.vx * dt;
        if (puff.x - puff.rx > width + 80) {
          puff.x = -puff.rx - 60;
        }
        const bobY = puff.y + Math.sin(tSec * 0.25 + puff.phase) * 8;
        const grad = ctx.createRadialGradient(puff.x, bobY, 0, puff.x, bobY, puff.rx);
        const dayColor = `rgba(255, 250, 240, ${puff.alpha * (1 - darkBlend * 0.65)})`;
        const nightColor = `rgba(186, 226, 235, ${puff.alpha * 0.5 * darkBlend})`;
        const r = Math.round(255 * (1 - darkBlend) + 186 * darkBlend);
        const g = Math.round(250 * (1 - darkBlend) + 226 * darkBlend);
        const b = Math.round(240 * (1 - darkBlend) + 235 * darkBlend);
        const a = puff.alpha * (1 - darkBlend * 0.45);
        void dayColor;
        void nightColor;

        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${a})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${a * 0.35})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.save();
        ctx.translate(puff.x, bobY);
        ctx.scale(1, puff.ry / puff.rx);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, puff.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawVolumetricRays = (tSec: number) => {
      const rayOpacity = (1 - darkBlend * 0.68) * 0.07;
      const originX = width * (0.28 + Math.sin(tSec * 0.08) * 0.04);
      const originY = -height * 0.1;

      for (let i = 0; i < 4; i++) {
        const angle = 0.22 + i * 0.14 + Math.sin(tSec * 0.11 + i) * 0.025;
        const beamWidth = width * (0.08 + (i % 2) * 0.04);
        const length = height * 1.15;
        const pulse = 0.7 + 0.3 * Math.sin(tSec * 0.35 + i * 1.7);

        ctx.save();
        ctx.translate(originX, originY);
        ctx.rotate(angle);
        const grad = ctx.createLinearGradient(0, 0, 0, length);
        const r = Math.round(255 * (1 - darkBlend) + 190 * darkBlend);
        const g = Math.round(242 * (1 - darkBlend) + 225 * darkBlend);
        const b = Math.round(205 * (1 - darkBlend) + 255 * darkBlend);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${rayOpacity * pulse})`);
        grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, ${rayOpacity * 0.35 * pulse})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-beamWidth * 0.25, 0);
        ctx.lineTo(beamWidth * 0.25, 0);
        ctx.lineTo(beamWidth * 1.2, length);
        ctx.lineTo(-beamWidth * 1.2, length);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const drawArticulatedBird = (bird: Bird, tSec: number, dt: number) => {
      bird.x += bird.speed * dt;
      if (bird.x > width + 60) {
        bird.x = -60;
      }

      // Alternate smoothly between gentle flapping and calm thermal gliding
      const cycle = (tSec + bird.glideTimer) % 7.5;
      const isGliding = cycle > 4.2;
      if (!isGliding) {
        bird.wingPhase += bird.wingSpeed * dt;
      } else {
        // Settle softly to shallow upward dihedral glide
        bird.wingPhase += (0.35 - Math.sin(bird.wingPhase)) * dt * 2.2;
      }

      const flap = Math.sin(bird.wingPhase);
      const tipLag = Math.sin(bird.wingPhase - 0.55);
      const y = height * bird.yRatio + Math.sin(tSec * 0.7 + bird.glideTimer) * 7 - flap * 1.4;

      const s = 14 * bird.scale;
      const innerY = -flap * s * 0.38;
      const outerY = -tipLag * s * 0.62;

      const alpha = (0.38 - darkBlend * 0.14) * Math.min(1, bird.scale + 0.2);
      ctx.save();
      ctx.translate(bird.x, y);
      ctx.strokeStyle =
        darkBlend > 0.5
          ? `rgba(203, 213, 225, ${alpha})`
          : `rgba(30, 41, 59, ${alpha})`;
      ctx.lineWidth = Math.max(1.1, 1.5 * bird.scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Left wing (body -> wrist -> wingtip)
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-s * 0.48, innerY, -s, outerY);
      // Right wing
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.48, innerY, s, outerY);
      ctx.stroke();
      ctx.restore();
    };

    const drawSoftFoliageSway = (tSec: number) => {
      // Soft out-of-focus depth-of-field leaves at extreme edges (GPU-friendly gradient softness)
      const swayL = Math.sin(tSec * 0.55) * 0.045 + Math.sin(tSec * 1.15) * 0.015;
      const swayR = Math.sin(tSec * 0.48 + 1.2) * 0.045 + Math.sin(tSec * 1.05) * 0.015;
      const leafAlpha = 0.2 - darkBlend * 0.04;
      const rgb = darkBlend > 0.5 ? '10, 32, 30' : '18, 52, 34';

      const drawFrond = (x: number, y: number, angle: number, len: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        for (let i = 0; i < 4; i++) {
          const offset = i * (len * 0.22);
          const leafScale = 1 - i * 0.14;
          const rx = len * 0.19 * leafScale;
          const ry = len * 0.075 * leafScale;
          ctx.save();
          ctx.translate(offset, Math.sin(i * 0.8) * 8);
          ctx.rotate(0.28 * (i % 2 === 0 ? 1 : -1));
          ctx.translate(rx * 0.85, 0);
          ctx.scale(1, ry / rx);
          const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
          grad.addColorStop(0, `rgba(${rgb}, ${leafAlpha})`);
          grad.addColorStop(0.65, `rgba(${rgb}, ${leafAlpha * 0.72})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      };

      drawFrond(-16, 26, 0.35 + swayL, Math.min(220, width * 0.22));
      drawFrond(-12, 74, 0.58 + swayL * 0.8, Math.min(180, width * 0.18));
      drawFrond(width + 16, 28, Math.PI - 0.35 - swayR, Math.min(220, width * 0.22));
      drawFrond(width + 12, 78, Math.PI - 0.58 - swayR * 0.8, Math.min(180, width * 0.18));
    };

    const drawMotesAndFireflies = (tSec: number, dt: number) => {
      for (const m of motes) {
        m.x += (m.vx + Math.sin(tSec * 0.6 + m.phase) * 6) * dt;
        m.y += (m.vy + Math.cos(tSec * 0.5 + m.phase) * 4) * dt;

        if (m.x > width + 20) m.x = -20;
        if (m.y < -20) {
          m.y = height + 20;
          m.x = Math.random() * width;
        }

        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * m.twinkleSpeed + m.phase));
        const alpha = twinkle * (0.28 + darkBlend * 0.22);

        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.4);
        if (darkBlend > 0.5) {
          // Soft warm-mint firefly glow at night
          const gCol = m.hueOffset > 0.45 ? '185, 245, 200' : '253, 224, 140';
          grad.addColorStop(0, `rgba(${gCol}, ${alpha})`);
          grad.addColorStop(0.4, `rgba(${gCol}, ${alpha * 0.4})`);
          grad.addColorStop(1, `rgba(${gCol}, 0)`);
        } else {
          // Soft sunlit pollen / air dust bokeh
          grad.addColorStop(0, `rgba(255, 248, 225, ${alpha * 0.9})`);
          grad.addColorStop(0.45, `rgba(255, 242, 205, ${alpha * 0.3})`);
          grad.addColorStop(1, 'rgba(255, 242, 205, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawNightStars = (tSec: number) => {
      if (darkBlend < 0.05) return;
      for (const s of stars) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * s.speed + s.phase));
        ctx.fillStyle = `rgba(226, 242, 255, ${twinkle * 0.45 * darkBlend})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawWaterShimmer = (tSec: number) => {
      // Realistic delicate light glints & harmonic ripples along the bottom water edge
      const waterTop = height * 0.86;
      const rows = 14;

      for (let i = 0; i < rows; i++) {
        const p = i / (rows - 1);
        const y = waterTop + p * (height - waterTop);
        const shimmerCount = 5 + (i % 3);

        for (let j = 0; j < shimmerCount; j++) {
          const baseX = ((j + 0.5) / shimmerCount) * width;
          const waveX = baseX + Math.sin(tSec * (0.65 + p * 0.3) + i * 1.4 + j) * 28;
          const segWidth = 28 + p * 52 + Math.sin(tSec * 0.9 + j + i) * 14;
          const alpha =
            (0.06 + 0.06 * Math.sin(tSec * 1.3 + i * 0.9 + j * 1.7)) *
            (0.5 + p * 0.5) *
            (1 - darkBlend * 0.25);

          const grad = ctx.createLinearGradient(waveX - segWidth, y, waveX + segWidth, y);
          const color =
            darkBlend > 0.5 ? '186, 230, 253' : '255, 244, 218';
          grad.addColorStop(0, `rgba(${color}, 0)`);
          grad.addColorStop(0.5, `rgba(${color}, ${Math.max(0, alpha)})`);
          grad.addColorStop(1, `rgba(${color}, 0)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.2 + p * 1.1;
          ctx.beginPath();
          ctx.moveTo(waveX - segWidth, y);
          ctx.quadraticCurveTo(
            waveX,
            y + Math.sin(tSec * 1.1 + i + j) * 1.8,
            waveX + segWidth,
            y,
          );
          ctx.stroke();
        }
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = now / 1000;

      // Smoothly interpolate light/dark atmospheric blend
      const targetDark = isDarkRef.current ? 1 : 0;
      darkBlend += (targetDark - darkBlend) * Math.min(1, dt * 3.5);

      ctx.clearRect(0, 0, width, height);

      drawNightStars(tSec);
      drawVolumetricRays(tSec);
      drawSoftMist(tSec, dt);
      for (const b of birds) {
        drawArticulatedBird(b, tSec, dt);
      }
      drawSoftFoliageSway(tSec);
      drawMotesAndFireflies(tSec, dt);
      drawWaterShimmer(tSec);

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(performance.now());
    } else {
      animId = requestAnimationFrame(renderFrame);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !prefersReducedMotion) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-gradient-to-b from-[#d8e8dc] via-[#c7dfd6] to-[#e4d3bd] dark:from-[#0b1822] dark:via-[#0f2429] dark:to-[#09151c] transition-colors duration-1000"
    >
      {/* Light mode: Sunlit green forest & calm sunset lake with slow Ken Burns motion + crossfade */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          src={forestBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="animate-ken-forest absolute inset-0 h-full w-full object-cover object-center"
        />
        <img
          src={sunsetBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="animate-ken-sunset absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/10 via-teal-950/5 to-amber-950/16" />
      </div>

      {/* Dark mode: Calm moonlit forest lake with slow Ken Burns motion */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={nightBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="animate-ken-night absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/32 via-teal-950/18 to-slate-950/42" />
      </div>

      {/* Soft ambient sun / moon halo bloom */}
      <div
        className={`animate-sun-bloom absolute -top-16 left-[16%] sm:left-[24%] h-64 w-64 sm:h-80 sm:w-80 rounded-full blur-3xl transition-colors duration-1000 ${
          isDark ? 'bg-sky-200/14' : 'bg-amber-200/32'
        }`}
      />

      {/* Real-time Canvas atmospheric physics: volumetric rays, mist, articulated birds, bokeh motes, water shimmer */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
