import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

const DURATION = 21; // seconds

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOut(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function drawMeerkat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  opts: {
    hoodie?: boolean;
    facing?: 1 | -1;
    pose?: 'idle' | 'slip' | 'hang' | 'run' | 'reach' | 'cheer';
    t: number;
  }
) {
  const { hoodie = false, facing = 1, pose = 'idle', t } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  const bob =
    pose === 'run'
      ? Math.abs(Math.sin(t * 15)) * -7
      : pose === 'cheer'
      ? Math.abs(Math.sin(t * 8)) * -10
      : Math.sin(t * 3) * 1.5;
  ctx.translate(0, bob);

  if (pose === 'reach') {
    ctx.rotate(0.42);
  } else if (pose === 'run') {
    ctx.rotate(0.18);
  } else if (pose === 'slip') {
    ctx.rotate(0.32 + Math.sin(t * 20) * 0.08);
  } else if (pose === 'hang') {
    ctx.rotate(-0.12 + Math.sin(t * 6) * 0.06);
  }

  // Tail
  ctx.strokeStyle = hoodie ? '#9F7444' : '#B98D57';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.quadraticCurveTo(-28, 6 + Math.sin(t * 7) * 5, -34, -8);
  ctx.stroke();

  // Legs
  const stride = pose === 'run' ? Math.sin(t * 15) * 11 : pose === 'hang' ? Math.sin(t * 11) * 6 : 0;
  ctx.fillStyle = '#6B4423';
  ctx.beginPath();
  ctx.ellipse(-6 + stride * 0.7, 25, 6.5, 9, 0.1, 0, Math.PI * 2);
  ctx.ellipse(6 - stride * 0.7, 25, 6.5, 9, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Torso
  if (hoodie) {
    // Heather grey fleece hoodie body
    const hGrad = ctx.createLinearGradient(-16, -8, 16, 22);
    hGrad.addColorStop(0, '#9EA4AE');
    hGrad.addColorStop(1, '#6C737D');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#3F444B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 17, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Orange waistband & zipper
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.roundRect(-14, 18, 28, 6.5, 3);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 18);
    ctx.stroke();

    // Orange drawstrings fluttering
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2.2;
    const sway = pose === 'run' ? -9 : Math.sin(t * 6) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.quadraticCurveTo(-5 + sway * 0.5, 1, -6 + sway, 9);
    ctx.moveTo(4, -9);
    ctx.quadraticCurveTo(5 + sway * 0.5, 1, 6 + sway, 9);
    ctx.stroke();
  } else {
    const bGrad = ctx.createLinearGradient(-12, -10, 12, 22);
    bGrad.addColorStop(0, '#E8BE86');
    bGrad.addColorStop(1, '#B37E44');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#5E3918';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 6, 13.5, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E7CA';
    ctx.beginPath();
    ctx.ellipse(2, 8, 7.8, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms
  ctx.lineWidth = hoodie ? 9.5 : 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = hoodie ? '#868D98' : '#C69259';
  if (pose === 'reach') {
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(34, 16);
    ctx.stroke();
    ctx.fillStyle = '#4B2E17';
    ctx.beginPath();
    ctx.arc(36, 17, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hoodie ? '#EA580C' : '#C69259';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(29, 12, 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pose === 'hang') {
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-10, -28);
    ctx.moveTo(6, -4);
    ctx.lineTo(10, -28);
    ctx.stroke();
  } else if (pose === 'cheer') {
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(-22, -24 + Math.sin(t * 10) * 4);
    ctx.moveTo(11, -2);
    ctx.lineTo(22, -24 - Math.sin(t * 10) * 4);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-14 - stride * 0.4, 14);
    ctx.moveTo(10, 0);
    ctx.lineTo(14 + stride * 0.4, 14);
    ctx.stroke();
  }

  // Head
  const headY = -20;
  if (hoodie) {
    // Raised grey hood behind & around the full visible face
    ctx.fillStyle = '#7E858F';
    ctx.strokeStyle = '#3B4148';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, headY - 1, 20, 19.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Orange hood inner rim
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(2, headY, 15.8, -Math.PI * 0.72, Math.PI * 0.62);
    ctx.stroke();
  } else {
    // Ears
    ctx.fillStyle = '#4A2B14';
    ctx.beginPath();
    ctx.ellipse(-12, headY - 7, 5, 6.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(12, headY - 7, 5, 6.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face
  ctx.fillStyle = '#D9A366';
  ctx.strokeStyle = '#5E3A19';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(2, headY, 14, 12.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout mask
  ctx.fillStyle = '#F8E7CA';
  ctx.beginPath();
  ctx.ellipse(6.5, headY + 3.2, 8.2, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic dark eye patches & bright eyes
  ctx.fillStyle = '#2B190E';
  ctx.beginPath();
  ctx.ellipse(1.5, headY - 2, 4.4, 3.2, 0.1, 0, Math.PI * 2);
  ctx.ellipse(10.5, headY - 2, 4.0, 3.0, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(2.5, headY - 2.6, 1.5, 0, Math.PI * 2);
  ctx.arc(11.3, headY - 2.6, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.fillStyle = '#1B110B';
  ctx.beginPath();
  ctx.ellipse(11, headY + 2.4, 3.1, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth (scared 'O' when hanging/slipping, happy smile when saved/hoodie)
  if (pose === 'hang' || pose === 'slip') {
    ctx.fillStyle = '#4A1F14';
    ctx.beginPath();
    ctx.ellipse(8, headY + 7.2, 2.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#4A2B14';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(7.5, headY + 5.2, 4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  ctx.restore();
}

export const RavineIntroVideo: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const timeRef = useRef(0);
  const playingRef = useRef(playing);
  const mutedRef = useRef(muted);
  const audioCueRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);

  playingRef.current = playing;
  mutedRef.current = muted;

  const playCue = (kind: 'crumble' | 'dash' | 'save' | 'victory') => {
    if (mutedRef.current) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === 'crumble') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (kind === 'dash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.25);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (kind === 'save') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.1);
        osc.frequency.setValueAtTime(659, now + 0.2);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.58);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.12);
        osc.frequency.setValueAtTime(783.99, now + 0.24);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.start(now);
        osc.stop(now + 0.78);
      }
    } catch {
      // ignore audio autoplay block
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 540;
    canvas.width = W;
    canvas.height = H;

    let rafId = 0;
    let lastNow = performance.now();

    const drawScene = (t: number) => {
      // Warm sunset sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1D1230');
      sky.addColorStop(0.32, '#7E2B2A');
      sky.addColorStop(0.65, '#D96B27');
      sky.addColorStop(1, '#F6B951');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Glowing sunset sun
      const sunY = 235 + Math.sin(t * 0.4) * 4;
      const sunHalo = ctx.createRadialGradient(W * 0.62, sunY, 18, W * 0.62, sunY, 210);
      sunHalo.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
      sunHalo.addColorStop(0.3, 'rgba(255, 196, 86, 0.55)');
      sunHalo.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(W * 0.62, sunY, 210, 0, Math.PI * 2);
      ctx.fill();

      // Distant canyon ridges (parallax)
      ctx.fillStyle = '#4B2320';
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.lineTo(140, 275);
      ctx.lineTo(290, 315);
      ctx.lineTo(440, 260);
      ctx.lineTo(590, 310);
      ctx.lineTo(740, 255);
      ctx.lineTo(960, 300);
      ctx.lineTo(960, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Deep ravine mist
      const mist = ctx.createLinearGradient(0, 330, 0, H);
      mist.addColorStop(0, 'rgba(42, 19, 14, 0)');
      mist.addColorStop(0.45, 'rgba(20, 9, 12, 0.65)');
      mist.addColorStop(1, 'rgba(10, 5, 9, 0.96)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 330, W, H - 330);

      // Right canyon wall far side
      ctx.fillStyle = '#2B1510';
      ctx.beginPath();
      ctx.moveTo(670, 540);
      ctx.lineTo(735, 360);
      ctx.lineTo(800, 342);
      ctx.lineTo(960, 348);
      ctx.lineTo(960, 540);
      ctx.closePath();
      ctx.fill();

      // Left foreground cliff ledge (where rescue happens!)
      const cliffEdgeX = 505;
      const cliffTopY = 342;
      const cliffGrad = ctx.createLinearGradient(0, cliffTopY, 0, H);
      cliffGrad.addColorStop(0, '#9E5825');
      cliffGrad.addColorStop(0.18, '#6B3418');
      cliffGrad.addColorStop(1, '#24110B');
      ctx.fillStyle = cliffGrad;
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY - 8);
      ctx.lineTo(cliffEdgeX - 24, cliffTopY);
      ctx.lineTo(cliffEdgeX + 6, cliffTopY + 12);
      ctx.lineTo(cliffEdgeX - 18, 430);
      ctx.lineTo(cliffEdgeX - 64, 540);
      ctx.lineTo(0, 540);
      ctx.closePath();
      ctx.fill();

      // Warm golden grass rim on cliff
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY - 6);
      ctx.lineTo(cliffEdgeX - 22, cliffTopY + 2);
      ctx.stroke();

      // Acacia silhouette on left background
      ctx.fillStyle = '#331A10';
      ctx.fillRect(88, 222, 16, 120);
      ctx.beginPath();
      ctx.ellipse(96, 218, 68, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle screen shake during crumble & catch
      ctx.save();
      if ((t >= 1.5 && t <= 2.3) || (t >= 9.0 && t <= 9.6)) {
        ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 5);
      }

      // Falling rock pebbles from the ravine edge
      if (t >= 1.4 && t < 11.5) {
        ctx.fillStyle = '#592B15';
        for (let i = 0; i < 9; i++) {
          const seed = i * 0.73;
          const pt = (t - 1.4 + seed) % 2.1;
          const px = cliffEdgeX - 12 + Math.sin(seed * 9) * 32;
          const py = cliffTopY + 16 + pt * pt * 95;
          ctx.beginPath();
          ctx.arc(px, py, 3.5 + (i % 3) * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Scene triggers
      if (t >= 1.5 && !audioCueRef.current.has('crumble')) {
        audioCueRef.current.add('crumble');
        playCue('crumble');
      }
      if (t >= 4.2 && !audioCueRef.current.has('dash')) {
        audioCueRef.current.add('dash');
        playCue('dash');
      }
      if (t >= 9.2 && !audioCueRef.current.has('save')) {
        audioCueRef.current.add('save');
        playCue('save');
      }
      if (t >= 12.6 && !audioCueRef.current.has('victory')) {
        audioCueRef.current.add('victory');
        playCue('victory');
      }

      // === CHARACTER CHOREOGRAPHY ===
      let caption = '';

      if (t < 4.0) {
        caption = '1/4 • Oh nee! De rand van het ravijn brokkelt af!';
        const slipT = easeInOut((t - 1.4) / 1.4);
        const mx = 445 + slipT * 68;
        const my = 312 + slipT * 78;
        drawMeerkat(ctx, mx, my, 1.15, {
          hoodie: false,
          facing: 1,
          pose: t < 1.4 ? 'idle' : t < 2.5 ? 'slip' : 'hang',
          t,
        });

        // Help speech bubble
        if (t >= 2.0) {
          ctx.fillStyle = 'rgba(255, 248, 230, 0.96)';
          ctx.beginPath();
          ctx.roundRect(mx + 18, my - 88, 96, 36, 12);
          ctx.fill();
          ctx.fillStyle = '#9A3412';
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('HELP!!', mx + 66, my - 64);
        }
      } else if (t < 8.5) {
        caption = '2/4 • De Hoodie-held sprint te hulp!';
        // Friend hanging desperately at the cliff edge
        drawMeerkat(ctx, 513, 390, 1.15, {
          hoodie: false,
          facing: -1,
          pose: 'hang',
          t,
        });

        // Grey hoodie meerkat sprinting in from the left!
        const runT = easeOut((t - 4.0) / 4.2);
        const hx = 90 + runT * 365;
        // Dust trail
        for (let i = 0; i < 6; i++) {
          const dx = hx - 22 - i * 24;
          const alpha = Math.max(0, 0.45 - i * 0.07);
          ctx.fillStyle = `rgba(255, 224, 168, ${alpha})`;
          ctx.beginPath();
          ctx.arc(dx, 336 - i * 2, 10 + i * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        drawMeerkat(ctx, hx, 308, 1.24, {
          hoodie: true,
          facing: 1,
          pose: 'run',
          t,
        });
      } else if (t < 12.5) {
        caption = '3/5 • Op het nippertje gegrepen en omhoog getrokken!';
        const pullT = easeInOut((t - 9.4) / 2.6);
        const friendY = 390 - pullT * 80;
        const friendX = 513 - pullT * 42;
        const heroX = 456 - pullT * 52;

        // Warm golden save burst when paws lock!
        if (t >= 8.7 && t <= 10.6) {
          const p = (t - 8.7) / 1.9;
          const r = 20 + p * 115;
          ctx.strokeStyle = `rgba(255, 210, 88, ${Math.max(0, 1 - p)})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(496, 355, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        drawMeerkat(ctx, friendX, friendY, 1.15, {
          hoodie: false,
          facing: -1,
          pose: pullT > 0.7 ? 'cheer' : 'hang',
          t,
        });
        drawMeerkat(ctx, heroX, 310, 1.24, {
          hoodie: true,
          facing: 1,
          pose: pullT > 0.7 ? 'cheer' : 'reach',
          t,
        });

        // Glowing rescue link spark
        if (pullT < 0.75) {
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc((heroX + friendX) * 0.5 + 14, 344 - pullT * 24, 6 + Math.sin(t * 25) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t < 16) {
        caption = '4/5 • Samen veilig! Welkom bij Dierenwacht';
        // Both cheering joyfully in the warm sunset!
        drawMeerkat(ctx, 378, 308, 1.24, {
          hoodie: true,
          facing: 1,
          pose: 'cheer',
          t,
        });
        drawMeerkat(ctx, 448, 312, 1.15, {
          hoodie: false,
          facing: -1,
          pose: 'cheer',
          t,
        });

        // Floating celebratory sparkles
        for (let i = 0; i < 12; i++) {
          const sx = 320 + i * 32 + Math.sin(t * 2 + i) * 12;
          const sy = 260 - ((t * 38 + i * 28) % 140);
          ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#FB923C';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Bold title emblem
        const fade = clamp01((t - 12.6) / 0.8);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(20, 12, 7, 0.55)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 220, 62, 440, 86, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#FFE4A3';
        ctx.font = '900 44px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DIERENWACHT', W / 2, 108);
        ctx.fillStyle = '#FDBA74';
        ctx.font = '800 16px system-ui, sans-serif';
        ctx.fillText('RED ELK DIER • SPEEL SAMEN', W / 2, 134);
        ctx.restore();
      } else {
        caption = '5/5 • Bedankt eerste spelers! Laat een review achter';
        drawMeerkat(ctx, 366, 314, 1.22, {
          hoodie: true,
          facing: 1,
          pose: 'cheer',
          t,
        });
        drawMeerkat(ctx, 456, 316, 1.14, {
          hoodie: false,
          facing: -1,
          pose: 'cheer',
          t,
        });

        for (let i = 0; i < 16; i++) {
          const sx = 180 + i * 38 + Math.sin(t * 2.2 + i) * 14;
          const sy = 250 - ((t * 42 + i * 24) % 180);
          ctx.fillStyle = i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FB923C' : '#86EFAC';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }

        const fade = clamp01((t - 16.0) / 0.6);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(22, 12, 7, 0.84)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 320, 44, 640, 174, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#FDE047';
        ctx.font = '900 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Fijn dat jullie de eerste spelers zijn!', W / 2, 92);

        ctx.fillStyle = '#FFF7ED';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.fillText('Laat zeker een review achter in de game', W / 2, 130);
        ctx.fillText('en meld je aan bij de ranglijst!', W / 2, 158);

        ctx.fillStyle = '#86EFAC';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.fillText('Tip: Download de app voor direct spelen!', W / 2, 196);
        ctx.restore();
      }

      ctx.restore();

      // Cinematic subtle letterbox caption bar inside frame
      ctx.fillStyle = 'rgba(14, 9, 5, 0.68)';
      ctx.beginPath();
      ctx.roundRect(22, H - 52, 540, 34, 12);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(caption, 38, H - 29);
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (playingRef.current) {
        timeRef.current += dt;
        if (timeRef.current >= DURATION) {
          timeRef.current = 0;
          audioCueRef.current.clear();
        }
        setProgress(timeRef.current / DURATION);
      }
      drawScene(timeRef.current);
    };

    drawScene(0);
    rafId = requestAnimationFrame(tick);

    const onFsChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const ratio = Number(e.target.value);
    timeRef.current = ratio * DURATION;
    audioCueRef.current.clear();
    setProgress(ratio);
  };

  const handleReplay = () => {
    timeRef.current = 0;
    audioCueRef.current.clear();
    setProgress(0);
    setPlaying(true);
  };

  const toggleFullscreen = async () => {
    const el = wrapRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // fullscreen unsupported in iframe sandbox
    }
  };

  return (
    <div
      ref={wrapRef}
      className="overflow-hidden rounded-2xl border border-orange-400/40 bg-[#140c07] shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-amber-200/10 bg-[#2a1a10] px-4 py-2.5">
        <div>
          <span className="inline-block rounded-md bg-orange-500/25 border border-orange-400/40 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-orange-200 mr-2">
            Introductievideo
          </span>
          <span className="text-xs sm:text-sm font-black text-amber-50">
            Redding bij het ravijn
          </span>
        </div>
        <span className="text-[11px] font-bold text-amber-200/70 tabular-nums">
          {Math.floor(progress * DURATION)}s / {DURATION}s
        </span>
      </div>

      <div className="relative aspect-video w-full bg-black">
        <canvas
          ref={canvasRef}
          onClick={() => setPlaying((p) => !p)}
          className="h-full w-full cursor-pointer object-cover"
          aria-label="Introductievideo: een stokstaartje met grijze hoodie redt een ander stokstaartje bij het ravijn"
        />
      </div>

      <div className="flex items-center gap-2.5 bg-[#1b120b] px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white hover:bg-orange-400 cursor-pointer shrink-0"
          aria-label={playing ? 'Pauzeren' : 'Afspelen'}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer shrink-0"
          aria-label="Opnieuw afspelen"
        >
          <RotateCcw size={14} />
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={progress}
          onChange={handleScrub}
          aria-label="Video tijdlijn"
          className="flex-1 accent-orange-500 cursor-pointer"
        />

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer shrink-0"
          aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer shrink-0"
          aria-label={fullscreen ? 'Volledig scherm sluiten' : 'Volledig scherm'}
        >
          {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
    </div>
  );
};
