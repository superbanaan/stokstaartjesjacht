import React, { useEffect, useRef } from 'react';
import { getCurrentSeasonTheme } from '../game/season';
import { HeroId, MapId, OutfitId } from '../game/types';

export type HeroEmote = 'idle' | 'wave' | 'dance' | 'attack' | 'cheer';

interface Hero3DCanvasProps {
  heroId: HeroId;
  outfitId: OutfitId;
  mapId: MapId;
  emote: HeroEmote;
  onEmoteDone?: () => void;
  className?: string;
}

interface HeroColors {
  fur: string;
  furLight: string;
  belly: string;
  dark: string;
  earInner: string;
  nose: string;
  eyeRing: string;
  iris: string;
  hoodie: string;
  hoodieDark: string;
  hoodieAccent: string;
  pant: string;
  earKind: 'round' | 'pointed' | 'big_fennec' | 'tufted' | 'bear' | 'none' | 'antler';
  snoutKind: 'mammal' | 'bird' | 'reptile' | 'turtle' | 'reindeer';
  hasWings?: boolean;
  hasShell?: boolean;
  hasWhiskers?: boolean;
  hasSpots?: boolean;
  hasStripes?: boolean;
  hasEyePatch?: boolean;
  hasTail?: boolean;
}

const HERO_COLORS: Record<HeroId, HeroColors> = {
  meerkat: {
    fur: '#c9965d',
    furLight: '#e0b37e',
    belly: '#f5e4ca',
    dark: '#4b2f1a',
    earInner: '#704a2b',
    nose: '#1a120d',
    eyeRing: '#3a2214',
    iris: '#7a481e',
    hoodie: '#b35c2e',
    hoodieDark: '#7a3b1a',
    hoodieAccent: '#fad278',
    pant: '#3b2c23',
    earKind: 'round',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasEyePatch: true,
    hasStripes: true,
    hasTail: true,
  },
  jaguar: {
    fur: '#d99b38',
    furLight: '#f0be67',
    belly: '#f5e5c4',
    dark: '#2b1d12',
    earInner: '#6b4724',
    nose: '#1a110e',
    eyeRing: '#3b2615',
    iris: '#8cc63f',
    hoodie: '#216b45',
    hoodieDark: '#13452c',
    hoodieAccent: '#f5c445',
    pant: '#1c2b23',
    earKind: 'round',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasSpots: true,
    hasTail: true,
  },
  fennec: {
    fur: '#e3b37a',
    furLight: '#f5d4a9',
    belly: '#fcf3e3',
    dark: '#8f5d2d',
    earInner: '#e09e82',
    nose: '#241812',
    eyeRing: '#5e3c20',
    iris: '#5e3c20',
    hoodie: '#c96932',
    hoodieDark: '#8c441c',
    hoodieAccent: '#fee090',
    pant: '#363038',
    earKind: 'big_fennec',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasTail: true,
  },
  polar_bear: {
    fur: '#dce6ee',
    furLight: '#f5f9fc',
    belly: '#f4f8fc',
    dark: '#6c8294',
    earInner: '#cbd8e2',
    nose: '#161b22',
    eyeRing: '#8295a6',
    iris: '#2a3c4d',
    hoodie: '#2d6ea8',
    hoodieDark: '#1b4870',
    hoodieAccent: '#99ebff',
    pant: '#1e2c42',
    earKind: 'bear',
    snoutKind: 'mammal',
    hasTail: false,
  },
  eagle: {
    fur: '#5c3c22',
    furLight: '#7d5432',
    belly: '#efe8db',
    dark: '#2b1b0e',
    earInner: '#47301e',
    nose: '#e6a520',
    eyeRing: '#3b2818',
    iris: '#f59e0b',
    hoodie: '#28436e',
    hoodieDark: '#192a47',
    hoodieAccent: '#f5be49',
    pant: '#1c2330',
    earKind: 'none',
    snoutKind: 'bird',
    hasWings: true,
    hasTail: true,
  },
  crocodile: {
    fur: '#4f7a3d',
    furLight: '#6e9c56',
    belly: '#c5d694',
    dark: '#233b1a',
    earInner: '#365728',
    nose: '#1b2e14',
    eyeRing: '#2d4721',
    iris: '#b8f23a',
    hoodie: '#2c665b',
    hoodieDark: '#1a423b',
    hoodieAccent: '#b5e65e',
    pant: '#1e2d28',
    earKind: 'none',
    snoutKind: 'reptile',
    hasTail: true,
  },
  komodo: {
    fur: '#6e5746',
    furLight: '#8c725e',
    belly: '#a8927f',
    dark: '#382a20',
    earInner: '#4f3d30',
    nose: '#211812',
    eyeRing: '#3d2f24',
    iris: '#f26424',
    hoodie: '#8f2828',
    hoodieDark: '#5c1616',
    hoodieAccent: '#ff9238',
    pant: '#292424',
    earKind: 'none',
    snoutKind: 'reptile',
    hasTail: true,
  },
  sea_turtle: {
    fur: '#348c82',
    furLight: '#56b5a9',
    belly: '#d6e3aa',
    dark: '#194d48',
    earInner: '#24665f',
    nose: '#143b37',
    eyeRing: '#1e5c55',
    iris: '#234a45',
    hoodie: '#197a8c',
    hoodieDark: '#0f505c',
    hoodieAccent: '#ffb36b',
    pant: '#162b38',
    earKind: 'none',
    snoutKind: 'turtle',
    hasShell: true,
  },
  panda: {
    fur: '#ebeff2',
    furLight: '#ffffff',
    belly: '#ffffff',
    dark: '#1d1f24',
    earInner: '#363a42',
    nose: '#141517',
    eyeRing: '#1d1f24',
    iris: '#3b281c',
    hoodie: '#3b7a4a',
    hoodieDark: '#265231',
    hoodieAccent: '#f7edd2',
    pant: '#23292d',
    earKind: 'bear',
    snoutKind: 'mammal',
    hasEyePatch: true,
  },
  night_wolf: {
    fur: '#434d6e',
    furLight: '#63719e',
    belly: '#bac4de',
    dark: '#1e2438',
    earInner: '#59668f',
    nose: '#121621',
    eyeRing: '#283047',
    iris: '#a8b8ff',
    hoodie: '#383e82',
    hoodieDark: '#222654',
    hoodieAccent: '#b8c7ff',
    pant: '#1b1d30',
    earKind: 'pointed',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasTail: true,
  },
  crystal_lynx: {
    fur: '#6d9ec7',
    furLight: '#9cc7ea',
    belly: '#e6f7ff',
    dark: '#223854',
    earInner: '#a8f0ff',
    nose: '#233b54',
    eyeRing: '#3b678f',
    iris: '#7ce8ff',
    hoodie: '#235fa3',
    hoodieDark: '#143b69',
    hoodieAccent: '#7ef2ff',
    pant: '#1a2645',
    earKind: 'tufted',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasTail: true,
  },
  sky_griffin: {
    fur: '#3b82f6',
    furLight: '#60a5fa',
    belly: '#eff6ff',
    dark: '#1e3a8a',
    earInner: '#93c5fd',
    nose: '#f59e0b',
    eyeRing: '#60a5fa',
    iris: '#fbbf24',
    hoodie: '#2563c2',
    hoodieDark: '#164082',
    hoodieAccent: '#ffd24d',
    pant: '#1c2842',
    earKind: 'pointed',
    snoutKind: 'bird',
    hasWings: true,
    hasTail: true,
  },
  eclipse_panther: {
    fur: '#2d2246',
    furLight: '#4c3575',
    belly: '#6b4ba3',
    dark: '#140e24',
    earInner: '#a855f7',
    nose: '#c084fc',
    eyeRing: '#7e22ce',
    iris: '#e879f9',
    hoodie: '#5c2b8f',
    hoodieDark: '#3b1a5e',
    hoodieAccent: '#f472b6',
    pant: '#1e162e',
    earKind: 'pointed',
    snoutKind: 'mammal',
    hasWhiskers: true,
    hasTail: true,
  },
  rudolph: {
    fur: '#8c5530',
    furLight: '#b37448',
    belly: '#f3e1c6',
    dark: '#3a2010',
    earInner: '#d99b78',
    nose: '#ff1e27',
    eyeRing: '#5c341b',
    iris: '#3b2214',
    hoodie: '#b91c1c',
    hoodieDark: '#7f1d1d',
    hoodieAccent: '#fde047',
    pant: '#1e2b24',
    earKind: 'antler',
    snoutKind: 'reindeer',
    hasTail: true,
  },
};

const BIOME_PEDESTAL: Record<MapId, { top: string; rim: string; glow: string }> = {
  savanna: { top: '#d9a85d', rim: '#7c5024', glow: '#ffa64d' },
  jungle: { top: '#3b7a44', rim: '#1f4225', glow: '#69db7c' },
  desert: { top: '#e8be78', rim: '#94652b', glow: '#ffbe55' },
  tundra: { top: '#cbe5f5', rim: '#517a99', glow: '#74c0fc' },
  mountains: { top: '#7c8791', rim: '#3d464f', glow: '#a5d8ff' },
  swamp: { top: '#4a6b48', rim: '#253624', glow: '#94d82d' },
  volcano: { top: '#4a3430', rim: '#261715', glow: '#ff6b2b' },
  ocean: { top: '#2f9aa8', rim: '#165260', glow: '#3bc9db' },
  bamboo: { top: '#5f8f54', rim: '#2c4727', glow: '#8ce99a' },
  nightwood: { top: '#3c3b6b', rim: '#1f1e3d', glow: '#9775fa' },
  crystal: { top: '#356a87', rim: '#1c3b4d', glow: '#4dabf7' },
  sky_ruins: { top: '#547ab5', rim: '#2b4266', glow: '#93c5fd' },
  shadow_citadel: { top: '#563268', rim: '#2b1636', glow: '#d946ef' },
};

function getOutfitStyle(outfitId: OutfitId, base: HeroColors) {
  let hoodie = base.hoodie;
  let hoodieDark = base.hoodieDark;
  let hoodieAccent = base.hoodieAccent;
  let fur = base.fur;
  let furLight = base.furLight;
  let pant = base.pant;
  let aura: string | null = null;
  let crown: string | null = null;
  let hat: 'none' | 'safari' | 'pirate' | 'ninja' | 'samurai' = 'none';

  switch (outfitId) {
    case 'grey_hoodie':
      hoodie = '#6b7280';
      hoodieDark = '#3f4550';
      hoodieAccent = '#f27d24';
      pant = '#262b33';
      break;
    case 'cyber_hoodie':
      hoodie = '#334155';
      hoodieDark = '#1e293b';
      hoodieAccent = '#22d3ee';
      pant = '#0f172a';
      aura = '#22d3ee';
      break;
    case 'golden_fur':
      fur = '#e6b437';
      furLight = '#fde075';
      hoodie = '#a16207';
      hoodieDark = '#713f12';
      hoodieAccent = '#fef08a';
      aura = '#facc15';
      break;
    case 'shadow_aura':
    case 'eclipse_cloak':
      fur = '#2d2042';
      furLight = '#4c3570';
      hoodie = '#3b1d63';
      hoodieDark = '#1e0c36';
      hoodieAccent = '#c084fc';
      aura = '#a855f7';
      break;
    case 'neon_glow':
    case 'sky_armor':
      hoodie = '#0e7490';
      hoodieDark = '#164e63';
      hoodieAccent = '#67e8f9';
      aura = '#22d3ee';
      break;
    case 'emerald_spirit':
    case 'bamboo_monk':
      hoodie = '#15803d';
      hoodieDark = '#14532d';
      hoodieAccent = '#86efac';
      aura = '#4ade80';
      break;
    case 'jungle_crown':
      hoodie = '#166534';
      hoodieDark = '#0f3d20';
      hoodieAccent = '#4ade80';
      crown = '#4ade80';
      break;
    case 'royal':
      hoodie = '#7e22ce';
      hoodieDark = '#4c1d95';
      hoodieAccent = '#fde047';
      crown = '#f5be2a';
      break;
    case 'star_king':
      hoodie = '#1e3a8a';
      hoodieDark = '#0f1d47';
      hoodieAccent = '#fde047';
      crown = '#fde047';
      aura = '#60a5fa';
      break;
    case 'lava_king':
    case 'volcano_armor':
    case 'magma_scales':
      hoodie = '#7f1d1d';
      hoodieDark = '#450a0a';
      hoodieAccent = '#fb923c';
      crown = outfitId === 'lava_king' ? '#ff9b21' : null;
      aura = '#f97316';
      break;
    case 'arctic_coat':
    case 'frost_viking':
      hoodie = '#e2eef7';
      hoodieDark = '#8aa4b8';
      hoodieAccent = '#38bdf8';
      break;
    case 'safari':
      hoodie = '#a1865e';
      hoodieDark = '#6e5a3d';
      hoodieAccent = '#fde68a';
      hat = 'safari';
      break;
    case 'pirate':
    case 'reef_pirate':
      hoodie = '#1f2937';
      hoodieDark = '#111827';
      hoodieAccent = '#facc15';
      hat = 'pirate';
      break;
    case 'ninja':
      hoodie = '#1e293b';
      hoodieDark = '#0f172a';
      hoodieAccent = '#38bdf8';
      hat = 'ninja';
      break;
    case 'samurai':
      hoodie = '#991b1b';
      hoodieDark = '#450a0a';
      hoodieAccent = '#fde047';
      hat = 'samurai';
      break;
    default:
      break;
  }

  return { hoodie, hoodieDark, hoodieAccent, fur, furLight, pant, aura, crown, hat };
}

function drawMiniPineTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Trunk
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(-5, -10, 10, 18);
  // Layered green boughs
  const layers = [
    { y: -12, w: 30, h: 28, c: '#14532d' },
    { y: -28, w: 24, h: 26, c: '#166534' },
    { y: -44, w: 17, h: 24, c: '#15803d' },
  ];
  for (const l of layers) {
    ctx.fillStyle = l.c;
    ctx.beginPath();
    ctx.moveTo(0, l.y - l.h);
    ctx.lineTo(-l.w, l.y + 6);
    ctx.lineTo(l.w, l.y + 6);
    ctx.closePath();
    ctx.fill();
    // Subtle snow dusting
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, l.y - l.h);
    ctx.lineTo(-l.w * 0.45, l.y - l.h * 0.35);
    ctx.quadraticCurveTo(0, l.y - l.h * 0.25, l.w * 0.45, l.y - l.h * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  // Twinkling ornaments
  const orns = [
    { x: -12, y: -10, c: '#ef4444' },
    { x: 10, y: -13, c: '#fde047' },
    { x: -6, y: -28, c: '#38bdf8' },
    { x: 8, y: -32, c: '#f472b6' },
  ];
  orns.forEach((o, i) => {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.5 + i * 1.4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = o.c;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Gold star topper
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, -70, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const Hero3DCanvas: React.FC<Hero3DCanvasProps> = ({
  heroId,
  outfitId,
  mapId,
  emote,
  onEmoteDone,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ heroId, outfitId, mapId, onEmoteDone });
  propsRef.current = { heroId, outfitId, mapId, onEmoteDone };

  const emoteRef = useRef<{ kind: HeroEmote; start: number }>({ kind: 'idle', start: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; tilt: number; targetTilt: number }>({
    active: false,
    startX: 0,
    tilt: 0,
    targetTilt: 0,
  });

  useEffect(() => {
    if (emote !== 'idle') {
      emoteRef.current = { kind: emote, start: performance.now() };
    }
  }, [emote]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const season = getCurrentSeasonTheme();
    const flakes = Array.from({ length: season.particleKind === 'snow' ? 28 : 16 }, (_, i) => ({
      x: (i * 0.618) % 1,
      y: (i * 0.37) % 1,
      r: 2 + (i % 4) * 1.1,
      speed: 0.045 + (i % 5) * 0.014,
      drift: (i % 2 === 0 ? 1 : -1) * (0.01 + (i % 3) * 0.008),
      phase: i * 0.9,
    }));

    let rafId = 0;
    let lastW = 0;
    let lastH = 0;

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(rect.width));
      const ch = Math.max(1, Math.round(rect.height));
      if (cw !== lastW || ch !== lastH) {
        lastW = cw;
        lastH = ch;
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const { heroId: hId, outfitId: oId, mapId: mId, onEmoteDone: doneCb } = propsRef.current;
      const base = HERO_COLORS[hId] ?? HERO_COLORS.meerkat;
      const style = getOutfitStyle(oId, base);
      const ped = BIOME_PEDESTAL[mId] ?? BIOME_PEDESTAL.savanna;
      const t = now / 1000;

      // Update drag tilt smoothly
      const drag = dragRef.current;
      if (!drag.active) {
        drag.targetTilt *= 0.92;
      }
      drag.tilt += (drag.targetTilt - drag.tilt) * 0.14;

      // Emote kinematics
      const em = emoteRef.current;
      const emElapsed = (now - em.start) / 1000;
      const emDur = em.kind === 'dance' ? 1.8 : em.kind === 'attack' ? 0.65 : 1.15;
      if (em.kind !== 'idle' && emElapsed >= emDur) {
        emoteRef.current = { kind: 'idle', start: now };
        doneCb?.();
      }
      const emKind = emoteRef.current.kind;
      const emP = emKind === 'idle' ? 0 : Math.min(1, emElapsed / emDur);

      let bounceY = Math.sin(t * 2.5) * 4.5;
      let bodyTilt = Math.sin(t * 1.4) * 0.02 + drag.tilt * 0.09;
      let leftArmRot = -0.35 + Math.sin(t * 2.1) * 0.06;
      let rightArmRot = 0.35 - Math.sin(t * 2.1) * 0.06;
      let slashAlpha = 0;

      if (emKind === 'wave') {
        rightArmRot = -2.2 + Math.sin(emElapsed * 14) * 0.42;
        bounceY = Math.abs(Math.sin(emElapsed * 6)) * -10;
      } else if (emKind === 'cheer') {
        bounceY = -Math.sin(emP * Math.PI) * 34;
        leftArmRot = -2.35;
        rightArmRot = 2.35;
      } else if (emKind === 'dance') {
        bodyTilt = Math.sin(emElapsed * 12) * 0.14;
        bounceY = -Math.abs(Math.sin(emElapsed * 10)) * 16;
        leftArmRot = -1.6 + Math.sin(emElapsed * 12) * 0.55;
        rightArmRot = 1.6 + Math.sin(emElapsed * 12) * 0.55;
      } else if (emKind === 'attack') {
        rightArmRot = -1.8 + emP * 3.1;
        bodyTilt = -0.1 + emP * 0.24;
        slashAlpha = Math.sin(emP * Math.PI);
      }

      const cx = cw * 0.5 + drag.tilt * 16;
      const minDim = Math.min(cw, ch);
      const scale = Math.max(0.68, Math.min(1.42, minDim / 430));
      const pedY = ch * 0.72 + (ch > cw ? 12 : 0);

      // Soft warm glow behind hero
      const glow = ctx.createRadialGradient(cx, pedY - 95 * scale, 12, cx, pedY - 85 * scale, 195 * scale);
      glow.addColorStop(0, `${style.aura ?? ped.glow}55`);
      glow.addColorStop(0.55, `${ped.glow}18`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, pedY - 85 * scale, 195 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Flanking miniature Christmas pine trees
      if (season.hasTrees) {
        drawMiniPineTree(ctx, cx - 150 * scale, pedY + 2 * scale, 0.92 * scale, t);
        drawMiniPineTree(ctx, cx + 150 * scale, pedY + 2 * scale, 0.86 * scale, t + 1.2);
      }

      // Pedestal disc (beveled 3D look)
      ctx.save();
      ctx.translate(cx, pedY);
      ctx.scale(scale, scale);

      // Drop shadow under pedestal
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 134, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal side skirt
      ctx.fillStyle = ped.rim;
      ctx.beginPath();
      ctx.ellipse(0, 14, 124, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-124, 0, 248, 14);

      // Pedestal top face
      const pGrad = ctx.createRadialGradient(-20, -6, 10, 0, 0, 126);
      pGrad.addColorStop(0, '#ffffff38');
      pGrad.addColorStop(0.35, ped.top);
      pGrad.addColorStop(1, ped.rim);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 124, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing rim ring
      ctx.strokeStyle = ped.glow;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.72 + Math.sin(t * 2.2) * 0.14;
      ctx.beginPath();
      ctx.ellipse(0, 0, 122, 29, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Twinkling holiday lights around pedestal rim
      if (season.hasLights && season.lightColors.length > 0) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + t * 0.12;
          const bx = Math.cos(a) * 124;
          const by = Math.sin(a) * 30;
          const col = season.lightColors[i % season.lightColors.length];
          const tw = 0.6 + 0.4 * Math.sin(t * 4.2 + i * 0.85);
          ctx.fillStyle = col;
          ctx.globalAlpha = tw;
          ctx.beginPath();
          ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = tw * 0.35;
          ctx.beginPath();
          ctx.arc(bx, by, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Ground contact shadow beneath hero feet
      const shadowShrink = Math.max(0.55, 1 + bounceY * 0.008);
      ctx.fillStyle = 'rgba(15, 9, 4, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, -2, 48 * shadowShrink, 12 * shadowShrink, 0, 0, Math.PI * 2);
      ctx.fill();

      // HERO CHARACTER (drawn upright in front-facing 3D-shaded cartoon style)
      ctx.save();
      ctx.translate(0, -14 + bounceY);
      ctx.rotate(bodyTilt);

      // Subtle outfit aura ring
      if (style.aura) {
        ctx.strokeStyle = style.aura;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.32 + Math.sin(t * 3.5) * 0.1;
        ctx.beginPath();
        ctx.arc(0, -90, 74, t * 1.1, t * 1.1 + Math.PI * 1.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Tail behind body
      if (base.hasTail) {
        const wag = Math.sin(t * 3.2) * 0.18;
        ctx.save();
        ctx.translate(28, -32);
        ctx.rotate(wag);
        ctx.strokeStyle = base.dark;
        ctx.lineWidth = hId === 'fennec' || hId === 'night_wolf' ? 16 : 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(36, -12, 44, -44);
        ctx.stroke();
        ctx.strokeStyle = hId === 'rudolph' ? '#faf3e6' : style.fur;
        ctx.lineWidth = hId === 'fennec' || hId === 'night_wolf' ? 12 : 7;
        ctx.stroke();
        ctx.restore();
      }

      // Wings (Eagle / Sky Griffin)
      if (base.hasWings) {
        const flap = Math.sin(t * 2.8) * 0.12 + (emKind === 'cheer' ? -0.35 : 0);
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * 34, -84);
          ctx.rotate(s * (0.28 + flap));
          ctx.fillStyle = base.dark;
          ctx.beginPath();
          ctx.ellipse(s * 24, 6, 36, 17, s * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = style.furLight;
          ctx.beginPath();
          ctx.ellipse(s * 22, 4, 28, 11, s * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Turtle shell behind torso
      if (base.hasShell) {
        ctx.fillStyle = '#3b5224';
        ctx.strokeStyle = '#1d2b10';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -76, 52, 56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Legs / joggers & sneakers
      for (const s of [-1, 1]) {
        ctx.fillStyle = style.pant;
        ctx.beginPath();
        ctx.roundRect(s * 17 - 12, -38, 24, 34, 10);
        ctx.fill();
        // Sneakers / hooves
        ctx.fillStyle = hId === 'rudolph' ? '#3a2010' : style.hoodieAccent;
        ctx.beginPath();
        ctx.ellipse(s * 18, -3, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hId === 'rudolph' ? '#24140a' : '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(s * 18 - 13, -1, 26, 5, 3);
        ctx.fill();
      }

      // Arms / Hoodie sleeves
      const drawArm = (s: -1 | 1, rot: number) => {
        ctx.save();
        ctx.translate(s * 38, -96);
        ctx.rotate(rot);
        ctx.fillStyle = style.hoodie;
        ctx.strokeStyle = style.hoodieDark;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-12, -6, 24, 48, 12);
        ctx.fill();
        ctx.stroke();
        // Cuff
        ctx.fillStyle = style.hoodieAccent;
        ctx.beginPath();
        ctx.roundRect(-12, 32, 24, 8, 4);
        ctx.fill();
        // Paw / hand
        ctx.fillStyle = style.furLight;
        ctx.beginPath();
        ctx.arc(0, 44, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawArm(-1, leftArmRot);
      drawArm(1, rightArmRot);

      // Hoodie torso with soft 3D gradient & kangaroo pocket
      const torsoGrad = ctx.createLinearGradient(-40, -120, 40, -34);
      torsoGrad.addColorStop(0, style.hoodie);
      torsoGrad.addColorStop(0.55, style.hoodie);
      torsoGrad.addColorStop(1, style.hoodieDark);
      ctx.fillStyle = torsoGrad;
      ctx.strokeStyle = style.hoodieDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-42, -116, 84, 84, 28);
      ctx.fill();
      ctx.stroke();

      // Kangaroo pocket
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.roundRect(-24, -68, 48, 22, 9);
      ctx.fill();
      // Accent hem band
      ctx.fillStyle = style.hoodieAccent;
      ctx.beginPath();
      ctx.roundRect(-38, -42, 76, 9, 5);
      ctx.fill();
      // Drawstrings
      ctx.strokeStyle = '#fff8eb';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 10, -108);
        ctx.lineTo(s * 12 + Math.sin(t * 2.4 + s) * 2, -80);
        ctx.stroke();
        ctx.fillStyle = style.hoodieAccent;
        ctx.beginPath();
        ctx.arc(s * 12 + Math.sin(t * 2.4 + s) * 2, -80, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Roedolf festive collar with golden jingle bells
      if (hId === 'rudolph') {
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, -118, 34, 0.2, Math.PI - 0.2);
        ctx.stroke();
        for (const bx of [-16, 0, 16]) {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, -86 + (bx === 0 ? 4 : 0), bx === 0 ? 7.5 : 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(bx - 1.8, -88 + (bx === 0 ? 4 : 0), 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // HEAD GROUP
      ctx.save();
      ctx.translate(drag.tilt * 5, -148);

      // Raised hood cowl behind head
      ctx.fillStyle = style.hoodie;
      ctx.strokeStyle = style.hoodieDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = style.hoodieAccent;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 2, 46, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();

      // Ears / Antlers
      if (base.earKind === 'antler') {
        // Branching reindeer antlers
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * 20, -34);
          ctx.strokeStyle = '#6f4321';
          ctx.lineWidth = 7.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(s * 16, -26, s * 28, -56);
          ctx.stroke();
          ctx.strokeStyle = '#d9a05b';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(s * 11, -18);
          ctx.lineTo(s * 2, -40);
          ctx.moveTo(s * 18, -32);
          ctx.lineTo(s * 42, -38);
          ctx.moveTo(s * 24, -46);
          ctx.lineTo(s * 14, -64);
          ctx.stroke();
          ctx.restore();
        }
        // Soft reindeer ears beneath antlers
        for (const s of [-1, 1]) {
          ctx.fillStyle = style.fur;
          ctx.beginPath();
          ctx.ellipse(s * 40, -14, 13, 21, s * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = base.earInner;
          ctx.beginPath();
          ctx.ellipse(s * 40, -14, 7, 13, s * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (base.earKind === 'big_fennec') {
        for (const s of [-1, 1]) {
          ctx.fillStyle = style.fur;
          ctx.beginPath();
          ctx.ellipse(s * 30, -48, 16, 36, s * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = base.earInner;
          ctx.beginPath();
          ctx.ellipse(s * 30, -46, 9, 25, s * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (base.earKind === 'pointed' || base.earKind === 'tufted') {
        for (const s of [-1, 1]) {
          ctx.fillStyle = style.fur;
          ctx.beginPath();
          ctx.moveTo(s * 14, -34);
          ctx.lineTo(s * 36, -64);
          ctx.lineTo(s * 42, -20);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = base.earInner;
          ctx.beginPath();
          ctx.moveTo(s * 20, -34);
          ctx.lineTo(s * 34, -55);
          ctx.lineTo(s * 37, -26);
          ctx.closePath();
          ctx.fill();
          if (base.earKind === 'tufted') {
            ctx.fillStyle = '#182438';
            ctx.fillRect(s * 34 - 2.5, -72, 5, 11);
          }
        }
      } else if (base.earKind === 'bear' || base.earKind === 'round') {
        const er = base.earKind === 'bear' ? 15 : 13;
        for (const s of [-1, 1]) {
          ctx.fillStyle = hId === 'panda' ? '#1d1f24' : style.fur;
          ctx.beginPath();
          ctx.arc(s * 34, -34, er, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = base.earInner;
          ctx.beginPath();
          ctx.arc(s * 34, -34, er * 0.56, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Face oval with soft warm shading
      const fGrad = ctx.createRadialGradient(-10, -10, 6, 0, 4, 44);
      fGrad.addColorStop(0, style.furLight);
      fGrad.addColorStop(0.75, style.fur);
      fGrad.addColorStop(1, base.dark);
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 41, 39, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spots / eye patches
      if (base.hasEyePatch) {
        ctx.fillStyle = base.eyeRing;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 14, 0, 13, 10, s * -0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (base.hasSpots) {
        ctx.fillStyle = '#2b1d12';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-20, -16, 4, 0, Math.PI * 2);
        ctx.arc(21, -14, 4.5, 0, Math.PI * 2);
        ctx.arc(-26, 10, 3.5, 0, Math.PI * 2);
        ctx.arc(26, 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Blinking expressive eyes
      const blink = Math.sin(t * 0.9) > 0.985;
      for (const s of [-1, 1]) {
        const ex = s * 14;
        const ey = -1;
        if (blink) {
          ctx.strokeStyle = '#18100a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ex - 7, ey);
          ctx.lineTo(ex + 7, ey);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(ex, ey, 8.2, 9.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = base.iris;
          ctx.beginPath();
          ctx.arc(ex + drag.tilt * 2, ey + 0.5, 5.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090707';
          ctx.beginPath();
          ctx.arc(ex + drag.tilt * 2, ey + 0.5, 3.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 2, ey - 2.6, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Snout / Beak / Glowing red reindeer nose
      if (base.snoutKind === 'bird') {
        ctx.fillStyle = '#f5a623';
        ctx.strokeStyle = '#8a5205';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 6);
        ctx.lineTo(10, 6);
        ctx.lineTo(0, 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = base.belly;
        ctx.beginPath();
        ctx.ellipse(0, 15, base.snoutKind === 'reptile' ? 20 : 16, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        if (hId === 'rudolph') {
          // Bright glowing red nose with soft radial halo
          const ng = ctx.createRadialGradient(0, 11, 2, 0, 11, 26);
          ng.addColorStop(0, 'rgba(255, 35, 35, 0.85)');
          ng.addColorStop(0.5, 'rgba(255, 35, 35, 0.25)');
          ng.addColorStop(1, 'rgba(255, 35, 35, 0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(0, 11, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff1e27';
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 11, 10.5, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffd6d6';
          ctx.beginPath();
          ctx.arc(-3, 7.5, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = base.nose;
          ctx.beginPath();
          ctx.ellipse(0, 11, 7.2, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath();
          ctx.arc(-2, 9.2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Friendly smile
        ctx.strokeStyle = '#3b2214';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 17);
        ctx.lineTo(0, 21);
        ctx.moveTo(-8, 20);
        ctx.quadraticCurveTo(0, 26, 8, 20);
        ctx.stroke();
      }

      // Whiskers
      if (base.hasWhiskers) {
        ctx.strokeStyle = 'rgba(255,250,240,0.55)';
        ctx.lineWidth = 1.4;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 16, 15);
          ctx.lineTo(s * 34, 11);
          ctx.moveTo(s * 16, 19);
          ctx.lineTo(s * 35, 21);
          ctx.stroke();
        }
      }

      // Crystal Lynx floating shards crown
      if (hId === 'crystal_lynx') {
        for (let ci = 0; ci < 3; ci++) {
          const ca = (ci / 3) * Math.PI * 2 + t * 1.4;
          const sx = Math.cos(ca) * 32;
          const sy = -54 + Math.sin(ca * 1.5) * 4;
          ctx.fillStyle = '#7ce8ff';
          ctx.beginPath();
          ctx.moveTo(sx, sy - 10);
          ctx.lineTo(sx + 6, sy);
          ctx.lineTo(sx, sy + 10);
          ctx.lineTo(sx - 6, sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Outfit crowns / hats
      if (style.crown) {
        ctx.fillStyle = style.crown;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -36);
        ctx.lineTo(-24, -56);
        ctx.lineTo(-10, -45);
        ctx.lineTo(0, -60);
        ctx.lineTo(10, -45);
        ctx.lineTo(24, -56);
        ctx.lineTo(22, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (style.hat === 'safari') {
        ctx.fillStyle = '#e6d6af';
        ctx.strokeStyle = '#5c4b32';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -34, 48, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -35, 28, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      } else if (style.hat === 'pirate') {
        ctx.fillStyle = '#1f2937';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-42, -28);
        ctx.quadraticCurveTo(0, -72, 42, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (style.hat === 'ninja') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-38, -28, 76, 8);
      } else if (style.hat === 'samurai') {
        ctx.fillStyle = '#991b1b';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-20, -38);
        ctx.lineTo(0, -62);
        ctx.lineTo(20, -38);
        ctx.stroke();
      }

      ctx.restore(); // end head

      // Attack emote slash arc
      if (slashAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = slashAlpha;
        ctx.strokeStyle = hId === 'rudolph' ? '#fde047' : style.hoodieAccent;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(8, -92, 78, -Math.PI * 0.65, Math.PI * 0.25);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end hero
      ctx.restore(); // end pedestal

      // Gently falling seasonal particles
      for (const f of flakes) {
        const py = ((f.y + t * f.speed) % 1) * ch;
        const px = ((f.x + Math.sin(t + f.phase) * 0.025 + t * f.drift) % 1 + 1) % 1 * cw;
        ctx.fillStyle = season.particleColors[Math.floor(f.phase) % season.particleColors.length];
        ctx.globalAlpha = season.particleKind === 'snow' ? 0.72 : 0.6;
        ctx.beginPath();
        ctx.arc(px, py, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactief personage"
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.startX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = (e.clientX - dragRef.current.startX) / 140;
        dragRef.current.targetTilt = Math.max(-1, Math.min(1, dx));
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
