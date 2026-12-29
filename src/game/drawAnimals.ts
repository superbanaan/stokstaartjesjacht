import { AnimalKind, HeroId, OutfitId, ShieldDef, WeaponDef } from './types';

function makeFurGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  light: string,
  mid: string,
  dark: string
): CanvasGradient {
  const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.08, x, y, r * 1.15);
  g.addColorStop(0, light);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, dark);
  return g;
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number = 2.0,
  irisColor: string = '#4A2C16'
): void {
  ctx.save();
  // Dark eyelid socket
  ctx.fillStyle = 'rgba(24, 14, 8, 0.62)';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.28, r * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm sclera glint
  ctx.fillStyle = '#F7F2E8';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.96, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iris with subtle upper shadow + lower amber bounce
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(x + r * 0.08, y, r * 0.74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(x + r * 0.08, y + r * 0.2, r * 0.42, 0.15, Math.PI - 0.15);
  ctx.fill();
  // Pupil
  ctx.fillStyle = '#0F0B08';
  ctx.beginPath();
  ctx.arc(x + r * 0.12, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Upper eyelid shadow arc for natural semi-realistic expression
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.lineWidth = Math.max(0.65, r * 0.28);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.02, r * 0.88, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // Crisp primary + tiny secondary catchlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.28, Math.max(0.65, r * 0.29), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.34, y + r * 0.26, Math.max(0.32, r * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFurStrokes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  count: number = 9
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < count; i++) {
    const t = (i / Math.max(1, count - 1)) * 2 - 1;
    const fx = cx + t * rx * 0.68;
    const fy = cy + Math.sin(i * 2.1) * ry * 0.35;
    ctx.beginPath();
    ctx.moveTo(fx - 2.5, fy);
    ctx.quadraticCurveTo(fx, fy - 1.4, fx + 3.2, fy + 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGroundedShadow(
  ctx: CanvasRenderingContext2D,
  rx: number,
  y: number = 14
): void {
  ctx.save();
  // Soft outer ambient shadow
  ctx.fillStyle = 'rgba(20, 12, 6, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, y, rx * 1.18, Math.max(5, rx * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();
  // Tighter dark contact shadow directly under paws
  ctx.fillStyle = 'rgba(18, 10, 4, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, y, rx * 0.82, Math.max(3.2, rx * 0.22), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawQuadLegs(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  spread: number,
  legH: number,
  thick: number,
  color: string,
  hoofColor: string,
  elapsed: number,
  moving: boolean
): void {
  const phase = moving ? elapsed * 10 : elapsed * 2;
  const amp = moving ? 4.5 : 0.4;
  const positions = [
    { x: bx - spread * 0.82, p: 0, back: true },
    { x: bx - spread * 0.56, p: Math.PI, back: false },
    { x: bx + spread * 0.52, p: Math.PI * 0.6, back: true },
    { x: bx + spread * 0.8, p: Math.PI * 1.6, back: false },
  ];
  for (const leg of positions) {
    const sway = Math.sin(phase + leg.p) * amp;
    ctx.save();
    ctx.strokeStyle = leg.back ? darkenHex(color, 0.8) : color;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leg.x, by);
    ctx.quadraticCurveTo(leg.x + sway * 0.35, by + legH * 0.55, leg.x + sway, by + legH);
    ctx.stroke();
    ctx.fillStyle = hoofColor;
    ctx.beginPath();
    ctx.ellipse(leg.x + sway, by + legH + 1, thick * 0.68, thick * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function darkenHex(hex: string, mult: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * mult)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * mult)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * mult)));
  return `rgb(${r},${g},${b})`;
}

function lightenHex(hex: string, mult: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * mult)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * mult)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * mult)));
  return `rgb(${r},${g},${b})`;
}

function drawRosette(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, ring: string): void {
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([r * 0.85, r * 0.42]);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

interface QuadSpec {
  bodyLight: string;
  bodyMid: string;
  bodyDark: string;
  belly?: string;
  outline: string;
  legColor: string;
  hoofColor: string;
  rx: number;
  ry: number;
  legH: number;
  legThick: number;
  neckLen: number;
  neckAngle?: number;
  headRx: number;
  headRy: number;
  snoutLen: number;
  snoutThick: number;
  earLen: number;
  earWidth: number;
  earType?: 'round' | 'pointy' | 'floppy' | 'long' | 'tufted';
  hornStyle?:
    | 'none'
    | 'impala'
    | 'kudu'
    | 'gazelle'
    | 'oryx'
    | 'wildebeest'
    | 'goat'
    | 'ibex'
    | 'reindeer'
    | 'musk'
    | 'moose'
    | 'rhino'
    | 'tusks'
    | 'giraffe';
  pattern?:
    | 'none'
    | 'zebra'
    | 'hyena'
    | 'rosette'
    | 'snow_rosette'
    | 'tiger'
    | 'giraffe'
    | 'saddle_tapir'
    | 'anteater'
    | 'wolverine'
    | 'panda'
    | 'wolf'
    | 'bicolor_goat';
  mane?: string;
  tailType?: 'tuft' | 'bushy' | 'short' | 'whip' | 'ringed' | 'long_sweep';
  humps?: 0 | 1 | 2;
  trunk?: boolean;
  elephantEars?: boolean;
  bigPaws?: boolean;
}

function drawRealisticQuad(
  ctx: CanvasRenderingContext2D,
  spec: QuadSpec,
  elapsed: number,
  celebrating: boolean
): void {
  const breathe = Math.sin(elapsed * 2.8) * 0.9;
  const tailWag = Math.sin(elapsed * (celebrating ? 7.5 : 3.2)) * 0.22;
  const earTwitch = Math.sin(elapsed * 2.2) * 0.08;
  const bodyY = 1;
  const groundY = bodyY + spec.ry * 0.5 + spec.legH;

  drawGroundedShadow(ctx, spec.rx * 1.15, groundY);

  // Back tail
  ctx.save();
  ctx.translate(-spec.rx * 0.9, bodyY - spec.ry * 0.12);
  ctx.rotate(tailWag);
  if (spec.tailType === 'bushy' || spec.tailType === 'ringed') {
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12, -3, -18, 4);
    ctx.stroke();
    ctx.strokeStyle = spec.bodyMid;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12, -3, -18, 4);
    ctx.stroke();
    if (spec.tailType === 'ringed') {
      ctx.strokeStyle = '#331E12';
      ctx.lineWidth = 2.6;
      [-5, -10, -15].forEach((tx, idx) => {
        ctx.beginPath();
        ctx.moveTo(tx, -2 + idx * 1.1);
        ctx.lineTo(tx, 3 + idx * 1.1);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = spec.belly ?? '#FFF9F0';
      ctx.beginPath();
      ctx.arc(-18, 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.tailType === 'long_sweep') {
    ctx.strokeStyle = spec.bodyDark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, 10, -24, 3);
    ctx.stroke();
  } else if (spec.tailType === 'tuft' || spec.tailType === 'whip') {
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10, 8, -11, 16);
    ctx.stroke();
    ctx.fillStyle = spec.mane ?? spec.bodyDark;
    ctx.beginPath();
    ctx.ellipse(-11, 17, 2.8, 4.4, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = spec.bodyLight;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-4, -1, 4.5, 3.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Legs behind & front
  drawQuadLegs(
    ctx,
    -1,
    bodyY + spec.ry * 0.48,
    spec.rx * 0.85,
    spec.legH,
    spec.legThick,
    spec.legColor,
    spec.hoofColor,
    elapsed,
    celebrating
  );

  // Main muscular torso with radial shading
  ctx.save();
  ctx.translate(0, bodyY + breathe * 0.5);
  ctx.fillStyle = makeFurGrad(ctx, -2, -2, spec.rx * 1.1, spec.bodyLight, spec.bodyMid, spec.bodyDark);
  ctx.strokeStyle = spec.outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-2, 0, spec.rx, spec.ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional humps (dromedary / camel)
  if (spec.humps === 1) {
    ctx.beginPath();
    ctx.moveTo(-10, -spec.ry * 0.6);
    ctx.quadraticCurveTo(-2, -spec.ry * 1.9, 9, -spec.ry * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.humps === 2) {
    ctx.beginPath();
    ctx.moveTo(-16, -spec.ry * 0.5);
    ctx.quadraticCurveTo(-9, -spec.ry * 1.85, -1, -spec.ry * 0.55);
    ctx.quadraticCurveTo(6, -spec.ry * 1.85, 13, -spec.ry * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Soft belly highlight
  if (spec.belly) {
    ctx.fillStyle = spec.belly;
    ctx.beginPath();
    ctx.ellipse(-2, spec.ry * 0.56, spec.rx * 0.72, spec.ry * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clipped realistic coat patterns
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-2, 0, spec.rx - 1, spec.ry - 1, 0, 0, Math.PI * 2);
  ctx.clip();

  if (spec.pattern === 'zebra') {
    ctx.fillStyle = '#1D1D20';
    [-16, -10, -4, 2, 8, 13].forEach((sx, idx) => {
      ctx.beginPath();
      ctx.moveTo(sx, -spec.ry - 2);
      ctx.quadraticCurveTo(sx + (idx % 2 === 0 ? 3 : -2), 0, sx - 1, spec.ry + 2);
      ctx.lineTo(sx + 3.2, spec.ry + 2);
      ctx.quadraticCurveTo(sx + 5, 0, sx + 2.8, -spec.ry - 2);
      ctx.closePath();
      ctx.fill();
    });
  } else if (spec.pattern === 'tiger') {
    ctx.strokeStyle = '#1F140E';
    ctx.lineWidth = 2.6;
    [-14, -7, -1, 5, 11].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, -spec.ry);
      ctx.quadraticCurveTo(sx + 3, -1, sx - 2, spec.ry * 0.72);
      ctx.stroke();
    });
  } else if (spec.pattern === 'rosette') {
    const spots = [
      [-12, -3, 3.8],
      [-5, 3, 4.2],
      [2, -4, 3.6],
      [7, 3, 3.4],
      [-2, -6, 3.0],
      [-14, 5, 3.1],
    ];
    for (const [sx, sy, sr] of spots) drawRosette(ctx, sx, sy, sr, '#B07229', '#2A1A10');
  } else if (spec.pattern === 'snow_rosette') {
    const spots = [
      [-12, -3, 3.9],
      [-5, 3, 4.1],
      [2, -4, 3.8],
      [8, 3, 3.4],
    ];
    for (const [sx, sy, sr] of spots) drawRosette(ctx, sx, sy, sr, '#9BA2A8', '#393E42');
  } else if (spec.pattern === 'hyena') {
    ctx.fillStyle = '#4A3625';
    [
      [-13, -3, 2.8],
      [-7, 4, 3.1],
      [-1, -5, 2.6],
      [5, 2, 2.8],
      [-10, 2, 2.2],
      [2, 5, 2.5],
      [8, -3, 2.3],
    ].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (spec.pattern === 'giraffe') {
    ctx.fillStyle = '#8F4E1B';
    [
      [-13, -2, 4.6, 3.4],
      [-5, 4, 4.8, 3.6],
      [-4, -6, 3.8, 3.0],
      [4, -1, 4.2, 3.3],
      [9, 5, 3.6, 2.8],
    ].forEach(([sx, sy, rx, ry]) => {
      ctx.beginPath();
      ctx.roundRect(sx - rx, sy - ry, rx * 2, ry * 2, 2.5);
      ctx.fill();
    });
  } else if (spec.pattern === 'saddle_tapir') {
    ctx.fillStyle = '#EBE6DC';
    ctx.fillRect(-10, -spec.ry, 15, spec.ry * 2);
  } else if (spec.pattern === 'anteater') {
    ctx.fillStyle = '#1E1B1A';
    ctx.beginPath();
    ctx.moveTo(2, -spec.ry);
    ctx.lineTo(spec.rx, -2);
    ctx.lineTo(spec.rx - 4, spec.ry);
    ctx.lineTo(-8, spec.ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#EFECE4';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(1, -spec.ry);
    ctx.lineTo(-7, spec.ry);
    ctx.stroke();
  } else if (spec.pattern === 'wolverine') {
    ctx.strokeStyle = '#D9B684';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-spec.rx + 2, 2);
    ctx.quadraticCurveTo(-2, -3, spec.rx - 3, 2);
    ctx.stroke();
  } else if (spec.pattern === 'panda') {
    ctx.fillStyle = '#332018';
    ctx.fillRect(4, -spec.ry, 14, spec.ry * 2);
  } else if (spec.pattern === 'wolf') {
    ctx.fillStyle = 'rgba(54, 58, 66, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-4, -spec.ry * 0.48, spec.rx * 0.78, spec.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.pattern === 'bicolor_goat') {
    ctx.fillStyle = '#2B2D30';
    ctx.fillRect(-spec.rx, -spec.ry, spec.rx * 0.85, spec.ry * 2);
  }

  // Subtle fur grain strokes across torso
  drawFurStrokes(ctx, -2, 0, spec.rx, spec.ry, spec.outline, 10);
  ctx.restore();

  // Outer torso contour stroke
  ctx.strokeStyle = spec.outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-2, 0, spec.rx, spec.ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Armor skin fold for rhino/elephant
  if (spec.hornStyle === 'rhino') {
    ctx.strokeStyle = darkenHex(spec.bodyDark, 0.72);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(4, 1, spec.ry * 0.88, -0.85, 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-8, 1, spec.ry * 0.82, -0.75, 0.75);
    ctx.stroke();
  }

  // Neck + Head
  const neckBaseX = spec.rx * 0.62;
  const neckBaseY = -spec.ry * 0.25;
  const neckAng = spec.neckAngle ?? -0.58;
  const headX = neckBaseX + Math.cos(neckAng) * spec.neckLen;
  const headY = neckBaseY + Math.sin(neckAng) * spec.neckLen + Math.sin(elapsed * 2.5) * 1.1;

  if (spec.neckLen > 4) {
    ctx.fillStyle = makeFurGrad(
      ctx,
      (neckBaseX + headX) * 0.5,
      (neckBaseY + headY) * 0.5,
      spec.neckLen * 0.9,
      spec.bodyLight,
      spec.bodyMid,
      spec.bodyDark
    );
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(neckBaseX - 5, neckBaseY - 4);
    ctx.lineTo(headX - spec.headRx * 0.3, headY - spec.headRy * 0.45);
    ctx.lineTo(headX + spec.headRx * 0.1, headY + spec.headRy * 0.45);
    ctx.lineTo(neckBaseX + 5, neckBaseY + spec.ry * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (spec.pattern === 'giraffe') {
      ctx.fillStyle = '#8F4E1B';
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.arc(neckBaseX + (headX - neckBaseX) * t, neckBaseY + (headY - neckBaseY) * t, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.pattern === 'zebra') {
      ctx.strokeStyle = '#1D1D20';
      ctx.lineWidth = 2.4;
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const nx = neckBaseX + (headX - neckBaseX) * t;
        const ny = neckBaseY + (headY - neckBaseY) * t;
        ctx.beginPath();
        ctx.moveTo(nx - 4, ny - 2);
        ctx.lineTo(nx + 4, ny + 1);
        ctx.stroke();
      }
    }
  }

  // Mane along neck/shoulders
  if (spec.mane) {
    ctx.fillStyle = spec.mane;
    ctx.strokeStyle = darkenHex(spec.mane, 0.72);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(neckBaseX - 10, neckBaseY - 3);
    ctx.quadraticCurveTo(headX - spec.headRx * 0.75, (neckBaseY + headY) * 0.5 - 8, headX - 2, headY - spec.headRy * 0.75);
    ctx.lineTo(headX + 2, headY);
    ctx.lineTo(neckBaseX + 1, neckBaseY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Big ears for elephant
  if (spec.elephantEars) {
    const flap = Math.sin(elapsed * 3.2) * 0.14;
    ctx.save();
    ctx.translate(headX - 5, headY - 2);
    ctx.rotate(-0.2 - flap);
    ctx.fillStyle = makeFurGrad(ctx, -2, 0, 14, spec.bodyLight, spec.bodyMid, spec.bodyDark);
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 11, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B89A99';
    ctx.beginPath();
    ctx.ellipse(-3, 2, 5.5, 9.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Horns & Antlers behind head
  ctx.save();
  ctx.translate(headX, headY);
  if (spec.hornStyle === 'impala' || spec.hornStyle === 'kudu') {
    ctx.strokeStyle = '#4A3929';
    ctx.lineWidth = spec.hornStyle === 'kudu' ? 3.0 : 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -spec.headRy * 0.7);
    ctx.bezierCurveTo(-12, -spec.headRy - 10, -4, -spec.headRy - 20, -10, -spec.headRy - (spec.hornStyle === 'kudu' ? 28 : 20));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -spec.headRy * 0.7);
    ctx.bezierCurveTo(-4, -spec.headRy - 10, 4, -spec.headRy - 18, -2, -spec.headRy - (spec.hornStyle === 'kudu' ? 26 : 18));
    ctx.stroke();
  } else if (spec.hornStyle === 'oryx') {
    ctx.strokeStyle = '#2B2926';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, -spec.headRy * 0.6);
    ctx.lineTo(-16, -spec.headRy - 24);
    ctx.moveTo(2, -spec.headRy * 0.6);
    ctx.lineTo(-11, -spec.headRy - 26);
    ctx.stroke();
  } else if (spec.hornStyle === 'gazelle' || spec.hornStyle === 'goat') {
    ctx.strokeStyle = spec.hornStyle === 'goat' ? '#2A2520' : '#4E3F31';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-1, -spec.headRy * 0.75);
    ctx.quadraticCurveTo(-7, -spec.headRy - 8, -10, -spec.headRy - 14);
    ctx.stroke();
  } else if (spec.hornStyle === 'ibex') {
    ctx.strokeStyle = '#5B4938';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -spec.headRy * 0.7);
    ctx.quadraticCurveTo(-18, -spec.headRy - 16, -24, -4);
    ctx.stroke();
  } else if (spec.hornStyle === 'wildebeest' || spec.hornStyle === 'musk') {
    ctx.strokeStyle = '#332E29';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-1, -spec.headRy * 0.55);
    ctx.quadraticCurveTo(-10, -spec.headRy - 2, -6, -spec.headRy - 12);
    ctx.stroke();
  } else if (spec.hornStyle === 'reindeer') {
    ctx.strokeStyle = '#6E523A';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1, -spec.headRy * 0.7);
    ctx.lineTo(-8, -spec.headRy - 18);
    ctx.moveTo(-4, -spec.headRy - 9);
    ctx.lineTo(3, -spec.headRy - 15);
    ctx.moveTo(-6, -spec.headRy - 14);
    ctx.lineTo(-14, -spec.headRy - 16);
    ctx.stroke();
  } else if (spec.hornStyle === 'moose') {
    ctx.fillStyle = '#B89C74';
    ctx.strokeStyle = '#5B4429';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, -spec.headRy * 0.65);
    ctx.lineTo(-10, -spec.headRy - 18);
    ctx.lineTo(-4, -spec.headRy - 24);
    ctx.lineTo(2, -spec.headRy - 17);
    ctx.lineTo(6, -spec.headRy - 22);
    ctx.lineTo(8, -spec.headRy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.hornStyle === 'giraffe') {
    ctx.strokeStyle = '#6B421D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-3, -spec.headRy * 0.6);
    ctx.lineTo(-5, -spec.headRy - 7);
    ctx.moveTo(2, -spec.headRy * 0.6);
    ctx.lineTo(2, -spec.headRy - 7);
    ctx.stroke();
    ctx.fillStyle = '#3B2312';
    ctx.beginPath();
    ctx.arc(-5, -spec.headRy - 7, 1.8, 0, Math.PI * 2);
    ctx.arc(2, -spec.headRy - 7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ears
  if (!spec.elephantEars) {
    ctx.save();
    ctx.translate(headX - spec.headRx * 0.35, headY - spec.headRy * 0.68);
    ctx.rotate(-0.2 + earTwitch);
    ctx.fillStyle = spec.bodyDark;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 1.3;
    if (spec.earType === 'long' || spec.earType === 'floppy') {
      ctx.beginPath();
      ctx.ellipse(-1, -spec.earLen * 0.5, spec.earWidth, spec.earLen, spec.earType === 'floppy' ? -0.35 : -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0ACA0';
      ctx.beginPath();
      ctx.ellipse(-1, -spec.earLen * 0.45, spec.earWidth * 0.55, spec.earLen * 0.68, spec.earType === 'floppy' ? -0.35 : -0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.earType === 'pointy' || spec.earType === 'tufted') {
      ctx.beginPath();
      ctx.moveTo(-spec.earWidth, 2);
      ctx.lineTo(0, -spec.earLen);
      ctx.lineTo(spec.earWidth, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (spec.earType === 'tufted') {
        ctx.strokeStyle = '#1D1814';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -spec.earLen);
        ctx.lineTo(-2, -spec.earLen - 5);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, -spec.earLen * 0.25, spec.earWidth, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C99B8C';
      ctx.beginPath();
      ctx.arc(0, -spec.earLen * 0.25, spec.earWidth * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Head with realistic shading
  ctx.save();
  ctx.translate(headX, headY);
  ctx.fillStyle = makeFurGrad(ctx, 1, -2, spec.headRx * 1.1, spec.bodyLight, spec.bodyMid, spec.bodyDark);
  ctx.strokeStyle = spec.outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, spec.headRx, spec.headRy, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout / Muzzle
  ctx.fillStyle = spec.belly && spec.pattern !== 'panda' ? spec.belly : lightenHex(spec.bodyMid, 1.08);
  ctx.beginPath();
  ctx.ellipse(spec.headRx * 0.72 + spec.snoutLen * 0.35, spec.headRy * 0.14, Math.max(4, spec.snoutLen * 0.65 + 4), spec.snoutThick, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Nose tip
  const noseX = spec.headRx * 0.72 + spec.snoutLen * 0.92;
  ctx.fillStyle = '#241812';
  ctx.beginPath();
  ctx.ellipse(noseX, spec.headRy * 0.06, Math.max(1.8, spec.snoutThick * 0.34), Math.max(1.5, spec.snoutThick * 0.28), 0, 0, Math.PI * 2);
  ctx.fill();

  // Tusks (warthog / elephant)
  if (spec.hornStyle === 'tusks') {
    ctx.strokeStyle = '#FFF9EA';
    ctx.lineWidth = spec.trunk ? 3.8 : 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(spec.headRx * 0.65, spec.headRy * 0.38);
    ctx.quadraticCurveTo(spec.headRx + 11, spec.headRy * 0.3, spec.headRx + 13, spec.trunk ? 2 : -6);
    ctx.stroke();
  }

  // Rhino twin curved keratin horns
  if (spec.hornStyle === 'rhino') {
    ctx.fillStyle = '#EAE2CF';
    ctx.strokeStyle = '#4A433B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(spec.headRx * 0.65, -2);
    ctx.quadraticCurveTo(spec.headRx + 15, -13, spec.headRx + 8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(spec.headRx * 0.25, -4);
    ctx.lineTo(spec.headRx * 0.55, -13);
    ctx.lineTo(spec.headRx * 0.72, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Elephant swaying trunk
  if (spec.trunk) {
    const wave = Math.sin(elapsed * 3.0) * 4.2;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(spec.headRx * 0.72, 2);
    ctx.quadraticCurveTo(spec.headRx + 10, 6 + wave * 0.4, spec.headRx + 7, 22 + wave);
    ctx.stroke();
    ctx.strokeStyle = spec.bodyMid;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(spec.headRx * 0.72, 2);
    ctx.quadraticCurveTo(spec.headRx + 10, 6 + wave * 0.4, spec.headRx + 7, 22 + wave);
    ctx.stroke();
  }

  // Facial eye
  drawEye(ctx, spec.headRx * 0.24, -spec.headRy * 0.16, Math.max(1.8, spec.headRy * 0.22));
  ctx.restore();

  ctx.restore();
}

function drawBird(
  ctx: CanvasRenderingContext2D,
  kind: 'toucan' | 'ostrich' | 'snowy_owl' | 'penguin' | 'flamingo' | 'shoebill',
  elapsed: number,
  celebrating: boolean
): void {
  const flap = Math.sin(elapsed * (celebrating ? 10 : 3.2)) * 0.14;
  drawGroundedShadow(ctx, kind === 'ostrich' || kind === 'flamingo' ? 20 : 15, kind === 'ostrich' || kind === 'flamingo' ? 25 : 18);

  if (kind === 'flamingo') {
    const step = celebrating ? Math.sin(elapsed * 9) * 4 : 0;
    ctx.strokeStyle = '#E88DA1';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, 5);
    ctx.lineTo(-4 + step, 25);
    ctx.moveTo(3, 5);
    ctx.lineTo(3, 14);
    ctx.lineTo(8, 17);
    ctx.stroke();
    ctx.fillStyle = makeFurGrad(ctx, -2, 0, 15, '#FFCED8', '#F28DA6', '#C95A7A');
    ctx.strokeStyle = '#7D2E46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 13.5, 9.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Curved S-neck
    ctx.strokeStyle = '#F28DA6';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.bezierCurveTo(18, -10, 6, -24, 15, -31);
    ctx.stroke();
    ctx.fillStyle = '#F5A3B7';
    ctx.beginPath();
    ctx.ellipse(15, -31, 5.4, 4.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Iconic hooked pink-black beak
    ctx.fillStyle = '#FFE0E6';
    ctx.beginPath();
    ctx.moveTo(19, -32);
    ctx.quadraticCurveTo(25, -31, 24, -26);
    ctx.lineTo(19, -28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E1A1C';
    ctx.beginPath();
    ctx.moveTo(22.5, -29);
    ctx.lineTo(24.5, -25.5);
    ctx.lineTo(21, -26.5);
    ctx.closePath();
    ctx.fill();
    drawEye(ctx, 16, -32, 1.5, '#D9A526');
    return;
  }

  if (kind === 'shoebill') {
    const step = celebrating ? Math.sin(elapsed * 8) * 3 : 0;
    ctx.strokeStyle = '#525A61';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 7);
    ctx.lineTo(-4 + step, 23);
    ctx.moveTo(4, 7);
    ctx.lineTo(4 - step, 23);
    ctx.stroke();
    ctx.fillStyle = makeFurGrad(ctx, -1, 0, 16, '#9AA8B5', '#6C7A87', '#455059');
    ctx.strokeStyle = '#262D33';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-1, 1, 13.5, 11.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8998A6';
    ctx.beginPath();
    ctx.ellipse(2, -13, 8.8, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little crest feathers
    ctx.strokeStyle = '#455059';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -17);
    ctx.lineTo(-11, -22);
    ctx.moveTo(-4, -14);
    ctx.lineTo(-10, -17);
    ctx.stroke();
    // Huge clog-shaped bill!
    ctx.fillStyle = '#D9B98A';
    ctx.strokeStyle = '#594225';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(8, -17);
    ctx.quadraticCurveTo(25, -16, 26, -7);
    ctx.quadraticCurveTo(18, -3, 8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, 5.5, -14.5, 2.0, '#E8C43A');
    return;
  }

  if (kind === 'ostrich') {
    // Tall slender legs
    ctx.strokeStyle = '#D9B6A2';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const step = celebrating ? Math.sin(elapsed * 10) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-4 + step, 25);
    ctx.moveTo(3, 6);
    ctx.lineTo(3 - step, 25);
    ctx.stroke();
    // Dark plumed body
    ctx.fillStyle = makeFurGrad(ctx, -2, -2, 18, '#46423E', '#2B2825', '#171513');
    ctx.strokeStyle = '#171513';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail feathers
    ctx.fillStyle = '#F2EDE4';
    ctx.beginPath();
    ctx.ellipse(-18, -2, 7, 5.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Long pink neck
    ctx.strokeStyle = '#E0B2A2';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.quadraticCurveTo(15, -16, 13, -29);
    ctx.stroke();
    // Head + beak
    ctx.fillStyle = '#E8BEAF';
    ctx.beginPath();
    ctx.ellipse(14, -31, 6.2, 4.8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9966E';
    ctx.beginPath();
    ctx.moveTo(19, -32);
    ctx.lineTo(27, -30);
    ctx.lineTo(19, -28);
    ctx.closePath();
    ctx.fill();
    drawEye(ctx, 15.5, -31.8, 1.8, '#2C221C');
    return;
  }

  if (kind === 'penguin') {
    ctx.fillStyle = makeFurGrad(ctx, 0, -2, 17, '#3D4854', '#1F262E', '#0F1419');
    ctx.strokeStyle = '#0F1419';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 1, 11.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5F7FA';
    ctx.beginPath();
    ctx.ellipse(1, 3, 7.8, 11.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Flippers
    ctx.save();
    ctx.translate(-9, -2);
    ctx.rotate(0.25 + flap);
    ctx.fillStyle = '#1F262E';
    ctx.beginPath();
    ctx.ellipse(-2, 6, 3.6, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(9, -2);
    ctx.rotate(-0.25 - flap);
    ctx.fillStyle = '#1F262E';
    ctx.beginPath();
    ctx.ellipse(2, 6, 3.6, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Golden ear patch & beak
    ctx.fillStyle = '#F2B84B';
    ctx.beginPath();
    ctx.ellipse(-4, -9, 2.8, 3.8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(4, -9, 2.8, 3.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E07A2E';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, -7.5);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
    drawEye(ctx, -3, -10.5, 1.5, '#1F1B18');
    drawEye(ctx, 3, -10.5, 1.5, '#1F1B18');
    // Webbed feet
    ctx.fillStyle = '#E07A2E';
    ctx.beginPath();
    ctx.ellipse(-4.5, 16, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5, 16, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === 'snowy_owl') {
    ctx.fillStyle = makeFurGrad(ctx, 0, -2, 16, '#FFFFFF', '#ECF2F5', '#C8D3D9');
    ctx.strokeStyle = '#6B7880';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 12.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle dark feather flecks
    ctx.fillStyle = '#53616A';
    [[-5, 2], [4, 5], [-2, 8], [6, 1], [0, -1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // Head
    ctx.fillStyle = '#F7FAFC';
    ctx.beginPath();
    ctx.arc(0, -10, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, -3.5, -10, 2.4, '#E8A825');
    drawEye(ctx, 3.5, -10, 2.4, '#E8A825');
    ctx.fillStyle = '#2B2B2E';
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(-2, -5.5);
    ctx.lineTo(2, -5.5);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // Toucan
  ctx.fillStyle = makeFurGrad(ctx, -2, 0, 14, '#363638', '#1C1D1F', '#0F1012');
  ctx.strokeStyle = '#0F1012';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-2, 2, 11, 13.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Bright golden throat
  ctx.fillStyle = '#FFD24C';
  ctx.beginPath();
  ctx.ellipse(3, -1, 6.2, 7.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Iconic rainbow curved beak!
  const beakGrad = ctx.createLinearGradient(6, -12, 28, -5);
  beakGrad.addColorStop(0, '#FFE066');
  beakGrad.addColorStop(0.55, '#F27D24');
  beakGrad.addColorStop(1, '#2B1B12');
  ctx.fillStyle = beakGrad;
  ctx.strokeStyle = '#3B2313';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, -13);
  ctx.quadraticCurveTo(22, -16, 26, -6);
  ctx.quadraticCurveTo(15, -4, 4, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawEye(ctx, 2, -9.5, 2.0, '#4AB8D9');
}

function drawPrimate(
  ctx: CanvasRenderingContext2D,
  variant: 'capuchin' | 'chimpanzee' | 'gorilla' | 'sloth',
  elapsed: number,
  celebrating: boolean
): void {
  const scale = variant === 'gorilla' ? 1.24 : variant === 'chimpanzee' ? 1.05 : 0.92;
  const fur =
    variant === 'gorilla'
      ? ['#4A4F57', '#26292E', '#141619']
      : variant === 'chimpanzee'
      ? ['#4F3B2F', '#33251D', '#1B130F']
      : variant === 'sloth'
      ? ['#B09B82', '#826E59', '#574838']
      : ['#704E36', '#4A3323', '#2B1C12'];
  const faceColor = variant === 'gorilla' ? '#36393F' : variant === 'sloth' ? '#EDE2CF' : '#DFC3A3';
  const hop = celebrating ? Math.sin(elapsed * 9) * 3 : 0;

  ctx.save();
  ctx.scale(scale, scale);
  drawGroundedShadow(ctx, 18, 18);

  // Arms
  ctx.strokeStyle = fur[1];
  ctx.lineWidth = variant === 'gorilla' ? 8.5 : 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.quadraticCurveTo(-18, 4 - hop, -14, 15);
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(18, 4 + hop, 14, 15);
  ctx.stroke();

  // Body
  ctx.fillStyle = makeFurGrad(ctx, 0, 2, 16, fur[0], fur[1], fur[2]);
  ctx.strokeStyle = fur[2];
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, variant === 'gorilla' ? 16 : 12.5, variant === 'gorilla' ? 14 : 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gorilla silverback highlight
  if (variant === 'gorilla') {
    ctx.fillStyle = 'rgba(190, 200, 212, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = makeFurGrad(ctx, 0, -10, 12, fur[0], fur[1], fur[2]);
  ctx.beginPath();
  ctx.arc(0, -10, variant === 'gorilla' ? 10.5 : 9.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Round ears
  ctx.fillStyle = faceColor;
  ctx.beginPath();
  ctx.arc(-9.5, -10, 3.0, 0, Math.PI * 2);
  ctx.arc(9.5, -10, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive face mask
  ctx.fillStyle = faceColor;
  ctx.beginPath();
  ctx.ellipse(0, -8.8, variant === 'sloth' ? 7.6 : 6.8, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 'sloth') {
    ctx.fillStyle = '#524031';
    ctx.beginPath();
    ctx.ellipse(-3.5, -9.8, 2.8, 2.0, -0.2, 0, Math.PI * 2);
    ctx.ellipse(3.5, -9.8, 2.8, 2.0, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEye(ctx, -3.2, -9.8, 1.5);
  drawEye(ctx, 3.2, -9.8, 1.5);
  ctx.fillStyle = '#241812';
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 2.4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMarine(ctx: CanvasRenderingContext2D, kind: 'seal' | 'walrus', elapsed: number): void {
  const sway = Math.sin(elapsed * 2.5) * 0.1;
  drawGroundedShadow(ctx, kind === 'walrus' ? 28 : 20, 14);
  ctx.save();
  ctx.fillStyle =
    kind === 'walrus'
      ? makeFurGrad(ctx, -2, -2, 26, '#A87D64', '#7D5844', '#52382B')
      : makeFurGrad(ctx, -2, -2, 18, '#B8C4CC', '#8B99A3', '#5C6973');
  ctx.strokeStyle = kind === 'walrus' ? '#3B251A' : '#3A464F';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-3, 2, kind === 'walrus' ? 24 : 18, kind === 'walrus' ? 14 : 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tail flipper
  ctx.save();
  ctx.translate(-22, 4);
  ctx.rotate(sway);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, -6);
  ctx.lineTo(-7, 2);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front flipper
  ctx.beginPath();
  ctx.ellipse(5, 11, 8, 3.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  const hx = kind === 'walrus' ? 17 : 13;
  ctx.beginPath();
  ctx.arc(hx, -2, kind === 'walrus' ? 10 : 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (kind === 'walrus') {
    // Ivory tusks!
    ctx.strokeStyle = '#FFF7E6';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx + 3, 4);
    ctx.lineTo(hx + 4, 15);
    ctx.moveTo(hx + 7, 4);
    ctx.lineTo(hx + 8, 15);
    ctx.stroke();
    // Whiskered mustache pad
    ctx.fillStyle = '#C9A48C';
    ctx.beginPath();
    ctx.ellipse(hx + 5, 2, 5.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEye(ctx, hx + 2, -4.5, 1.8, '#261C16');
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(hx + 7.5, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMeerkatMini(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  elapsed: number,
  offset: number
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(elapsed * 3.2 + offset) * 1.1);
  ctx.scale(scale, scale);

  drawGroundedShadow(ctx, 9, 15);

  // Tail
  ctx.strokeStyle = '#B88D5B';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.quadraticCurveTo(-14, 10, -13, 3);
  ctx.stroke();

  // Body
  ctx.fillStyle = makeFurGrad(ctx, 0, 4, 11, '#F2D8B3', '#CFA570', '#8F683C');
  ctx.strokeStyle = '#52341A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 6, 7.6, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle dorsal stripes
  ctx.strokeStyle = 'rgba(72, 42, 20, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, 5);
  ctx.lineTo(5, 5);
  ctx.moveTo(-5, 9);
  ctx.lineTo(5, 9);
  ctx.stroke();

  // Head
  ctx.fillStyle = makeFurGrad(ctx, 0, -6, 8, '#F8E6C8', '#DFBA88', '#9D7344');
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 7.4, 6.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#3B2313';
  ctx.beginPath();
  ctx.ellipse(-6.8, -8, 2.3, 2.8, -0.2, 0, Math.PI * 2);
  ctx.ellipse(6.8, -8, 2.3, 2.8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Bandit eye patches + realistic eyes
  ctx.fillStyle = '#3B2313';
  ctx.beginPath();
  ctx.ellipse(-2.9, -6.8, 2.7, 1.9, 0.15, 0, Math.PI * 2);
  ctx.ellipse(2.9, -6.8, 2.7, 1.9, -0.15, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, -2.8, -6.8, 1.2, '#2B180C');
  drawEye(ctx, 2.8, -6.8, 1.2, '#2B180C');

  ctx.fillStyle = '#24140B';
  ctx.beginPath();
  ctx.ellipse(0, -3.5, 1.7, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRescueAnimal(
  ctx: CanvasRenderingContext2D,
  kind: AnimalKind,
  elapsed: number,
  celebrating: boolean
): void {
  const hop = celebrating ? Math.abs(Math.sin(elapsed * 8.5)) * 10 : Math.sin(elapsed * 2.4) * 1.3;
  ctx.save();
  ctx.translate(0, -hop);

  // Special non-quadruped silhouettes
  if (kind === 'meerkat_family') {
    drawMeerkatMini(ctx, -12, 4, 0.74, elapsed, 0.4);
    drawMeerkatMini(ctx, 11, 5, 0.7, elapsed, 1.8);
    drawMeerkatMini(ctx, 0, -4, 0.94, elapsed, 0);
    ctx.restore();
    return;
  }
  if (
    kind === 'toucan' ||
    kind === 'ostrich' ||
    kind === 'snowy_owl' ||
    kind === 'penguin' ||
    kind === 'flamingo' ||
    kind === 'shoebill'
  ) {
    drawBird(ctx, kind, elapsed, celebrating);
    ctx.restore();
    return;
  }
  if (kind === 'capuchin' || kind === 'chimpanzee' || kind === 'gorilla' || kind === 'sloth') {
    drawPrimate(ctx, kind, elapsed, celebrating);
    ctx.restore();
    return;
  }
  if (kind === 'seal' || kind === 'walrus') {
    drawMarine(ctx, kind, elapsed);
    ctx.restore();
    return;
  }

  if (kind === 'crab') {
    drawGroundedShadow(ctx, 16, 12);
    ctx.strokeStyle = '#6E1E12';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    [-1, 1].forEach((s) => {
      [0, 1, 2].forEach((i) => {
        const y = -2 + i * 4.5;
        ctx.beginPath();
        ctx.moveTo(s * 10, y);
        ctx.lineTo(s * 20, y - 3 + i * 2);
        ctx.lineTo(s * 22, y + 6 + i);
        ctx.stroke();
      });
      // Claws
      ctx.fillStyle = '#E04D2E';
      ctx.beginPath();
      ctx.ellipse(s * 16, -9, 6.5, 4.5, s * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = makeFurGrad(ctx, 0, -2, 16, '#FF7852', '#D94326', '#8A2112');
    ctx.strokeStyle = '#5E150B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, -5, -10, 2.0, '#1C1410');
    drawEye(ctx, 5, -10, 2.0, '#1C1410');
    ctx.restore();
    return;
  }
  if (kind === 'clownfish') {
    const wag = Math.sin(elapsed * 5) * 3;
    drawGroundedShadow(ctx, 14, 10);
    ctx.fillStyle = '#F26B24';
    ctx.strokeStyle = '#3B1807';
    ctx.lineWidth = 1.5;
    // Tail fin
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-24, -8 + wag * 0.4);
    ctx.lineTo(-24, 8 + wag * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // White stripes
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -9, 4.5, 18);
    ctx.fillRect(3, -9, 4, 18);
    ctx.strokeStyle = '#1E1410';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-7, -9, 4.5, 18);
    ctx.strokeRect(3, -9, 4, 18);
    drawEye(ctx, 10, -2.5, 2.1, '#1E1410');
    ctx.restore();
    return;
  }
  if (kind === 'sea_turtle_calf') {
    drawGroundedShadow(ctx, 17, 13);
    ctx.fillStyle = '#4A8C72';
    ctx.strokeStyle = '#1D3D30';
    ctx.lineWidth = 1.5;
    // Flippers
    ctx.beginPath();
    ctx.ellipse(7, -11, 10, 4.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7, 11, 10, 4.2, 0.5, 0, Math.PI * 2);
    ctx.ellipse(-9, -9, 6.5, 3.2, 0.4, 0, Math.PI * 2);
    ctx.ellipse(-9, 9, 6.5, 3.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.ellipse(17, 0, 6.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Shell
    ctx.fillStyle = makeFurGrad(ctx, -2, -2, 16, '#6AC49F', '#3A8066', '#1F4D3C');
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#A8E8C8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 8, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawEye(ctx, 19, -2.5, 1.5, '#1B2E26');
    drawEye(ctx, 19, 2.5, 1.5, '#1B2E26');
    ctx.restore();
    return;
  }
  if (kind === 'dolphin' || kind === 'narwhal' || kind === 'orca_calf' || kind === 'manatee') {
    const isOrca = kind === 'orca_calf';
    const isNarwhal = kind === 'narwhal';
    const isManatee = kind === 'manatee';
    drawGroundedShadow(ctx, 20, 12);
    const cLight = isOrca ? '#3A3E4A' : isNarwhal ? '#B5CBD8' : isManatee ? '#9BA1A3' : '#96C9E0';
    const cMid = isOrca ? '#191B22' : isNarwhal ? '#7B98AB' : isManatee ? '#6E7578' : '#5897B8';
    const cDark = isOrca ? '#0A0B0F' : isNarwhal ? '#465D6B' : isManatee ? '#484D4F' : '#2C5B75';
    // Tail fluke
    ctx.fillStyle = cMid;
    ctx.strokeStyle = cDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-27, -9);
    ctx.lineTo(-23, 0);
    ctx.lineTo(-27, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pectoral fins
    ctx.beginPath();
    ctx.ellipse(2, -11, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(2, 11, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.fillStyle = makeFurGrad(ctx, 0, -2, 22, cLight, cMid, cDark);
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, isManatee ? 11.5 : 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (isOrca) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(10, -4.5, 4.5, 2.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(10, 4.5, 4.5, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isNarwhal) {
      ctx.strokeStyle = '#EDE4CE';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
    } else if (!isManatee) {
      ctx.fillStyle = cMid;
      ctx.beginPath();
      ctx.ellipse(19, 0, 6.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawEye(ctx, 13, -4, 1.5, '#121820');
    drawEye(ctx, 13, 4, 1.5, '#121820');
    ctx.restore();
    return;
  }
  if (kind === 'manta_ray') {
    const flap = Math.sin(elapsed * 3.5) * 4;
    drawGroundedShadow(ctx, 22, 18);
    ctx.strokeStyle = '#182433';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-24, flap * 0.4, -30, 0);
    ctx.stroke();
    ctx.fillStyle = makeFurGrad(ctx, 0, -2, 24, '#566E8C', '#2B3E54', '#16202C');
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(4, -26, -12, -14 + flap * 0.4);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-12, 14 - flap * 0.4);
    ctx.quadraticCurveTo(4, 26, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D9ECF7';
    ctx.beginPath();
    ctx.ellipse(2, -7, 6, 3.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(2, 7, 6, 3.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    drawEye(ctx, 10, -5, 1.5, '#FFFFFF');
    drawEye(ctx, 10, 5, 1.5, '#FFFFFF');
    ctx.restore();
    return;
  }
  if (kind === 'puffin' || kind === 'crane' || kind === 'snow_crane' || kind === 'barn_owl' || kind === 'cave_owl') {
    drawGroundedShadow(ctx, 13, 14);
    const isOwl = kind === 'barn_owl' || kind === 'cave_owl';
    const isPuffin = kind === 'puffin';
    const bodyCol = kind === 'cave_owl' ? '#6D6F8F' : isOwl ? '#D9B98C' : isPuffin ? '#24262E' : '#F4F7F2';
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, isOwl ? 12 : 11, isOwl ? 14 : 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (isPuffin) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 5, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kind === 'crane' || kind === 'snow_crane') {
      ctx.fillStyle = '#D93B2B';
      ctx.beginPath();
      ctx.arc(0, -14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isOwl ? '#FFF8EE' : bodyCol;
    ctx.beginPath();
    ctx.arc(0, -10, isOwl ? 9.5 : 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isPuffin ? '#F26B24' : '#E8B84B';
    ctx.beginPath();
    ctx.moveTo(-2.5, -9);
    ctx.lineTo(2.5, -9);
    ctx.lineTo(0, isPuffin ? -2 : -5);
    ctx.closePath();
    ctx.fill();
    drawEye(ctx, -3.5, -11, 1.8, '#1A1410');
    drawEye(ctx, 3.5, -11, 1.8, '#1A1410');
    ctx.restore();
    return;
  }
  if (kind === 'bat_pup' || kind === 'sugar_glider') {
    const isBat = kind === 'bat_pup';
    const flap = Math.sin(elapsed * 6) * 3.5;
    drawGroundedShadow(ctx, 18, 12);
    ctx.fillStyle = isBat ? '#382E42' : '#9EB0BD';
    ctx.strokeStyle = '#1E1824';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-12, -2 + flap * 0.4, 11, 6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(12, -2 + flap * 0.4, 11, 6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isBat ? '#544563' : '#CED8E0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, -3, -3, 1.7, '#1A1410');
    drawEye(ctx, 3, -3, 1.7, '#1A1410');
    ctx.restore();
    return;
  }
  if (kind === 'giant_panda') {
    drawGroundedShadow(ctx, 20, 15);
    // Black limbs
    ctx.fillStyle = '#1D1E22';
    ctx.beginPath();
    ctx.ellipse(-11, 10, 6.5, 5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(11, 10, 6.5, 5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-12, -3, 6.2, 7, 0.3, 0, Math.PI * 2);
    ctx.ellipse(12, -3, 6.2, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // White round body
    ctx.fillStyle = '#F7F8F5';
    ctx.strokeStyle = '#24262B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears
    ctx.fillStyle = '#1D1E22';
    ctx.beginPath();
    ctx.arc(-8.5, -18, 4.8, 0, Math.PI * 2);
    ctx.arc(8.5, -18, 4.8, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#F7F8F5';
    ctx.beginPath();
    ctx.ellipse(0, -11, 12, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Eye patches
    ctx.fillStyle = '#1D1E22';
    ctx.beginPath();
    ctx.ellipse(-4.8, -11.5, 3.6, 2.8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(4.8, -11.5, 3.6, 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    drawEye(ctx, -4.6, -11.5, 1.4, '#FFFFFF');
    drawEye(ctx, 4.6, -11.5, 1.4, '#FFFFFF');
    ctx.fillStyle = '#1D1E22';
    ctx.beginPath();
    ctx.ellipse(0, -7, 2.8, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'tree_frog') {
    drawGroundedShadow(ctx, 14, 12);
    // Folded hind legs
    ctx.fillStyle = '#489E38';
    ctx.strokeStyle = '#1E4D16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-9, 7, 7, 4.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(9, 7, 7, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, 14, '#92E85B', '#58BA3D', '#2D7320');
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath();
    ctx.ellipse(0, 5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawEye(ctx, -5.5, -7, 3.0, '#E8422C');
    drawEye(ctx, 5.5, -7, 3.0, '#E8422C');
    ctx.restore();
    return;
  }

  if (kind === 'gecko' || kind === 'fire_salamander') {
    const isFire = kind === 'fire_salamander';
    drawGroundedShadow(ctx, 18, 10);
    ctx.strokeStyle = isFire ? '#1F1B1A' : '#A66C2B';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.quadraticCurveTo(-24, 5 + Math.sin(elapsed * 5) * 3, -31, -2);
    ctx.stroke();
    if (isFire) {
      ctx.strokeStyle = '#FF7E26';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Small splayed legs
    ctx.strokeStyle = isFire ? '#1F1B1A' : '#C98A3E';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-7, 5); ctx.lineTo(-10, 10);
    ctx.moveTo(7, 5); ctx.lineTo(10, 10);
    ctx.stroke();
    ctx.fillStyle = isFire
      ? makeFurGrad(ctx, 0, 0, 16, '#3B3533', '#211D1C', '#120F0E')
      : makeFurGrad(ctx, 0, 0, 16, '#F7D078', '#D99F45', '#9C6821');
    ctx.strokeStyle = isFire ? '#120F0E' : '#593A12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-1, 1, 15, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (isFire) {
      ctx.fillStyle = '#FF8C24';
      [[-8, -1, 2.8], [-1, 2, 3.0], [5, -1.5, 2.5]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.fillStyle = '#8F5819';
      [[-8, 0, 2.0], [-2, 1.5, 2.2], [4, -1, 1.8]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.fillStyle = isFire ? '#211D1C' : '#E0AA50';
    ctx.beginPath();
    ctx.ellipse(14, -1, 7.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, 15.5, -2.5, 1.7, isFire ? '#FFA826' : '#639E3B');
    ctx.restore();
    return;
  }

  if (kind === 'alligator' || kind === 'komodo_dragon') {
    const isKomodo = kind === 'komodo_dragon';
    drawGroundedShadow(ctx, 27, 12);
    const sway = Math.sin(elapsed * 3.8) * 3.5;
    // Heavy tapering reptile tail
    ctx.strokeStyle = isKomodo ? '#4A392E' : '#2D4D28';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-28, 3 + sway, -39, -1 + sway * 0.5);
    ctx.stroke();
    // Legs
    ctx.strokeStyle = isKomodo ? '#5C483A' : '#3C6134';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, 5); ctx.lineTo(-12, 12);
    ctx.moveTo(8, 5); ctx.lineTo(10, 12);
    ctx.stroke();
    // Armored back body
    ctx.fillStyle = isKomodo
      ? makeFurGrad(ctx, 0, 0, 22, '#9C826E', '#6E5847', '#423328')
      : makeFurGrad(ctx, 0, 0, 22, '#7AA362', '#4F753C', '#2B4220');
    ctx.strokeStyle = isKomodo ? '#291E17' : '#1E3016';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-2, 1, 20, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dorsal ridge scutes
    ctx.fillStyle = isKomodo ? '#382B22' : '#2B4520';
    for (let sx = -14; sx <= 10; sx += 6) {
      ctx.beginPath();
      ctx.moveTo(sx - 2.5, -6);
      ctx.lineTo(sx, -10.5);
      ctx.lineTo(sx + 2.5, -6);
      ctx.closePath();
      ctx.fill();
    }
    // Head + elongated jaws
    ctx.fillStyle = isKomodo ? '#6E5847' : '#4F753C';
    ctx.beginPath();
    ctx.ellipse(18, -1, isKomodo ? 10 : 12, isKomodo ? 6.5 : 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle teeth along mouth line
    ctx.strokeStyle = '#FFF9EB';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(27, 2);
    ctx.stroke();
    if (isKomodo) {
      // Forked tongue flick
      ctx.strokeStyle = '#E8422C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(27, 1);
      ctx.lineTo(34, 1 + Math.sin(elapsed * 7) * 1.5);
      ctx.stroke();
    }
    drawEye(ctx, 16, -3.5, 1.9, isKomodo ? '#F29A2E' : '#FFE04A');
    ctx.restore();
    return;
  }

  if (kind === 'desert_lizard') {
    drawGroundedShadow(ctx, 18, 10);
    ctx.strokeStyle = '#735728';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.quadraticCurveTo(-24, 6 + Math.sin(elapsed * 5) * 3, -30, -1);
    ctx.stroke();
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, 16, '#E8C578', '#C49A47', '#826128');
    ctx.strokeStyle = '#4A3614';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-2, 2, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(14, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEye(ctx, 15, -1.5, 1.5, '#D97B18');
    ctx.restore();
    return;
  }

  // Anatomically tailored quadruped dictionary for all remaining species
  const QUADS: Partial<Record<AnimalKind, QuadSpec>> = {
    // Savanne
    aardvark: {
      bodyLight: '#E3C3B1',
      bodyMid: '#C79F8A',
      bodyDark: '#8F6A57',
      outline: '#4D3428',
      legColor: '#A8816E',
      hoofColor: '#4A3327',
      rx: 17,
      ry: 11.5,
      legH: 9,
      legThick: 4.5,
      neckLen: 6,
      neckAngle: -0.2,
      headRx: 8.5,
      headRy: 6.2,
      snoutLen: 12,
      snoutThick: 3.4,
      earLen: 14,
      earWidth: 3.2,
      earType: 'long',
      tailType: 'long_sweep',
    },
    warthog: {
      bodyLight: '#AB805E',
      bodyMid: '#825B3D',
      bodyDark: '#573B25',
      outline: '#362113',
      legColor: '#6E4C32',
      hoofColor: '#241810',
      rx: 19,
      ry: 12,
      legH: 10,
      legThick: 4.4,
      neckLen: 4,
      neckAngle: -0.1,
      headRx: 10,
      headRy: 8.2,
      snoutLen: 8,
      snoutThick: 4.8,
      earLen: 6,
      earWidth: 2.5,
      earType: 'pointy',
      mane: '#332014',
      hornStyle: 'tusks',
      tailType: 'tuft',
    },
    impala: {
      bodyLight: '#E8A866',
      bodyMid: '#C9823C',
      bodyDark: '#8C5220',
      belly: '#F7EFE2',
      outline: '#4A2B11',
      legColor: '#C48140',
      hoofColor: '#231810',
      rx: 17,
      ry: 10,
      legH: 18,
      legThick: 3.2,
      neckLen: 15,
      neckAngle: -0.95,
      headRx: 7.2,
      headRy: 4.8,
      snoutLen: 6,
      snoutThick: 2.8,
      earLen: 8,
      earWidth: 2.4,
      earType: 'pointy',
      hornStyle: 'impala',
      tailType: 'short',
    },
    hyena: {
      bodyLight: '#CFAF82',
      bodyMid: '#A68356',
      bodyDark: '#6B5132',
      outline: '#382817',
      legColor: '#7D603D',
      hoofColor: '#2E2115',
      rx: 18,
      ry: 11.5,
      legH: 12,
      legThick: 4.2,
      neckLen: 9,
      neckAngle: -0.5,
      headRx: 8.8,
      headRy: 7,
      snoutLen: 7,
      snoutThick: 3.6,
      earLen: 6,
      earWidth: 3.4,
      earType: 'round',
      pattern: 'hyena',
      mane: '#4A3823',
      tailType: 'tuft',
    },
    zebra: {
      bodyLight: '#FFFFFF',
      bodyMid: '#F0ECE4',
      bodyDark: '#C9C3B8',
      outline: '#242220',
      legColor: '#E8E4DC',
      hoofColor: '#1E1C1A',
      rx: 20,
      ry: 12,
      legH: 17,
      legThick: 4.0,
      neckLen: 15,
      neckAngle: -0.78,
      headRx: 8.8,
      headRy: 5.8,
      snoutLen: 8,
      snoutThick: 3.8,
      earLen: 7,
      earWidth: 2.4,
      earType: 'pointy',
      pattern: 'zebra',
      mane: '#1E1C1A',
      tailType: 'tuft',
    },
    wildebeest: {
      bodyLight: '#7D756D',
      bodyMid: '#59534C',
      bodyDark: '#36322D',
      outline: '#1F1C19',
      legColor: '#4A453F',
      hoofColor: '#1D1A18',
      rx: 20,
      ry: 12.5,
      legH: 15,
      legThick: 4.1,
      neckLen: 10,
      neckAngle: -0.35,
      headRx: 9.5,
      headRy: 7,
      snoutLen: 7.5,
      snoutThick: 4.2,
      earLen: 6,
      earWidth: 2.3,
      earType: 'pointy',
      mane: '#24201C',
      hornStyle: 'wildebeest',
      tailType: 'tuft',
    },
    giraffe: {
      bodyLight: '#F7D274',
      bodyMid: '#E3B04B',
      bodyDark: '#B37E2A',
      belly: '#FFF2CF',
      outline: '#5E3D13',
      legColor: '#E3B04B',
      hoofColor: '#36230E',
      rx: 18,
      ry: 11.5,
      legH: 24,
      legThick: 3.5,
      neckLen: 30,
      neckAngle: -1.18,
      headRx: 7.8,
      headRy: 5.0,
      snoutLen: 7,
      snoutThick: 3.2,
      earLen: 7,
      earWidth: 2.4,
      earType: 'pointy',
      pattern: 'giraffe',
      hornStyle: 'giraffe',
      mane: '#7D491B',
      tailType: 'tuft',
    },
    rhino: {
      bodyLight: '#A8B1B8',
      bodyMid: '#7E8890',
      bodyDark: '#525A61',
      outline: '#2E3338',
      legColor: '#6C757C',
      hoofColor: '#33383D',
      rx: 25,
      ry: 16,
      legH: 11,
      legThick: 6.8,
      neckLen: 6,
      neckAngle: -0.1,
      headRx: 12,
      headRy: 9.2,
      snoutLen: 8,
      snoutThick: 5.5,
      earLen: 6,
      earWidth: 2.6,
      earType: 'pointy',
      hornStyle: 'rhino',
      tailType: 'tuft',
    },
    elephant: {
      bodyLight: '#A3ADB5',
      bodyMid: '#7B858E',
      bodyDark: '#515A61',
      outline: '#2D343A',
      legColor: '#6F7982',
      hoofColor: '#3B4247',
      rx: 27,
      ry: 18.5,
      legH: 15,
      legThick: 8.2,
      neckLen: 4,
      neckAngle: -0.05,
      headRx: 13.5,
      headRy: 12.2,
      snoutLen: 6,
      snoutThick: 5.0,
      earLen: 12,
      earWidth: 8,
      elephantEars: true,
      trunk: true,
      hornStyle: 'tusks',
      tailType: 'tuft',
    },
    // Jungle
    ocelot: {
      bodyLight: '#F2C97D',
      bodyMid: '#CF9A48',
      bodyDark: '#8A5E21',
      belly: '#FFF5E0',
      outline: '#36230E',
      legColor: '#C48F3F',
      hoofColor: '#5C3F19',
      rx: 17,
      ry: 9.5,
      legH: 11,
      legThick: 3.8,
      neckLen: 8,
      neckAngle: -0.45,
      headRx: 7.8,
      headRy: 6.2,
      snoutLen: 4.5,
      snoutThick: 2.8,
      earLen: 5.5,
      earWidth: 2.6,
      earType: 'round',
      pattern: 'rosette',
      tailType: 'ringed',
    },
    tapir: {
      bodyLight: '#4F4944',
      bodyMid: '#36322E',
      bodyDark: '#1E1B19',
      outline: '#12100F',
      legColor: '#2E2A27',
      hoofColor: '#171513',
      rx: 20,
      ry: 12.5,
      legH: 10,
      legThick: 5.2,
      neckLen: 6,
      neckAngle: -0.15,
      headRx: 9.2,
      headRy: 7.2,
      snoutLen: 8.5,
      snoutThick: 4.0,
      earLen: 5.5,
      earWidth: 2.8,
      earType: 'round',
      pattern: 'saddle_tapir',
      tailType: 'short',
    },
    anteater: {
      bodyLight: '#9C8D7E',
      bodyMid: '#6E6257',
      bodyDark: '#423932',
      outline: '#26211C',
      legColor: '#5C5248',
      hoofColor: '#2B241E',
      rx: 19,
      ry: 11.5,
      legH: 10,
      legThick: 4.5,
      neckLen: 7,
      neckAngle: -0.1,
      headRx: 8.2,
      headRy: 5.2,
      snoutLen: 15,
      snoutThick: 2.6,
      earLen: 4,
      earWidth: 2.2,
      earType: 'round',
      pattern: 'anteater',
      tailType: 'bushy',
    },
    jaguar_cub: {
      bodyLight: '#F5CB69',
      bodyMid: '#D99E34',
      bodyDark: '#946214',
      belly: '#FFF3D4',
      outline: '#362109',
      legColor: '#CF952D',
      hoofColor: '#6E4912',
      rx: 20,
      ry: 11.5,
      legH: 12,
      legThick: 4.8,
      neckLen: 8,
      neckAngle: -0.4,
      headRx: 9.2,
      headRy: 7.5,
      snoutLen: 5.2,
      snoutThick: 3.4,
      earLen: 5.5,
      earWidth: 3.0,
      earType: 'round',
      pattern: 'rosette',
      tailType: 'ringed',
    },
    tiger: {
      bodyLight: '#F5A54A',
      bodyMid: '#D97828',
      bodyDark: '#964A12',
      belly: '#FFF2E0',
      outline: '#381B08',
      legColor: '#D97828',
      hoofColor: '#75390D',
      rx: 22,
      ry: 12.5,
      legH: 13,
      legThick: 5.2,
      neckLen: 9,
      neckAngle: -0.35,
      headRx: 10,
      headRy: 8.2,
      snoutLen: 6,
      snoutThick: 3.8,
      earLen: 5.5,
      earWidth: 3.0,
      earType: 'round',
      pattern: 'tiger',
      tailType: 'ringed',
    },
    // Woestijn
    fennec_kit: {
      bodyLight: '#F7E0B8',
      bodyMid: '#E3C08C',
      bodyDark: '#B08A57',
      belly: '#FFF7E8',
      outline: '#5E4223',
      legColor: '#D9B580',
      hoofColor: '#8A673B',
      rx: 13,
      ry: 8.5,
      legH: 8,
      legThick: 3.0,
      neckLen: 6,
      neckAngle: -0.5,
      headRx: 7.5,
      headRy: 5.8,
      snoutLen: 5,
      snoutThick: 2.3,
      earLen: 15,
      earWidth: 4.5,
      earType: 'long',
      tailType: 'bushy',
    },
    jerboa: {
      bodyLight: '#F2D5A5',
      bodyMid: '#D4AC72',
      bodyDark: '#9E7846',
      belly: '#FFF5E6',
      outline: '#593F1E',
      legColor: '#CFA86E',
      hoofColor: '#8C6A3D',
      rx: 10.5,
      ry: 7.5,
      legH: 10,
      legThick: 2.4,
      neckLen: 3,
      neckAngle: -0.3,
      headRx: 6.4,
      headRy: 5.2,
      snoutLen: 3,
      snoutThick: 2.0,
      earLen: 11,
      earWidth: 3.2,
      earType: 'long',
      tailType: 'tuft',
    },
    caracal: {
      bodyLight: '#E3AE7E',
      bodyMid: '#BF7F4E',
      bodyDark: '#855029',
      belly: '#FAF0E4',
      outline: '#4A2811',
      legColor: '#B87948',
      hoofColor: '#693E1F',
      rx: 17,
      ry: 10,
      legH: 13,
      legThick: 3.8,
      neckLen: 8,
      neckAngle: -0.5,
      headRx: 7.8,
      headRy: 6.4,
      snoutLen: 4.6,
      snoutThick: 2.8,
      earLen: 9,
      earWidth: 2.8,
      earType: 'tufted',
      tailType: 'short',
    },
    kudu: {
      bodyLight: '#B89C7F',
      bodyMid: '#8F7358',
      bodyDark: '#5C4633',
      belly: '#EBE0D2',
      outline: '#36271B',
      legColor: '#8A6F55',
      hoofColor: '#2B2017',
      rx: 20,
      ry: 12,
      legH: 19,
      legThick: 3.6,
      neckLen: 16,
      neckAngle: -0.92,
      headRx: 7.8,
      headRy: 5.2,
      snoutLen: 7,
      snoutThick: 3.0,
      earLen: 9,
      earWidth: 3.0,
      earType: 'pointy',
      hornStyle: 'kudu',
      tailType: 'short',
    },
    gazelle: {
      bodyLight: '#E8BC84',
      bodyMid: '#C9965B',
      bodyDark: '#8F6433',
      belly: '#FFF7EC',
      outline: '#4D3215',
      legColor: '#C49056',
      hoofColor: '#291E13',
      rx: 16,
      ry: 9.5,
      legH: 17,
      legThick: 3.0,
      neckLen: 14,
      neckAngle: -0.9,
      headRx: 7.0,
      headRy: 4.8,
      snoutLen: 5.5,
      snoutThick: 2.6,
      earLen: 7.5,
      earWidth: 2.2,
      earType: 'pointy',
      hornStyle: 'gazelle',
      tailType: 'short',
    },
    oryx: {
      bodyLight: '#F0E8DA',
      bodyMid: '#D6C8B2',
      bodyDark: '#9E8D75',
      belly: '#FFFFFF',
      outline: '#3B3228',
      legColor: '#362E26',
      hoofColor: '#1F1B17',
      rx: 20,
      ry: 12,
      legH: 16,
      legThick: 3.8,
      neckLen: 13,
      neckAngle: -0.78,
      headRx: 8.2,
      headRy: 5.6,
      snoutLen: 7,
      snoutThick: 3.2,
      earLen: 7.5,
      earWidth: 2.4,
      earType: 'pointy',
      hornStyle: 'oryx',
      tailType: 'tuft',
    },
    dromedary: {
      bodyLight: '#E8C38A',
      bodyMid: '#C99B5E',
      bodyDark: '#8F6836',
      outline: '#4A3418',
      legColor: '#C49658',
      hoofColor: '#3B2A14',
      rx: 22,
      ry: 12.5,
      legH: 21,
      legThick: 4.0,
      neckLen: 20,
      neckAngle: -0.68,
      headRx: 8.5,
      headRy: 5.6,
      snoutLen: 8,
      snoutThick: 3.6,
      earLen: 4.5,
      earWidth: 2.2,
      earType: 'round',
      humps: 1,
      tailType: 'tuft',
    },
    camel: {
      bodyLight: '#E0B57E',
      bodyMid: '#BA8B52',
      bodyDark: '#7D582C',
      outline: '#402B13',
      legColor: '#B3834B',
      hoofColor: '#362411',
      rx: 23,
      ry: 13,
      legH: 19,
      legThick: 4.4,
      neckLen: 19,
      neckAngle: -0.64,
      headRx: 8.8,
      headRy: 5.8,
      snoutLen: 8,
      snoutThick: 3.8,
      earLen: 4.5,
      earWidth: 2.2,
      earType: 'round',
      humps: 2,
      tailType: 'tuft',
    },
    // Toendra
    arctic_hare: {
      bodyLight: '#FFFFFF',
      bodyMid: '#EDF3F7',
      bodyDark: '#C4D2DB',
      outline: '#6E7F8A',
      legColor: '#E1EBF2',
      hoofColor: '#B0C0CC',
      rx: 12.5,
      ry: 9,
      legH: 7,
      legThick: 3.4,
      neckLen: 3,
      neckAngle: -0.4,
      headRx: 6.5,
      headRy: 5.5,
      snoutLen: 3,
      snoutThick: 2.0,
      earLen: 13,
      earWidth: 2.8,
      earType: 'long',
      tailType: 'short',
    },
    arctic_fox: {
      bodyLight: '#FFFFFF',
      bodyMid: '#E6EFF5',
      bodyDark: '#BCCAD4',
      outline: '#5D6E7A',
      legColor: '#DCE6ED',
      hoofColor: '#8A9AA6',
      rx: 15,
      ry: 9,
      legH: 10,
      legThick: 3.4,
      neckLen: 6,
      neckAngle: -0.45,
      headRx: 7.5,
      headRy: 5.8,
      snoutLen: 6,
      snoutThick: 2.4,
      earLen: 6.5,
      earWidth: 3.0,
      earType: 'pointy',
      tailType: 'bushy',
    },
    wolverine: {
      bodyLight: '#6E4C38',
      bodyMid: '#4A3122',
      bodyDark: '#2B1B12',
      outline: '#1A0F0A',
      legColor: '#362217',
      hoofColor: '#1A0F0A',
      rx: 18,
      ry: 11,
      legH: 8,
      legThick: 4.8,
      neckLen: 5,
      neckAngle: -0.2,
      headRx: 8.2,
      headRy: 6.4,
      snoutLen: 5.5,
      snoutThick: 3.2,
      earLen: 4,
      earWidth: 2.4,
      earType: 'round',
      pattern: 'wolverine',
      tailType: 'bushy',
    },
    reindeer: {
      bodyLight: '#A88C74',
      bodyMid: '#826750',
      bodyDark: '#523E2E',
      belly: '#EDE4DA',
      outline: '#33251B',
      legColor: '#755B46',
      hoofColor: '#291E15',
      rx: 20,
      ry: 11.5,
      legH: 18,
      legThick: 3.6,
      neckLen: 14,
      neckAngle: -0.82,
      headRx: 8.2,
      headRy: 5.4,
      snoutLen: 7.5,
      snoutThick: 3.4,
      earLen: 6.5,
      earWidth: 2.4,
      earType: 'pointy',
      hornStyle: 'reindeer',
      tailType: 'short',
    },
    musk_ox: {
      bodyLight: '#695243',
      bodyMid: '#473428',
      bodyDark: '#261A13',
      outline: '#17100B',
      legColor: '#3B2B20',
      hoofColor: '#1C140E',
      rx: 23,
      ry: 15,
      legH: 9,
      legThick: 6.0,
      neckLen: 5,
      neckAngle: -0.15,
      headRx: 10,
      headRy: 8.2,
      snoutLen: 6.5,
      snoutThick: 4.5,
      earLen: 4.5,
      earWidth: 2.2,
      earType: 'round',
      hornStyle: 'musk',
      tailType: 'short',
    },
    polar_bear_cub: {
      bodyLight: '#FFFFFF',
      bodyMid: '#E9F1F6',
      bodyDark: '#C2D0DA',
      outline: '#5D6E7A',
      legColor: '#E1EBF2',
      hoofColor: '#7E8F9C',
      rx: 24,
      ry: 15,
      legH: 12,
      legThick: 6.8,
      neckLen: 7,
      neckAngle: -0.2,
      headRx: 10.5,
      headRy: 8.5,
      snoutLen: 7,
      snoutThick: 4.2,
      earLen: 4.8,
      earWidth: 2.8,
      earType: 'round',
      tailType: 'short',
    },
    // Bergen
    marmot: {
      bodyLight: '#C9A479',
      bodyMid: '#9E7B52',
      bodyDark: '#694F31',
      belly: '#EDE0C8',
      outline: '#382917',
      legColor: '#8A6B46',
      hoofColor: '#4A3823',
      rx: 14,
      ry: 9.5,
      legH: 6,
      legThick: 3.4,
      neckLen: 3,
      neckAngle: -0.25,
      headRx: 7.0,
      headRy: 5.8,
      snoutLen: 4.0,
      snoutThick: 2.5,
      earLen: 3.5,
      earWidth: 2.0,
      earType: 'round',
      tailType: 'bushy',
    },
    red_panda: {
      bodyLight: '#DE6E35',
      bodyMid: '#BA4E20',
      bodyDark: '#732D10',
      belly: '#2B1B14',
      outline: '#2E170C',
      legColor: '#2B1B14',
      hoofColor: '#1A100B',
      rx: 15,
      ry: 9.5,
      legH: 8,
      legThick: 3.8,
      neckLen: 5,
      neckAngle: -0.35,
      headRx: 7.5,
      headRy: 6.2,
      snoutLen: 4.5,
      snoutThick: 2.6,
      earLen: 5.5,
      earWidth: 2.8,
      earType: 'pointy',
      pattern: 'panda',
      tailType: 'ringed',
    },
    mountain_goat: {
      bodyLight: '#FFFFFF',
      bodyMid: '#EDEBE6',
      bodyDark: '#C4C0B6',
      outline: '#59554E',
      legColor: '#E0DDD5',
      hoofColor: '#2B2926',
      rx: 17,
      ry: 11,
      legH: 13,
      legThick: 3.8,
      neckLen: 10,
      neckAngle: -0.68,
      headRx: 7.6,
      headRy: 5.4,
      snoutLen: 6,
      snoutThick: 3.0,
      earLen: 5.5,
      earWidth: 2.2,
      earType: 'pointy',
      hornStyle: 'goat',
      pattern: 'bicolor_goat',
      tailType: 'short',
    },
    ibex: {
      bodyLight: '#C9B295',
      bodyMid: '#9E8568',
      bodyDark: '#69553E',
      outline: '#362A1D',
      legColor: '#8C7458',
      hoofColor: '#241C13',
      rx: 18,
      ry: 11,
      legH: 14,
      legThick: 3.8,
      neckLen: 11,
      neckAngle: -0.75,
      headRx: 7.8,
      headRy: 5.4,
      snoutLen: 6,
      snoutThick: 3.0,
      earLen: 6,
      earWidth: 2.2,
      earType: 'pointy',
      hornStyle: 'ibex',
      tailType: 'short',
    },
    snow_leopard: {
      bodyLight: '#EDEFF0',
      bodyMid: '#C8CFD4',
      bodyDark: '#8E969C',
      belly: '#FFFFFF',
      outline: '#383E42',
      legColor: '#BFC6CC',
      hoofColor: '#697278',
      rx: 20,
      ry: 11.5,
      legH: 11,
      legThick: 4.8,
      neckLen: 8,
      neckAngle: -0.35,
      headRx: 8.8,
      headRy: 7.0,
      snoutLen: 5.0,
      snoutThick: 3.2,
      earLen: 4.8,
      earWidth: 2.8,
      earType: 'round',
      pattern: 'snow_rosette',
      tailType: 'bushy',
    },
    lynx: {
      bodyLight: '#D9BD9C',
      bodyMid: '#B59472',
      bodyDark: '#7D6347',
      belly: '#F5EDE2',
      outline: '#3D2E1E',
      legColor: '#AB8B68',
      hoofColor: '#695138',
      rx: 17,
      ry: 10.5,
      legH: 13,
      legThick: 4.2,
      neckLen: 7,
      neckAngle: -0.45,
      headRx: 8.0,
      headRy: 6.5,
      snoutLen: 4.5,
      snoutThick: 2.8,
      earLen: 8.5,
      earWidth: 2.8,
      earType: 'tufted',
      pattern: 'hyena',
      tailType: 'short',
    },
    mountain_wolf: {
      bodyLight: '#B0B8BD',
      bodyMid: '#7F888F',
      bodyDark: '#4D5459',
      belly: '#E3E8EB',
      outline: '#24292E',
      legColor: '#768087',
      hoofColor: '#363C40',
      rx: 20,
      ry: 11,
      legH: 14,
      legThick: 3.9,
      neckLen: 10,
      neckAngle: -0.52,
      headRx: 8.6,
      headRy: 6.2,
      snoutLen: 8,
      snoutThick: 3.0,
      earLen: 7,
      earWidth: 2.8,
      earType: 'pointy',
      pattern: 'wolf',
      tailType: 'bushy',
    },
    moose: {
      bodyLight: '#7D5C43',
      bodyMid: '#593E2B',
      bodyDark: '#362317',
      outline: '#1E130B',
      legColor: '#6E5039',
      hoofColor: '#24170E',
      rx: 23,
      ry: 14,
      legH: 21,
      legThick: 4.5,
      neckLen: 14,
      neckAngle: -0.62,
      headRx: 10,
      headRy: 6.8,
      snoutLen: 10,
      snoutThick: 4.4,
      earLen: 7.5,
      earWidth: 2.8,
      earType: 'pointy',
      hornStyle: 'moose',
      tailType: 'short',
    },
    brown_bear: {
      bodyLight: '#A8734A',
      bodyMid: '#7D502F',
      bodyDark: '#4F3019',
      outline: '#2B180B',
      legColor: '#6E4527',
      hoofColor: '#331E0E',
      rx: 23,
      ry: 14.5,
      legH: 12,
      legThick: 6.4,
      neckLen: 6,
      neckAngle: -0.2,
      headRx: 10.2,
      headRy: 8.2,
      snoutLen: 7,
      snoutThick: 4.0,
      earLen: 4.8,
      earWidth: 2.8,
      earType: 'round',
      tailType: 'short',
    },
    grizzly: {
      bodyLight: '#9C714E',
      bodyMid: '#6E4A2E',
      bodyDark: '#3E2816',
      outline: '#21140A',
      legColor: '#5C3C23',
      hoofColor: '#26170C',
      rx: 25,
      ry: 16,
      legH: 13,
      legThick: 7.2,
      neckLen: 6,
      neckAngle: -0.18,
      headRx: 11,
      headRy: 8.8,
      snoutLen: 7.5,
      snoutThick: 4.4,
      earLen: 5,
      earWidth: 3.0,
      earType: 'round',
      tailType: 'short',
    },
    // Moeras
    otter: {
      bodyLight: '#A88161',
      bodyMid: '#7D5B40',
      bodyDark: '#4D3624',
      belly: '#E3CCB3',
      outline: '#2E1E12',
      legColor: '#694A33',
      hoofColor: '#2B1D13',
      rx: 17,
      ry: 8.5,
      legH: 6,
      legThick: 3.6,
      neckLen: 5,
      neckAngle: -0.2,
      headRx: 7.4,
      headRy: 5.5,
      snoutLen: 4.5,
      snoutThick: 2.6,
      earLen: 3.2,
      earWidth: 1.9,
      earType: 'round',
      tailType: 'long_sweep',
    },
    beaver: {
      bodyLight: '#9C6B43',
      bodyMid: '#70492B',
      bodyDark: '#452C19',
      outline: '#26170C',
      legColor: '#593921',
      hoofColor: '#24160B',
      rx: 17,
      ry: 11.5,
      legH: 6,
      legThick: 4.0,
      neckLen: 3,
      neckAngle: -0.15,
      headRx: 7.8,
      headRy: 6.4,
      snoutLen: 4.2,
      snoutThick: 2.8,
      earLen: 3.2,
      earWidth: 1.8,
      earType: 'round',
      tailType: 'long_sweep',
    },
    capybara: {
      bodyLight: '#C99B6B',
      bodyMid: '#9E7349',
      bodyDark: '#6B4A2B',
      outline: '#382514',
      legColor: '#8A623C',
      hoofColor: '#362415',
      rx: 20,
      ry: 12.5,
      legH: 9,
      legThick: 4.8,
      neckLen: 4,
      neckAngle: -0.12,
      headRx: 9.2,
      headRy: 6.8,
      snoutLen: 7.2,
      snoutThick: 4.2,
      earLen: 3.8,
      earWidth: 2.1,
      earType: 'round',
      tailType: 'short',
    },
    swamp_deer: {
      bodyLight: '#C98A55',
      bodyMid: '#9E6538',
      bodyDark: '#694020',
      belly: '#EDE0CF',
      outline: '#382110',
      legColor: '#8A5630',
      hoofColor: '#24160C',
      rx: 19,
      ry: 11,
      legH: 18,
      legThick: 3.4,
      neckLen: 15,
      neckAngle: -0.88,
      headRx: 7.8,
      headRy: 5.0,
      snoutLen: 6.8,
      snoutThick: 2.9,
      earLen: 7.5,
      earWidth: 2.3,
      earType: 'pointy',
      hornStyle: 'reindeer',
      tailType: 'short',
    },
    water_buffalo: {
      bodyLight: '#61666B',
      bodyMid: '#40454A',
      bodyDark: '#24272B',
      outline: '#14161A',
      legColor: '#363A40',
      hoofColor: '#191B1F',
      rx: 23,
      ry: 14.5,
      legH: 12,
      legThick: 6.0,
      neckLen: 8,
      neckAngle: -0.22,
      headRx: 10.5,
      headRy: 7.8,
      snoutLen: 7.5,
      snoutThick: 4.8,
      earLen: 6,
      earWidth: 2.5,
      earType: 'pointy',
      hornStyle: 'wildebeest',
      tailType: 'tuft',
    },
    hippo: {
      bodyLight: '#9C8D96',
      bodyMid: '#73656E',
      bodyDark: '#4D4249',
      belly: '#C7A9AE',
      outline: '#2E262B',
      legColor: '#665861',
      hoofColor: '#332B30',
      rx: 26,
      ry: 16.5,
      legH: 10,
      legThick: 7.4,
      neckLen: 4,
      neckAngle: -0.05,
      headRx: 13,
      headRy: 10,
      snoutLen: 10,
      snoutThick: 7.2,
      earLen: 4,
      earWidth: 2.2,
      earType: 'round',
      hornStyle: 'tusks',
      tailType: 'short',
    },
    // Vulkaan
    armadillo: {
      bodyLight: '#C9B199',
      bodyMid: '#967F69',
      bodyDark: '#5E4E3E',
      outline: '#332920',
      legColor: '#7D6854',
      hoofColor: '#332920',
      rx: 15.5,
      ry: 10,
      legH: 6,
      legThick: 3.4,
      neckLen: 3,
      neckAngle: -0.1,
      headRx: 6.8,
      headRy: 4.6,
      snoutLen: 8,
      snoutThick: 2.3,
      earLen: 5.5,
      earWidth: 2.2,
      earType: 'pointy',
      pattern: 'zebra',
      tailType: 'long_sweep',
    },
    pangolin: {
      bodyLight: '#A8825E',
      bodyMid: '#7D5B3E',
      bodyDark: '#4F3724',
      outline: '#2B1D12',
      legColor: '#694C33',
      hoofColor: '#2B1D12',
      rx: 17,
      ry: 10.5,
      legH: 7,
      legThick: 4.0,
      neckLen: 4,
      neckAngle: -0.1,
      headRx: 6.8,
      headRy: 4.8,
      snoutLen: 9,
      snoutThick: 2.4,
      earLen: 3.2,
      earWidth: 1.8,
      earType: 'round',
      pattern: 'zebra',
      tailType: 'long_sweep',
    },
    honey_badger: {
      bodyLight: '#E8E4DC',
      bodyMid: '#2E2B2A',
      bodyDark: '#171514',
      outline: '#0F0E0D',
      legColor: '#1E1C1B',
      hoofColor: '#0F0E0D',
      rx: 18,
      ry: 10.5,
      legH: 8,
      legThick: 4.6,
      neckLen: 5,
      neckAngle: -0.18,
      headRx: 7.8,
      headRy: 5.8,
      snoutLen: 5.5,
      snoutThick: 3.0,
      earLen: 3.0,
      earWidth: 1.9,
      earType: 'round',
      pattern: 'wolverine',
      tailType: 'bushy',
    },
    wild_boar: {
      bodyLight: '#7A543E',
      bodyMid: '#543828',
      bodyDark: '#301E14',
      outline: '#1A100A',
      legColor: '#422B1E',
      hoofColor: '#1A100A',
      rx: 20,
      ry: 12.5,
      legH: 10,
      legThick: 4.8,
      neckLen: 4,
      neckAngle: -0.08,
      headRx: 10,
      headRy: 7.8,
      snoutLen: 8.5,
      snoutThick: 4.4,
      earLen: 5.5,
      earWidth: 2.5,
      earType: 'pointy',
      mane: '#21140D',
      hornStyle: 'tusks',
      tailType: 'tuft',
    },
    magma_ram: {
      bodyLight: '#6E554B',
      bodyMid: '#4A3831',
      bodyDark: '#291E1A',
      outline: '#17100D',
      legColor: '#3B2D27',
      hoofColor: '#17100D',
      rx: 19,
      ry: 11.5,
      legH: 14,
      legThick: 4.0,
      neckLen: 10,
      neckAngle: -0.68,
      headRx: 8.2,
      headRy: 5.8,
      snoutLen: 6,
      snoutThick: 3.2,
      earLen: 5.5,
      earWidth: 2.2,
      earType: 'pointy',
      hornStyle: 'ibex',
      tailType: 'short',
    },
    black_panther: {
      bodyLight: '#4A4852',
      bodyMid: '#24222A',
      bodyDark: '#121017',
      outline: '#0A080D',
      legColor: '#1F1D24',
      hoofColor: '#0A080D',
      rx: 21,
      ry: 11.5,
      legH: 12,
      legThick: 4.8,
      neckLen: 8,
      neckAngle: -0.35,
      headRx: 9.2,
      headRy: 7.2,
      snoutLen: 5.5,
      snoutThick: 3.4,
      earLen: 5.0,
      earWidth: 2.8,
      earType: 'round',
      pattern: 'snow_rosette',
      tailType: 'long_sweep',
    },
    lava_rhino: {
      bodyLight: '#6E5650',
      bodyMid: '#423330',
      bodyDark: '#241B19',
      outline: '#F26424',
      legColor: '#382B28',
      hoofColor: '#211816',
      rx: 26,
      ry: 16.5,
      legH: 12,
      legThick: 7.0,
      neckLen: 6,
      neckAngle: -0.1,
      headRx: 12.5,
      headRy: 9.6,
      snoutLen: 8.5,
      snoutThick: 5.8,
      earLen: 6,
      earWidth: 2.6,
      earType: 'pointy',
      hornStyle: 'rhino',
      tailType: 'tuft',
    },
    // Koraalkust
    sea_otter: {
      bodyLight: '#A8825E',
      bodyMid: '#7A593C',
      bodyDark: '#4D3520',
      outline: '#2E1E12',
      legColor: '#63452C',
      hoofColor: '#2E1E12',
      rx: 18,
      ry: 8.5,
      legH: 6,
      legThick: 3.8,
      neckLen: 5,
      neckAngle: -0.25,
      headRx: 7.6,
      headRy: 6.2,
      snoutLen: 4.5,
      snoutThick: 3.4,
      earLen: 3.4,
      earWidth: 2.4,
      earType: 'round',
      tailType: 'long_sweep',
    },
    // Bamboebos
    tanuki: {
      bodyLight: '#B08F6B',
      bodyMid: '#826345',
      bodyDark: '#4A3623',
      outline: '#2E2014',
      legColor: '#42301F',
      hoofColor: '#1E150D',
      rx: 15,
      ry: 10.5,
      legH: 8,
      legThick: 4.0,
      neckLen: 5,
      neckAngle: -0.35,
      headRx: 7.8,
      headRy: 6.2,
      snoutLen: 5.5,
      snoutThick: 3.2,
      earLen: 4.5,
      earWidth: 2.8,
      earType: 'round',
      tailType: 'bushy',
    },
    red_fox: {
      bodyLight: '#E88B4D',
      bodyMid: '#C9632A',
      bodyDark: '#873A12',
      outline: '#4A1F0A',
      legColor: '#3B261C',
      hoofColor: '#1F140F',
      rx: 17,
      ry: 9.5,
      legH: 11,
      legThick: 3.6,
      neckLen: 7,
      neckAngle: -0.5,
      headRx: 8.2,
      headRy: 6.0,
      snoutLen: 8,
      snoutThick: 3.0,
      earLen: 7.5,
      earWidth: 3.0,
      earType: 'pointy',
      tailType: 'bushy',
    },
    macaque: {
      bodyLight: '#C9A882',
      bodyMid: '#9E7D5A',
      bodyDark: '#694F35',
      outline: '#3B2B1C',
      legColor: '#876849',
      hoofColor: '#4A3828',
      rx: 14.5,
      ry: 10,
      legH: 9,
      legThick: 4.0,
      neckLen: 5,
      neckAngle: -0.5,
      headRx: 8.0,
      headRy: 7.2,
      snoutLen: 4.5,
      snoutThick: 3.2,
      earLen: 4.5,
      earWidth: 2.6,
      earType: 'round',
      tailType: 'short',
    },
    wild_sika: {
      bodyLight: '#C99B69',
      bodyMid: '#A37242',
      bodyDark: '#6E4826',
      outline: '#422B16',
      legColor: '#8F6438',
      hoofColor: '#2B1B0F',
      rx: 19,
      ry: 10.5,
      legH: 14,
      legThick: 3.6,
      neckLen: 11,
      neckAngle: -0.82,
      headRx: 7.8,
      headRy: 5.4,
      snoutLen: 6.5,
      snoutThick: 2.8,
      earLen: 6.5,
      earWidth: 2.5,
      earType: 'pointy',
      hornStyle: 'reindeer',
      pattern: 'rosette',
      tailType: 'short',
    },
    serow: {
      bodyLight: '#7E8278',
      bodyMid: '#565A52',
      bodyDark: '#333630',
      outline: '#1F211D',
      legColor: '#454842',
      hoofColor: '#1E201C',
      rx: 18,
      ry: 11,
      legH: 12,
      legThick: 4.2,
      neckLen: 8,
      neckAngle: -0.58,
      headRx: 8.0,
      headRy: 5.6,
      snoutLen: 6,
      snoutThick: 3.0,
      earLen: 7.0,
      earWidth: 2.6,
      earType: 'pointy',
      hornStyle: 'ibex',
      tailType: 'short',
    },
    clouded_leopard: {
      bodyLight: '#D9C398',
      bodyMid: '#B0986C',
      bodyDark: '#756241',
      outline: '#3D311E',
      legColor: '#9E875E',
      hoofColor: '#3D311E',
      rx: 20,
      ry: 11,
      legH: 11,
      legThick: 4.8,
      neckLen: 7,
      neckAngle: -0.35,
      headRx: 9.0,
      headRy: 7.0,
      snoutLen: 5.5,
      snoutThick: 3.4,
      earLen: 5.0,
      earWidth: 2.8,
      earType: 'round',
      pattern: 'snow_rosette',
      tailType: 'long_sweep',
    },
    golden_takins: {
      bodyLight: '#F2C96B',
      bodyMid: '#C9983A',
      bodyDark: '#87601B',
      outline: '#4D360E',
      legColor: '#A87C2A',
      hoofColor: '#3B2809',
      rx: 23,
      ry: 14.5,
      legH: 11,
      legThick: 5.8,
      neckLen: 7,
      neckAngle: -0.25,
      headRx: 10.5,
      headRy: 7.8,
      snoutLen: 7,
      snoutThick: 4.4,
      earLen: 6.0,
      earWidth: 2.6,
      earType: 'pointy',
      hornStyle: 'wildebeest',
      tailType: 'short',
    },
    // Nachtwoud
    raccoon: {
      bodyLight: '#A8A8AD',
      bodyMid: '#76767D',
      bodyDark: '#43434A',
      outline: '#222229',
      legColor: '#3B3B42',
      hoofColor: '#1B1B1F',
      rx: 15.5,
      ry: 10.5,
      legH: 8.5,
      legThick: 4.0,
      neckLen: 5,
      neckAngle: -0.3,
      headRx: 8.0,
      headRy: 6.4,
      snoutLen: 5.8,
      snoutThick: 3.0,
      earLen: 4.8,
      earWidth: 2.6,
      earType: 'pointy',
      tailType: 'ringed',
    },
    badger: {
      bodyLight: '#8E8F94',
      bodyMid: '#5A5B61',
      bodyDark: '#2C2D33',
      outline: '#16171A',
      legColor: '#292A30',
      hoofColor: '#121214',
      rx: 17.5,
      ry: 11,
      legH: 7.5,
      legThick: 4.6,
      neckLen: 4,
      neckAngle: -0.15,
      headRx: 8.2,
      headRy: 6.2,
      snoutLen: 6.5,
      snoutThick: 3.6,
      earLen: 3.5,
      earWidth: 2.2,
      earType: 'round',
      tailType: 'short',
    },
    civet: {
      bodyLight: '#B0A08A',
      bodyMid: '#7D6E5C',
      bodyDark: '#4A4035',
      outline: '#26201A',
      legColor: '#54483A',
      hoofColor: '#26201A',
      rx: 17,
      ry: 8.8,
      legH: 8.5,
      legThick: 3.6,
      neckLen: 6,
      neckAngle: -0.35,
      headRx: 7.6,
      headRy: 5.4,
      snoutLen: 6.5,
      snoutThick: 2.8,
      earLen: 4.8,
      earWidth: 2.4,
      earType: 'pointy',
      pattern: 'rosette',
      tailType: 'long_sweep',
    },
    night_stag: {
      bodyLight: '#616C8C',
      bodyMid: '#3C4663',
      bodyDark: '#1F263B',
      outline: '#A8B8FF',
      legColor: '#313952',
      hoofColor: '#181E2E',
      rx: 21,
      ry: 11.5,
      legH: 15.5,
      legThick: 4.0,
      neckLen: 12,
      neckAngle: -0.82,
      headRx: 8.5,
      headRy: 5.8,
      snoutLen: 7.2,
      snoutThick: 3.0,
      earLen: 6.8,
      earWidth: 2.6,
      earType: 'pointy',
      hornStyle: 'reindeer',
      tailType: 'short',
    },
    black_bear: {
      bodyLight: '#4A4A54',
      bodyMid: '#2B2B33',
      bodyDark: '#14141A',
      outline: '#0A0A0D',
      legColor: '#222229',
      hoofColor: '#0E0E12',
      rx: 23,
      ry: 15.5,
      legH: 12,
      legThick: 6.8,
      neckLen: 6,
      neckAngle: -0.25,
      headRx: 10.5,
      headRy: 8.6,
      snoutLen: 6.5,
      snoutThick: 4.4,
      earLen: 4.6,
      earWidth: 3.2,
      earType: 'round',
      tailType: 'short',
    },
    dire_wolf: {
      bodyLight: '#8591AD',
      bodyMid: '#525C75',
      bodyDark: '#2C3345',
      outline: '#161A26',
      legColor: '#454F66',
      hoofColor: '#1E2433',
      rx: 22,
      ry: 12,
      legH: 14,
      legThick: 4.8,
      neckLen: 9,
      neckAngle: -0.5,
      headRx: 9.5,
      headRy: 7.0,
      snoutLen: 8.5,
      snoutThick: 3.8,
      earLen: 7.2,
      earWidth: 3.0,
      earType: 'pointy',
      mane: '#2C3345',
      tailType: 'bushy',
    },
    moon_elk: {
      bodyLight: '#7E8BB5',
      bodyMid: '#4C567A',
      bodyDark: '#282E47',
      outline: '#DCE6FF',
      legColor: '#3C4563',
      hoofColor: '#1D2236',
      rx: 25,
      ry: 15,
      legH: 17,
      legThick: 4.8,
      neckLen: 12,
      neckAngle: -0.7,
      headRx: 10.2,
      headRy: 6.8,
      snoutLen: 8.5,
      snoutThick: 4.0,
      earLen: 7.8,
      earWidth: 3.0,
      earType: 'pointy',
      hornStyle: 'moose',
      tailType: 'short',
    },
    // Kristalgrot
    cave_salamander: {
      bodyLight: '#8ED9E6',
      bodyMid: '#4C91A8',
      bodyDark: '#234C5E',
      outline: '#162D38',
      legColor: '#366E82',
      hoofColor: '#193540',
      rx: 17,
      ry: 7.2,
      legH: 6,
      legThick: 3.0,
      neckLen: 5,
      neckAngle: -0.2,
      headRx: 7.2,
      headRy: 4.8,
      snoutLen: 5.5,
      snoutThick: 2.8,
      earLen: 3.2,
      earWidth: 2.0,
      earType: 'round',
      pattern: 'rosette',
      tailType: 'long_sweep',
    },
    crystal_frog: {
      bodyLight: '#A8F0FF',
      bodyMid: '#59B4D4',
      bodyDark: '#2C6A87',
      outline: '#193B4D',
      legColor: '#489AB8',
      hoofColor: '#235066',
      rx: 12.5,
      ry: 10.5,
      legH: 6.5,
      legThick: 3.4,
      neckLen: 2,
      neckAngle: -0.1,
      headRx: 7.5,
      headRy: 6.2,
      snoutLen: 3.0,
      snoutThick: 3.0,
      earLen: 2.0,
      earWidth: 1.6,
      earType: 'round',
      tailType: 'short',
    },
    rock_hyrax: {
      bodyLight: '#A89E96',
      bodyMid: '#786F6A',
      bodyDark: '#4A4440',
      outline: '#292421',
      legColor: '#59524E',
      hoofColor: '#2B2724',
      rx: 14.5,
      ry: 10.8,
      legH: 7.0,
      legThick: 3.8,
      neckLen: 3,
      neckAngle: -0.2,
      headRx: 7.5,
      headRy: 6.0,
      snoutLen: 4.2,
      snoutThick: 3.0,
      earLen: 3.5,
      earWidth: 2.4,
      earType: 'round',
      tailType: 'short',
    },
    ermine: {
      bodyLight: '#F5F7FA',
      bodyMid: '#DCE4F0',
      bodyDark: '#9BA8BD',
      outline: '#364154',
      legColor: '#CFD8E6',
      hoofColor: '#2B303D',
      rx: 16.5,
      ry: 6.8,
      legH: 6.8,
      legThick: 2.8,
      neckLen: 7,
      neckAngle: -0.45,
      headRx: 6.5,
      headRy: 4.8,
      snoutLen: 4.8,
      snoutThick: 2.4,
      earLen: 3.8,
      earWidth: 2.2,
      earType: 'round',
      tailType: 'long_sweep',
    },
    cave_fox: {
      bodyLight: '#B8B8D9',
      bodyMid: '#7B7EA8',
      bodyDark: '#45486E',
      outline: '#23253D',
      legColor: '#3E4161',
      hoofColor: '#1E1F33',
      rx: 17.5,
      ry: 9.6,
      legH: 11.5,
      legThick: 3.6,
      neckLen: 7,
      neckAngle: -0.5,
      headRx: 8.2,
      headRy: 6.0,
      snoutLen: 8,
      snoutThick: 3.0,
      earLen: 7.8,
      earWidth: 3.0,
      earType: 'pointy',
      tailType: 'bushy',
    },
    snow_marten: {
      bodyLight: '#E5E8F5',
      bodyMid: '#A5AEC9',
      bodyDark: '#626B8A',
      outline: '#2D3247',
      legColor: '#4F5775',
      hoofColor: '#1F2333',
      rx: 18,
      ry: 8.4,
      legH: 8.5,
      legThick: 3.6,
      neckLen: 6,
      neckAngle: -0.35,
      headRx: 7.5,
      headRy: 5.5,
      snoutLen: 5.2,
      snoutThick: 2.8,
      earLen: 4.6,
      earWidth: 2.4,
      earType: 'round',
      tailType: 'bushy',
    },
    crystal_lynx_cub: {
      bodyLight: '#C7F2FF',
      bodyMid: '#6E9CC7',
      bodyDark: '#365880',
      outline: '#1D324D',
      legColor: '#4E7AA6',
      hoofColor: '#253D57',
      rx: 19.5,
      ry: 11.2,
      legH: 12.5,
      legThick: 4.4,
      neckLen: 7,
      neckAngle: -0.4,
      headRx: 9.0,
      headRy: 7.2,
      snoutLen: 5.5,
      snoutThick: 3.2,
      earLen: 7.8,
      earWidth: 2.8,
      earType: 'pointy',
      pattern: 'snow_rosette',
      tailType: 'short',
    },
    cave_bear: {
      bodyLight: '#8E849C',
      bodyMid: '#595069',
      bodyDark: '#2E283B',
      outline: '#181421',
      legColor: '#433B52',
      hoofColor: '#1A1624',
      rx: 24,
      ry: 16,
      legH: 12.5,
      legThick: 7.0,
      neckLen: 6.5,
      neckAngle: -0.22,
      headRx: 10.8,
      headRy: 8.8,
      snoutLen: 6.8,
      snoutThick: 4.6,
      earLen: 4.8,
      earWidth: 3.2,
      earType: 'round',
      tailType: 'short',
    },
    crystal_stag: {
      bodyLight: '#B8E8FF',
      bodyMid: '#6886C9',
      bodyDark: '#34417D',
      outline: '#E8F9FF',
      legColor: '#4B63A6',
      hoofColor: '#1E2A52',
      rx: 24,
      ry: 14.5,
      legH: 17.5,
      legThick: 4.6,
      neckLen: 12.5,
      neckAngle: -0.78,
      headRx: 10.0,
      headRy: 6.6,
      snoutLen: 8.2,
      snoutThick: 3.6,
      earLen: 7.4,
      earWidth: 2.8,
      earType: 'pointy',
      hornStyle: 'reindeer',
      tailType: 'short',
    },
  };

  const spec = QUADS[kind] ?? QUADS.aardvark!;
  drawRealisticQuad(ctx, spec, elapsed, celebrating);
  ctx.restore();
}

// =========================================================================
// PLAYABLE HERO RENDERING (TOP-DOWN IN-GAME + PORTRAIT FOR UI)
// =========================================================================

export function drawHeroTopDown(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  outfit: OutfitId,
  weapon: WeaponDef,
  shield: ShieldDef,
  hasShield: boolean,
  walkPhase: number,
  tailWag: number,
  attackAnimTimer: number,
  attackSwingDir: number
): void {
  const stride = Math.sin(walkPhase) * 4.5;
  const wag = Math.sin(tailWag) * 0.25;

  // Soft layered contact shadow
  const isBig = heroId === 'polar_bear' || heroId === 'panda' || heroId === 'sea_turtle';
  const shGrad = ctx.createRadialGradient(-1, 5, 2, -1, 5, isBig ? 24 : 20);
  shGrad.addColorStop(0, 'rgba(20, 12, 6, 0.40)');
  shGrad.addColorStop(1, 'rgba(20, 12, 6, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(-1, 5, isBig ? 25 : 21, isBig ? 15 : 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft radial energy aura for exclusive Skinpunten & Hero skins
  if (
    outfit === 'shadow_aura' ||
    outfit === 'eclipse_cloak' ||
    outfit === 'neon_glow' ||
    outfit === 'sky_armor' ||
    outfit === 'emerald_spirit' ||
    outfit === 'jungle_crown' ||
    outfit === 'bamboo_monk' ||
    outfit === 'lava_king' ||
    outfit === 'magma_scales' ||
    outfit === 'golden_fur' ||
    outfit === 'star_king' ||
    outfit === 'cyber_hoodie' ||
    outfit === 'street_hoodie' ||
    outfit === 'frost_viking' ||
    outfit === 'reef_pirate' ||
    outfit === 'cloud_robe'
  ) {
    const auraR = isBig ? 30 : 26;
    const auraG = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
    if (outfit === 'shadow_aura' || outfit === 'eclipse_cloak') {
      auraG.addColorStop(0, 'rgba(155, 102, 255, 0.42)');
      auraG.addColorStop(0.6, 'rgba(84, 42, 160, 0.22)');
      auraG.addColorStop(1, 'rgba(40, 16, 80, 0)');
    } else if (outfit === 'neon_glow' || outfit === 'cyber_hoodie' || outfit === 'sky_armor' || outfit === 'frost_viking' || outfit === 'reef_pirate') {
      auraG.addColorStop(0, 'rgba(110, 245, 255, 0.48)');
      auraG.addColorStop(0.6, 'rgba(36, 178, 224, 0.24)');
      auraG.addColorStop(1, 'rgba(12, 80, 110, 0)');
    } else if (outfit === 'emerald_spirit' || outfit === 'jungle_crown' || outfit === 'bamboo_monk') {
      auraG.addColorStop(0, 'rgba(128, 255, 176, 0.42)');
      auraG.addColorStop(0.6, 'rgba(42, 170, 96, 0.22)');
      auraG.addColorStop(1, 'rgba(16, 80, 42, 0)');
    } else if (outfit === 'lava_king' || outfit === 'magma_scales' || outfit === 'street_hoodie') {
      auraG.addColorStop(0, 'rgba(255, 148, 48, 0.52)');
      auraG.addColorStop(0.6, 'rgba(220, 62, 18, 0.28)');
      auraG.addColorStop(1, 'rgba(80, 16, 6, 0)');
    } else if (outfit === 'star_king') {
      auraG.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
      auraG.addColorStop(0.6, 'rgba(99, 102, 241, 0.28)');
      auraG.addColorStop(1, 'rgba(30, 27, 75, 0)');
    } else if (outfit === 'cloud_robe') {
      auraG.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      auraG.addColorStop(0.6, 'rgba(125, 211, 252, 0.2)');
      auraG.addColorStop(1, 'rgba(14, 116, 144, 0)');
    } else {
      auraG.addColorStop(0, 'rgba(255, 234, 128, 0.44)');
      auraG.addColorStop(0.6, 'rgba(218, 162, 32, 0.20)');
      auraG.addColorStop(1, 'rgba(120, 82, 12, 0)');
    }
    ctx.fillStyle = auraG;
    ctx.beginPath();
    ctx.ellipse(0, 0, auraR, auraR * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional cape behind body
  if (
    outfit === 'red_cape' ||
    outfit === 'royal' ||
    outfit === 'swamp_cloak' ||
    outfit === 'shadow_aura' ||
    outfit === 'eclipse_cloak' ||
    outfit === 'emerald_spirit' ||
    outfit === 'jungle_crown' ||
    outfit === 'bamboo_monk' ||
    outfit === 'frost_viking' ||
    outfit === 'sky_armor' ||
    outfit === 'lava_king'
  ) {
    const flutter = Math.sin(tailWag * 1.4) * 3.2;
    const capeTop =
      outfit === 'royal'
        ? '#8D52BA'
        : outfit === 'swamp_cloak' || outfit === 'jungle_crown'
        ? '#4B7847'
        : outfit === 'shadow_aura' || outfit === 'eclipse_cloak'
        ? '#472B6B'
        : outfit === 'emerald_spirit'
        ? '#2CA864'
        : outfit === 'bamboo_monk'
        ? '#D4A037'
        : outfit === 'frost_viking'
        ? '#3B82A6'
        : outfit === 'sky_armor'
        ? '#38BDF8'
        : outfit === 'lava_king'
        ? '#592014'
        : '#DE4A36';
    const capeBot =
      outfit === 'royal'
        ? '#492266'
        : outfit === 'swamp_cloak' || outfit === 'jungle_crown'
        ? '#21381F'
        : outfit === 'shadow_aura' || outfit === 'eclipse_cloak'
        ? '#1A0E2B'
        : outfit === 'emerald_spirit'
        ? '#0E472A'
        : outfit === 'bamboo_monk'
        ? '#704E10'
        : outfit === 'frost_viking'
        ? '#13314A'
        : outfit === 'sky_armor'
        ? '#0C4A6E'
        : outfit === 'lava_king'
        ? '#1C0906'
        : '#8C1F14';
    const cg = ctx.createLinearGradient(4, 0, -28, flutter);
    cg.addColorStop(0, capeTop);
    cg.addColorStop(1, capeBot);
    ctx.fillStyle = cg;
    ctx.strokeStyle = outfit === 'royal' || outfit === 'lava_king' || outfit === 'bamboo_monk' || outfit === 'jungle_crown' ? '#FFD54F' : 'rgba(20,10,6,0.45)';
    ctx.lineWidth = outfit === 'royal' || outfit === 'lava_king' ? 1.5 : 1.0;
    ctx.beginPath();
    ctx.moveTo(4, -10.5);
    ctx.quadraticCurveTo(-12, -13 + flutter * 0.5, -28, -14.5 + flutter);
    ctx.quadraticCurveTo(-24, flutter, -26, 14.5 + flutter);
    ctx.quadraticCurveTo(-12, 13 + flutter * 0.5, 4, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle cloth fold lines for realism
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.quadraticCurveTo(-14, -5 + flutter * 0.5, -24, -6 + flutter * 0.85);
    ctx.moveTo(-2, 4);
    ctx.quadraticCurveTo(-14, 5 + flutter * 0.5, -23, 6 + flutter * 0.85);
    ctx.stroke();
  }

  // Ninja headband streamers
  if (outfit === 'ninja') {
    const flutter = Math.sin(tailWag * 1.6) * 4;
    ctx.strokeStyle = '#3B82C4';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -5);
    ctx.quadraticCurveTo(-8, -12 + flutter, -22, -7 - flutter);
    ctx.stroke();
  }

  // Hero-specific tail / wings
  if (heroId === 'eagle' || heroId === 'sky_griffin') {
    const flap = Math.sin(walkPhase * 0.6 + tailWag * 0.5) * 0.16;
    const wingCol =
      heroId === 'sky_griffin'
        ? '#E0F2FE'
        : outfit === 'golden_fur'
        ? '#C99824'
        : outfit === 'shadow_aura' || outfit === 'eclipse_cloak'
        ? '#2B1E3D'
        : outfit === 'neon_glow' || outfit === 'sky_armor'
        ? '#1D4ED8'
        : outfit === 'emerald_spirit' || outfit === 'jungle_crown'
        ? '#1E6E46'
        : outfit === 'lava_king' || outfit === 'magma_scales'
        ? '#2B1612'
        : '#5C3D24';
    const featherTip =
      heroId === 'sky_griffin'
        ? '#3B82F6'
        : outfit === 'sky_armor'
        ? '#BAE6FD'
        : outfit === 'golden_fur'
        ? '#FFF1A6'
        : '#362314';

    const drawWing = (sign: number) => {
      ctx.save();
      ctx.rotate(sign * flap);
      ctx.fillStyle = wingCol;
      ctx.strokeStyle = outfit === 'neon_glow' || outfit === 'sky_armor' ? '#67E8F9' : '#2B1B0F';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6, sign * 5);
      ctx.quadraticCurveTo(-8, sign * 29, -23, sign * 22);
      ctx.quadraticCurveTo(-13, sign * 11, -8, sign * 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Layered primary & secondary feather arcs
      ctx.strokeStyle = featherTip;
      ctx.lineWidth = 1.4;
      for (let f = 0; f < 3; f++) {
        ctx.beginPath();
        ctx.moveTo(1 - f * 5, sign * (10 + f * 3));
        ctx.quadraticCurveTo(-9 - f * 3.5, sign * (18 + f * 2), -17 - f * 1.8, sign * (18 + f * 1.2));
        ctx.stroke();
      }
      ctx.restore();
    };
    drawWing(-1);
    drawWing(1);

    ctx.fillStyle = outfit === 'lava_king' || outfit === 'magma_scales' ? '#FF8B3D' : heroId === 'sky_griffin' ? '#FDE047' : '#F2EDE4';
    ctx.strokeStyle = 'rgba(40,25,14,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-24, -7.5);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-24, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heroId === 'jaguar') {
    ctx.save();
    ctx.translate(-14, 0);
    ctx.rotate(wag * 1.15);
    ctx.strokeStyle = outfit === 'golden_fur' ? '#FFD54F' : outfit === 'shadow_aura' ? '#2A1D3B' : '#D99E34';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, 1.8, -16.5, 0);
    ctx.stroke();
    ctx.strokeStyle = '#2A1A0E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-16.5, 0);
    ctx.stroke();
    ctx.restore();
  } else if (heroId === 'fennec' || heroId === 'night_wolf' || heroId === 'crystal_lynx') {
    ctx.save();
    ctx.translate(-12, 0);
    ctx.rotate(wag * 1.3);
    ctx.strokeStyle = heroId === 'crystal_lynx' ? '#5E8AB5' : heroId === 'night_wolf' ? '#3C4663' : '#E8C58E';
    ctx.lineWidth = heroId === 'crystal_lynx' ? 4.8 : 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(heroId === 'crystal_lynx' ? -8.5 : -15, 0);
    ctx.stroke();
    ctx.strokeStyle = heroId === 'crystal_lynx' ? '#A8F0FF' : heroId === 'night_wolf' ? '#A8B8FF' : '#4A3219';
    ctx.lineWidth = heroId === 'crystal_lynx' ? 3.2 : 4.2;
    ctx.beginPath();
    ctx.moveTo(heroId === 'crystal_lynx' ? -5.5 : -10.5, 0);
    ctx.lineTo(heroId === 'crystal_lynx' ? -9.5 : -16.5, 0);
    ctx.stroke();
    ctx.restore();
  } else if (heroId === 'crocodile' || heroId === 'komodo') {
    ctx.save();
    ctx.translate(-14, 0);
    ctx.rotate(wag * 0.9);
    ctx.strokeStyle = heroId === 'crocodile' ? '#3A612E' : '#5C4435';
    ctx.lineWidth = heroId === 'crocodile' ? 6.2 : 5.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10, 2.5, -22, 0);
    ctx.stroke();
    ctx.strokeStyle = heroId === 'crocodile' ? '#243D1D' : '#36271E';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([3.5, 3.5]);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-19, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (heroId === 'meerkat') {
    ctx.save();
    ctx.translate(-12, 0);
    ctx.rotate(wag);
    ctx.strokeStyle = '#D9B17C';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-12.5, 0);
    ctx.stroke();
    ctx.strokeStyle = '#3B2313';
    ctx.beginPath();
    ctx.moveTo(-9.5, 0);
    ctx.lineTo(-14.5, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Paws / Flippers
  const pawColor =
    outfit === 'cyber_hoodie'
      ? '#22D3EE'
      : outfit === 'grey_hoodie' || outfit === 'street_hoodie'
      ? '#F27D24'
      : outfit === 'volcano_armor' || outfit === 'lava_king' || outfit === 'magma_scales'
      ? '#F26424'
      : outfit === 'samurai'
      ? '#A82620'
      : outfit === 'golden_fur' || outfit === 'bamboo_monk'
      ? '#FFE066'
      : outfit === 'neon_glow' || outfit === 'sky_armor'
      ? '#40E8FF'
      : outfit === 'frost_viking'
      ? '#7DD3FC'
      : outfit === 'reef_pirate'
      ? '#22D3EE'
      : outfit === 'emerald_spirit' || outfit === 'jungle_crown'
      ? '#6CE89D'
      : outfit === 'shadow_aura' || outfit === 'eclipse_cloak'
      ? '#6D4BA6'
      : heroId === 'polar_bear'
      ? '#E1EBF2'
      : heroId === 'panda'
      ? '#1E1F24'
      : heroId === 'sea_turtle'
      ? '#3F9689'
      : heroId === 'night_wolf'
      ? '#3C4663'
      : heroId === 'crystal_lynx'
      ? '#6B9CC7'
      : heroId === 'jaguar'
      ? '#CF952D'
      : heroId === 'fennec'
      ? '#D9B580'
      : heroId === 'crocodile'
      ? '#4A753A'
      : heroId === 'komodo'
      ? '#6E5544'
      : '#B88D5B';
  if (heroId === 'sea_turtle') {
    ctx.fillStyle = pawColor;
    ctx.strokeStyle = '#193D38';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(5 + stride * 0.6, -13, 9.5, 4.2, -0.45, 0, Math.PI * 2);
    ctx.ellipse(5 - stride * 0.6, 13, 9.5, 4.2, 0.45, 0, Math.PI * 2);
    ctx.ellipse(-9 - stride * 0.4, -10, 6.2, 3.2, 0.35, 0, Math.PI * 2);
    ctx.ellipse(-9 + stride * 0.4, 10, 6.2, 3.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (heroId !== 'eagle' && heroId !== 'sky_griffin') {
    ctx.fillStyle = pawColor;
    ctx.strokeStyle = 'rgba(22,12,6,0.45)';
    ctx.lineWidth = 0.9;
    const pr = heroId === 'polar_bear' || heroId === 'panda' ? 5.2 : 3.8;
    const paws: Array<[number, number, number]> = [
      [6 + stride, -10, pr],
      [6 - stride, 10, pr],
      [-6 - stride, -9, pr * 0.9],
      [-6 + stride, 9, pr * 0.9],
    ];
    for (const [px, py, rad] of paws) {
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Tiny front claw tips for realism
    ctx.strokeStyle = '#1E140E';
    ctx.lineWidth = 1.0;
    for (const [px, py] of [
      [6 + stride, -10],
      [6 - stride, 10],
    ]) {
      for (const dy of [-1.8, 0, 1.8]) {
        ctx.beginPath();
        ctx.moveTo(px + pr * 0.7, py + dy);
        ctx.lineTo(px + pr + 1.4, py + dy * 1.1);
        ctx.stroke();
      }
    }
  }

  // Body dimensions tailored per animal
  const rx = isBig ? 17.8 : heroId === 'jaguar' || heroId === 'night_wolf' ? 16 : 14.5;
  const ry = isBig ? 13 : heroId === 'jaguar' || heroId === 'night_wolf' ? 11 : 10;

  const DEFAULT_HOODIE_2D: Record<
    HeroId,
    { grad: [string, string, string]; outline: string; accent: string; highlight: string; back: string }
  > = {
    meerkat: { grad: ['#D47844', '#B35C2E', '#6B3417'], outline: '#4A220D', accent: '#FAD278', highlight: '#FFECC2', back: '#8F4620' },
    jaguar: { grad: ['#349463', '#216B45', '#103D25'], outline: '#0B2919', accent: '#F5C445', highlight: '#FFE8A1', back: '#195436' },
    fennec: { grad: ['#E88A4D', '#C96932', '#783B19'], outline: '#4F240D', accent: '#FEE090', highlight: '#FFF2CC', back: '#9E4F22' },
    polar_bear: { grad: ['#4E93CF', '#2D6EA8', '#173E63'], outline: '#0F2A45', accent: '#99EBFF', highlight: '#DCF8FF', back: '#215482' },
    eagle: { grad: ['#43659C', '#28436E', '#14233B'], outline: '#0C1626', accent: '#F5BE49', highlight: '#FFE4A3', back: '#1E3354' },
    crocodile: { grad: ['#448F80', '#2C665B', '#153832'], outline: '#0E2420', accent: '#B5E65E', highlight: '#E0F7B5', back: '#204D45' },
    komodo: { grad: ['#B84242', '#8F2828', '#521414'], outline: '#360B0B', accent: '#FF9238', highlight: '#FFD1AB', back: '#6E1D1D' },
    sea_turtle: { grad: ['#2EA2B8', '#197A8C', '#0D4652'], outline: '#082E36', accent: '#FFB36B', highlight: '#FFE1C2', back: '#125E6B' },
    panda: { grad: ['#569E68', '#3B7A4A', '#1F4729'], outline: '#132E1A', accent: '#F7EDD2', highlight: '#FFFBF0', back: '#2C5E38' },
    night_wolf: { grad: ['#555DA8', '#383E82', '#1C204A'], outline: '#121430', accent: '#B8C7FF', highlight: '#E3E9FF', back: '#2A2F63' },
    crystal_lynx: { grad: ['#4082CC', '#235FA3', '#123661'], outline: '#0A213D', accent: '#7EF2FF', highlight: '#D1FBFF', back: '#1B497D' },
    sky_griffin: { grad: ['#4685E0', '#2563C2', '#123873'], outline: '#0B234A', accent: '#FFD24D', highlight: '#FFF0B8', back: '#1C4B94' },
    eclipse_panther: { grad: ['#8247BD', '#5C2B8F', '#321452'], outline: '#200B36', accent: '#F472B6', highlight: '#FCD1E8', back: '#451F6E' },
    rudolph: { grad: ['#DC2626', '#B91C1C', '#7F1D1D'], outline: '#450A0A', accent: '#FDE047', highlight: '#FEF08A', back: '#991B1B' },
  };
  const defHud2 = DEFAULT_HOODIE_2D[heroId] ?? DEFAULT_HOODIE_2D.meerkat;

  if (outfit === 'default' || outfit === 'grey_hoodie' || outfit === 'cyber_hoodie') {
    const isCyber = outfit === 'cyber_hoodie';
    const isDefault = outfit === 'default';
    ctx.fillStyle = isCyber
      ? makeFurGrad(ctx, 0, -2, rx + 2, '#64748B', '#475569', '#252F3F')
      : isDefault
      ? makeFurGrad(ctx, 0, -2, rx + 2, defHud2.grad[0], defHud2.grad[1], defHud2.grad[2])
      : makeFurGrad(ctx, 0, -2, rx + 2, '#919AA6', '#6B7280', '#3E444F');
    ctx.strokeStyle = isCyber ? '#22D3EE' : isDefault ? defHud2.outline : '#2B3038';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.9, ry + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stitched fleece seams & bright accent piping
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx - 1.6, ry - 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = isCyber ? '#22D3EE' : isDefault ? defHud2.accent : '#F27D24';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-3, -ry + 1.5);
    ctx.lineTo(-3, ry - 1.5);
    ctx.stroke();
    ctx.strokeStyle = isCyber ? '#A5F3FC' : isDefault ? defHud2.highlight : '#FFB067';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-3.8, -ry + 2.5);
    ctx.lineTo(-3.8, ry - 2.5);
    ctx.stroke();
    if (heroId === 'sea_turtle') {
      // Turtle shell cutout sits neatly on back of hoodie
      ctx.fillStyle = '#2F6652';
      ctx.strokeStyle = isCyber ? '#22D3EE' : isDefault ? defHud2.accent : '#F27D24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2.5, 0, rx * 0.62, ry * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = isCyber ? '#334155' : isDefault ? defHud2.back : '#4B5563';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.62, 0, 6.4, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfit === 'safari') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx, '#7A945A', '#5D7343', '#3E4E2B');
    ctx.strokeStyle = '#2E3B1F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'ninja') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx, '#414957', '#2B303A', '#14171D');
    ctx.strokeStyle = '#14171D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'pirate') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 1, '#3F4B5E', '#252E3D', '#141922');
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.5, ry + 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Red sash
    ctx.strokeStyle = '#D93B2B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, -ry);
    ctx.lineTo(-4, ry);
    ctx.stroke();
  } else if (outfit === 'arctic_coat') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#5DA9D9', '#387CA8', '#1F4F70');
    ctx.strokeStyle = '#F2F8FC';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 1, ry + 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'samurai') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 1.5, '#C93A2B', '#8F2117', '#4D110B');
    ctx.strokeStyle = '#241414';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -ry + 2);
    ctx.lineTo(2, -ry + 2);
    ctx.moveTo(-6, ry - 2);
    ctx.lineTo(2, ry - 2);
    ctx.stroke();
  } else if (outfit === 'volcano_armor' || outfit === 'lava_king') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#59403A', '#362622', '#1C1311');
    ctx.strokeStyle = outfit === 'lava_king' ? '#FFD54F' : '#F26424';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = outfit === 'lava_king' ? '#FF7824' : '#FFA14A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -ry + 2);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, ry - 2);
    ctx.stroke();
  } else if (outfit === 'golden_fur') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#FFF29C', '#F2C13A', '#A87914');
    ctx.strokeStyle = '#6E4B0A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'shadow_aura') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#4F376E', '#2A1B3D', '#120B1C');
    ctx.strokeStyle = '#B894FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'neon_glow') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#244A59', '#122933', '#081217');
    ctx.strokeStyle = '#40E8FF';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#99F5FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-7, 5);
    ctx.stroke();
  } else if (outfit === 'emerald_spirit' || outfit === 'jungle_crown') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#8BF2AF', '#34A863', '#14522E');
    ctx.strokeStyle = outfit === 'jungle_crown' ? '#FDE047' : '#D4FFE0';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'street_hoodie') {
    ctx.fillStyle = makeFurGrad(ctx, 0, -1, rx + 2, '#6A717D', '#4F5663', '#2E333C');
    ctx.strokeStyle = '#FF8A1E';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -ry + 2);
    ctx.lineTo(-4, ry - 2);
    ctx.stroke();
    if (heroId === 'sea_turtle') {
      ctx.fillStyle = '#2F6652';
      ctx.strokeStyle = '#FF8A1E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-2.5, 0, rx * 0.62, ry * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (outfit === 'frost_viking') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#CFE8FA', '#6FA5CC', '#2C5373');
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 1, ry + 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'sky_armor') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#E0F2FE', '#60A5FA', '#1E3A8A');
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'reef_pirate') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#5EEAD4', '#0E7490', '#083344');
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.6, ry + 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'magma_scales') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#6E3524', '#3B1B15', '#1A0A08');
    ctx.strokeStyle = '#FF7A1A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-7, 5);
    ctx.stroke();
  } else if (outfit === 'bamboo_monk') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#FDE68A', '#CA8A04', '#713F12');
    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.6, ry + 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'eclipse_cloak') {
    ctx.fillStyle = makeFurGrad(ctx, 0, 0, rx + 2, '#6D28D9', '#2E1065', '#0F0521');
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-1, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Always wear a tailored, semi-realistic Dierenwacht Wachterspak (NEVER bare/naked!)
    const vestCols: [string, string, string] =
      outfit === 'red_cape'
        ? ['#944133', '#6B2F24', '#3D1812']
        : outfit === 'swamp_cloak'
        ? ['#4E7A4B', '#355733', '#1E331D']
        : outfit === 'royal'
        ? ['#7B4BB0', '#4F2C73', '#2B1540']
        : outfit === 'star_king'
        ? ['#444694', '#252659', '#121330']
        : outfit === 'cloud_robe'
        ? ['#69A2D9', '#3B6EA5', '#1E3F66']
        : ['#7E684C', '#5D4C37', '#382B1E']; // Classic warm ranger olive-brown tunic
    const trimCol =
      outfit === 'royal' || outfit === 'star_king' || outfit === 'cloud_robe'
        ? '#F5C451'
        : outfit === 'red_cape'
        ? '#F27D57'
        : '#D99B52';

    // Subtle species shoulder fur peeking at collar rim for natural semi-realism
    const furEdge =
      heroId === 'polar_bear' || heroId === 'panda'
        ? '#E6EDF2'
        : heroId === 'jaguar'
        ? '#D99E34'
        : heroId === 'crocodile'
        ? '#4F753C'
        : heroId === 'komodo'
        ? '#6E5847'
        : heroId === 'sea_turtle'
        ? '#34857C'
        : heroId === 'night_wolf'
        ? '#3D465E'
        : heroId === 'crystal_lynx'
        ? '#73A2CC'
        : heroId === 'sky_griffin'
        ? '#93C5FD'
        : heroId === 'eclipse_panther'
        ? '#3A245C'
        : heroId === 'rudolph'
        ? '#8C5530'
        : heroId === 'eagle'
        ? '#614126'
        : '#D9B17C';
    ctx.fillStyle = furEdge;
    ctx.beginPath();
    ctx.ellipse(rx * 0.14, 0, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();

    // Woven ranger vest / tunic body with soft cloth shading
    ctx.fillStyle = makeFurGrad(ctx, -1, -1.5, rx + 2, vestCols[0], vestCols[1], vestCols[2]);
    ctx.strokeStyle = '#24180F';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(-1.4, 0, rx * 0.98, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle stitched fabric seam outline
    ctx.strokeStyle = 'rgba(255,244,220,0.22)';
    ctx.lineWidth = 0.95;
    ctx.setLineDash([2.4, 2.2]);
    ctx.beginPath();
    ctx.ellipse(-1.4, 0, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rear leather belt & brass clasp
    ctx.strokeStyle = '#361E0F';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-6, -ry + 1.6);
    ctx.lineTo(-6, ry - 1.6);
    ctx.stroke();
    ctx.fillStyle = trimCol;
    ctx.fillRect(-7.6, -2.4, 3.4, 4.8);

    // Diagonal explorer cross-strap
    ctx.strokeStyle = '#4A2B15';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(4, -ry * 0.78);
    ctx.lineTo(-9, ry * 0.76);
    ctx.stroke();

    // Collar piping
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx * 0.34, 0, ry * 0.56, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();

    // Species back details peeking naturally cleanly over the tunic!
    if (heroId === 'sea_turtle') {
      ctx.fillStyle = makeFurGrad(ctx, -2.5, 0, rx * 0.65, '#4A9E7D', '#2D6B52', '#173B2D');
      ctx.strokeStyle = '#A8F0E4';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-2.5, 0, rx * 0.6, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const a of [0, 1, 2, 3, 4, 5]) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(-2.5 + Math.cos(ang) * rx * 0.32, Math.sin(ang) * ry * 0.34);
        ctx.lineTo(-2.5 + Math.cos(ang) * rx * 0.58, Math.sin(ang) * ry * 0.58);
        ctx.stroke();
      }
    } else if (heroId === 'crocodile' || heroId === 'komodo') {
      ctx.fillStyle = heroId === 'crocodile' ? '#2B4520' : '#382B22';
      ctx.strokeStyle = 'rgba(220,255,180,0.28)';
      ctx.lineWidth = 0.8;
      [-9, -4, 1].forEach((sx) => {
        ctx.beginPath();
        ctx.arc(sx, 0, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }

  // Universal tailored belt + buckle accent on special skins so EVERY outfit reads clearly clothed
  if (
    outfit !== 'grey_hoodie' &&
    outfit !== 'cyber_hoodie' &&
    outfit !== 'street_hoodie' &&
    outfit !== 'default' &&
    outfit !== 'red_cape' &&
    outfit !== 'swamp_cloak' &&
    outfit !== 'royal' &&
    outfit !== 'star_king' &&
    outfit !== 'cloud_robe' &&
    outfit !== 'pirate'
  ) {
    ctx.strokeStyle = '#241710';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-6, -ry + 1.8);
    ctx.lineTo(-6, ry - 1.8);
    ctx.stroke();
    ctx.fillStyle = outfit === 'neon_glow' || outfit === 'reef_pirate' ? '#38E4FF' : '#F5C451';
    ctx.fillRect(-7.4, -2.2, 3.0, 4.4);
  }

  // Directional soft rim highlight crescent along top-front torso
  ctx.strokeStyle = 'rgba(255, 248, 225, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-1, -1.2, rx - 1.4, ry - 1.6, 0, Math.PI * 1.08, Math.PI * 1.88);
  ctx.stroke();

  // Shield on left flank
  if (hasShield && shield.id !== 'none') {
    ctx.save();
    ctx.translate(4, -(ry + 2.5));
    ctx.fillStyle = shield.color;
    ctx.strokeStyle = shield.rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.2, 4.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Weapon in right paw
  if (weapon.length > 0) {
    ctx.save();
    ctx.translate(7, ry + 0.5);
    const swingOffset =
      attackAnimTimer > 0
        ? Math.sin((attackAnimTimer / 0.17) * Math.PI) * 1.45 * attackSwingDir
        : 0.35;
    ctx.rotate(swingOffset);
    // Detailed metallic shield-guarded hilt & bevel-shaded blade
    ctx.fillStyle = '#2B1D12';
    ctx.fillRect(-3.5, -1.8, 5, 3.6);
    ctx.fillStyle = weapon.hiltColor;
    ctx.strokeStyle = 'rgba(255,240,210,0.4)';
    ctx.lineWidth = 0.8;
    ctx.fillRect(0.8, -6.5, 4.0, 13);
    ctx.strokeRect(0.8, -6.5, 4.0, 13);
    const bg = ctx.createLinearGradient(0, -3.2, 0, 3.2);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.32, weapon.bladeColor);
    bg.addColorStop(1, '#2B2B30');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#261E18';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.2, -3.0);
    ctx.lineTo(weapon.length, -1.8);
    ctx.lineTo(weapon.length + 7.5, 0);
    ctx.lineTo(weapon.length, 1.8);
    ctx.lineTo(4.2, 3.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fuller highlight line down blade center
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(6.5, -0.5);
    ctx.lineTo(weapon.length + 1, -0.3);
    ctx.stroke();
    ctx.restore();
  }

  // Head tailored to hero + skin overrides
  const headColors =
    outfit === 'golden_fur'
      ? ['#FFF5B8', '#F2C13A', '#A87914']
      : outfit === 'shadow_aura'
      ? ['#5A407D', '#2D1D42', '#120B1C']
      : outfit === 'neon_glow'
      ? ['#2D5869', '#16313D', '#0A171D']
      : outfit === 'emerald_spirit'
      ? ['#A6F7C2', '#3AB56B', '#165931']
      : outfit === 'lava_king'
      ? ['#634038', '#331F1B', '#140C0A']
      : heroId === 'jaguar'
      ? ['#F7D47A', '#DE9F36', '#946214']
      : heroId === 'fennec'
      ? ['#FFF0D6', '#E8C594', '#B58D59']
      : heroId === 'polar_bear' || heroId === 'panda'
      ? ['#FFFFFF', '#EFF5F9', '#C0D0DB']
      : heroId === 'eagle'
      ? ['#FFFFFF', '#EDE8DD', '#C4BDB0']
      : heroId === 'crocodile'
      ? ['#7AA362', '#4F753C', '#2B4220']
      : heroId === 'komodo'
      ? ['#9C826E', '#6E5847', '#3D2F24']
      : heroId === 'sea_turtle'
      ? ['#66C2B5', '#34857C', '#184A45']
      : heroId === 'night_wolf'
      ? ['#6A7696', '#3D465E', '#1D2230']
      : heroId === 'crystal_lynx'
      ? ['#E0FAFF', '#73A2CC', '#33527A']
      : heroId === 'sky_griffin'
      ? ['#F0F9FF', '#93C5FD', '#2563EB']
      : heroId === 'eclipse_panther'
      ? ['#583B87', '#261D3A', '#110C1C']
      : heroId === 'rudolph'
      ? ['#B07246', '#8C5530', '#4A2B15']
      : ['#F8E3C0', '#DFBA88', '#996D3E'];

  const hx = heroId === 'polar_bear' || heroId === 'panda' || heroId === 'crocodile' || heroId === 'sea_turtle' ? 14 : 12;
  const hrx = heroId === 'crocodile' ? 14.5 : heroId === 'komodo' ? 11.5 : heroId === 'polar_bear' || heroId === 'panda' ? 11 : heroId === 'sea_turtle' ? 8.8 : 9.6;
  const hry = heroId === 'crocodile' ? 6.6 : heroId === 'polar_bear' || heroId === 'panda' ? 9.8 : heroId === 'sea_turtle' ? 7.2 : 8.2;

  ctx.fillStyle = makeFurGrad(ctx, hx, -1, hrx, headColors[0], headColors[1], headColors[2]);
  ctx.strokeStyle = heroId === 'polar_bear' ? '#6B7E8C' : heroId === 'crocodile' ? '#1E3016' : '#52341A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(hx, 0, hrx, hry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  if (heroId === 'fennec') {
    ctx.fillStyle = headColors[1];
    ctx.strokeStyle = '#6E4C26';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(7, -11, 5.2, 8.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(7, 11, 5.2, 8.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2B8A2';
    ctx.beginPath();
    ctx.ellipse(7.5, -11, 2.8, 5.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(7.5, 11, 2.8, 5.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'night_wolf' || heroId === 'crystal_lynx') {
    ctx.fillStyle = headColors[2];
    ctx.beginPath();
    ctx.moveTo(hx - 6, -hry + 1);
    ctx.lineTo(hx - 2, -hry - (heroId === 'crystal_lynx' ? 8 : 6));
    ctx.lineTo(hx + 2, -hry + 2);
    ctx.moveTo(hx - 6, hry - 1);
    ctx.lineTo(hx - 2, hry + (heroId === 'crystal_lynx' ? 8 : 6));
    ctx.lineTo(hx + 2, hry - 2);
    ctx.fill();
    // Soft inner ear cavity shading
    ctx.fillStyle = heroId === 'crystal_lynx' ? 'rgba(186,230,253,0.62)' : 'rgba(203,174,174,0.45)';
    ctx.beginPath();
    ctx.moveTo(hx - 4.5, -hry + 0.5);
    ctx.lineTo(hx - 2.2, -hry - (heroId === 'crystal_lynx' ? 5.2 : 3.8));
    ctx.lineTo(hx + 0.4, -hry + 1);
    ctx.moveTo(hx - 4.5, hry - 0.5);
    ctx.lineTo(hx - 2.2, hry + (heroId === 'crystal_lynx' ? 5.2 : 3.8));
    ctx.lineTo(hx + 0.4, hry - 1);
    ctx.fill();
    if (heroId === 'crystal_lynx') {
      // Iconic lynx black ear tufts
      ctx.fillStyle = '#182438';
      ctx.fillRect(hx - 3, -hry - 10, 2.2, 3.2);
      ctx.fillRect(hx - 3, hry + 7, 2.2, 3.2);
    }
  } else if (heroId !== 'eagle' && heroId !== 'crocodile' && heroId !== 'komodo' && heroId !== 'sea_turtle') {
    ctx.fillStyle = heroId === 'polar_bear' ? '#D6E2EA' : heroId === 'panda' || heroId === 'jaguar' ? '#241E1B' : '#3B2313';
    ctx.beginPath();
    ctx.arc(hx - 4, -hry + 0.4, 3.2, 0, Math.PI * 2);
    ctx.arc(hx - 4, hry - 0.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Warm subtle inner ear shading
    ctx.fillStyle = heroId === 'polar_bear' ? '#E2C8C8' : 'rgba(218,162,138,0.42)';
    ctx.beginPath();
    ctx.arc(hx - 3.6, -hry + 0.4, 1.6, 0, Math.PI * 2);
    ctx.arc(hx - 3.6, hry - 0.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Komodo flickering tongue
  if (heroId === 'komodo') {
    ctx.strokeStyle = '#E8422C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx + hrx - 1, 0);
    ctx.lineTo(hx + hrx + 7, Math.sin(tailWag * 2) * 2);
    ctx.stroke();
  }

  // Eagle golden hooked beak
  if (heroId === 'eagle') {
    ctx.fillStyle = '#F2B82E';
    ctx.strokeStyle = '#6E4B0A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(hx + 7, -3.5);
    ctx.lineTo(hx + 16, 0);
    ctx.lineTo(hx + 7, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Roedolf branching antlers, glowing red nose & golden jingle-bell collar
  if (heroId === 'rudolph') {
    // Festive red collar & tiny golden bells peeking around neck
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(hx - 6.5, 0, 7.6, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 0.7;
    for (const by of [-4.6, 0, 4.6]) {
      ctx.beginPath();
      ctx.arc(hx - 0.5 + (by === 0 ? 1.5 : 0), by, by === 0 ? 2.1 : 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Branching antlers sweeping gracefully sideways/back
    ctx.strokeStyle = '#6F4321';
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx - 1.5, s * (hry - 1.5));
      ctx.quadraticCurveTo(hx - 3.5, s * (hry + 8.5), hx - 1.0, s * (hry + 14.5));
      ctx.stroke();
      ctx.strokeStyle = '#D9A05B';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(hx - 2.6, s * (hry + 5.8));
      ctx.lineTo(hx + 3.0, s * (hry + 8.4));
      ctx.moveTo(hx - 2.3, s * (hry + 9.8));
      ctx.lineTo(hx - 6.8, s * (hry + 13.0));
      ctx.moveTo(hx - 1.2, s * (hry + 12.2));
      ctx.lineTo(hx + 3.2, s * (hry + 14.4));
      ctx.stroke();
      ctx.strokeStyle = '#6F4321';
    }

    // Bright glowing red nose + soft radial halo
    const ng = ctx.createRadialGradient(hx + hrx + 1.2, 0, 0.5, hx + hrx + 1.2, 0, 8.5);
    ng.addColorStop(0, 'rgba(255, 45, 45, 0.72)');
    ng.addColorStop(1, 'rgba(255, 45, 45, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(hx + hrx + 1.2, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FF1E27';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(hx + hrx + 1.2, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFC9C9';
    ctx.beginPath();
    ctx.arc(hx + hrx + 2.1, -1.0, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Species eye patches
  if (heroId === 'meerkat' || heroId === 'panda') {
    ctx.fillStyle = heroId === 'panda' ? '#1E1F24' : '#3B2313';
    ctx.beginPath();
    ctx.ellipse(hx + 2.5, -3.9, 3.6, 2.5, 0.25, 0, Math.PI * 2);
    ctx.ellipse(hx + 2.5, 3.9, 3.6, 2.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeIris =
    outfit === 'neon_glow'
      ? '#40E8FF'
      : outfit === 'lava_king'
      ? '#FF7824'
      : outfit === 'shadow_aura'
      ? '#C899FF'
      : outfit === 'emerald_spirit'
      ? '#8BF2AF'
      : heroId === 'eagle'
      ? '#E8A825'
      : heroId === 'jaguar'
      ? '#5E9E47'
      : heroId === 'crocodile'
      ? '#C8F03A'
      : heroId === 'komodo'
      ? '#F26424'
      : heroId === 'night_wolf'
      ? '#B5C4FF'
      : heroId === 'crystal_lynx'
      ? '#8BF2FF'
      : '#362112';
  drawEye(ctx, hx + (heroId === 'crocodile' ? -1 : 3.2), heroId === 'crocodile' ? -3.4 : -3.8, 1.7, eyeIris);
  drawEye(ctx, hx + (heroId === 'crocodile' ? -1 : 3.2), heroId === 'crocodile' ? 3.4 : 3.8, 1.7, eyeIris);

  // Subtle brow ridges + directional head rim highlight
  ctx.strokeStyle = heroId === 'polar_bear' ? 'rgba(90,115,135,0.48)' : 'rgba(30,18,10,0.48)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(hx + 2.2, -3.9, 2.6, Math.PI * 0.85, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx + 2.2, 3.9, 2.6, Math.PI * 0.55, Math.PI * 1.15);
  ctx.stroke();

  // Delicate whiskers on mammals
  if (
    heroId === 'meerkat' ||
    heroId === 'jaguar' ||
    heroId === 'fennec' ||
    heroId === 'night_wolf' ||
    heroId === 'crystal_lynx' ||
    heroId === 'eclipse_panther'
  ) {
    ctx.strokeStyle = 'rgba(255,248,235,0.58)';
    ctx.lineWidth = 0.85;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + hrx - 2.5, s * 2.4);
      ctx.lineTo(hx + hrx + 2.8, s * 6.4);
      ctx.moveTo(hx + hrx - 1.5, s * 3.1);
      ctx.lineTo(hx + hrx + 4.0, s * 5.2);
      ctx.stroke();
    }
  }

  // Soft sunlit rim on crown of head
  ctx.strokeStyle = 'rgba(255,250,235,0.34)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(hx, -0.6, hrx - 1.2, hry - 1.2, 0, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Outfit headgear custom-scaled to hero head radius (hrx / hry)
  const capR = Math.min(hrx, hry + 1.5);
  if (outfit === 'default' || outfit === 'grey_hoodie' || outfit === 'cyber_hoodie') {
    const isCyber = outfit === 'cyber_hoodie';
    const isDefault = outfit === 'default';
    ctx.strokeStyle = isCyber ? '#475569' : isDefault ? defHud2.grad[1] : '#6B7280';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(hx - 1.5, 0, capR - 0.3, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();
    ctx.strokeStyle = isCyber ? '#22D3EE' : isDefault ? defHud2.accent : '#F27D24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(hx - 1.5, 0, capR - 0.3, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = isCyber ? '#22D3EE' : isDefault ? defHud2.accent : '#F27D24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - 4, -hry * 0.6);
    ctx.lineTo(hx + 1, -hry * 0.85);
    ctx.moveTo(hx - 4, hry * 0.6);
    ctx.lineTo(hx + 1, hry * 0.85);
    ctx.stroke();
  } else if (outfit === 'safari') {
    ctx.fillStyle = '#E6D6AF';
    ctx.strokeStyle = '#5C4B32';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(hx - 1.5, 0, capR * 0.96, hry * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8F7A4D';
    ctx.beginPath();
    ctx.ellipse(hx - 1.5, 0, capR * 0.52, hry * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'pirate') {
    ctx.fillStyle = '#202633';
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx + 4, 0);
    ctx.lineTo(hx - 7, -hry * 1.15);
    ctx.lineTo(hx - 5, hry * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'arctic_coat') {
    ctx.strokeStyle = '#F2F8FC';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(hx - 2.2, 0, hry * 0.95, Math.PI * 0.52, Math.PI * 1.48);
    ctx.stroke();
  } else if (outfit === 'samurai') {
    ctx.fillStyle = '#8F2117';
    ctx.strokeStyle = '#241414';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx - 2, 0, capR * 0.82, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(hx + 3, -5);
    ctx.lineTo(hx + 6, 0);
    ctx.lineTo(hx + 3, 5);
    ctx.stroke();
  } else if (outfit === 'ninja') {
    ctx.fillStyle = '#3B82C4';
    ctx.fillRect(hx - 4, -hry - 0.3, 3.8, hry * 2 + 0.6);
  } else if (outfit === 'royal' || outfit === 'lava_king' || outfit === 'jungle_crown' || outfit === 'star_king') {
    ctx.fillStyle = outfit === 'lava_king' ? '#FF7824' : outfit === 'jungle_crown' ? '#4ADE80' : '#FFD54F';
    ctx.strokeStyle = outfit === 'lava_king' ? '#FFE066' : outfit === 'jungle_crown' ? '#14532D' : '#9A630F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx - 2.5, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit === 'lava_king' ? '#241410' : outfit === 'jungle_crown' ? '#FDE047' : '#C9422B';
    ctx.beginPath();
    ctx.arc(hx - 2.5, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'street_hoodie') {
    ctx.strokeStyle = '#737B87';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(hx - 1.5, 0, capR - 0.3, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();
    ctx.strokeStyle = '#FF7A26';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(hx - 1.5, 0, capR - 0.3, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
  } else if (outfit === 'frost_viking') {
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(hx - 2, 0, capR * 0.85, Math.PI * 0.55, Math.PI * 1.45);
    ctx.fill();
    ctx.stroke();
    // White Viking horns
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(hx - 2, -hry * 0.9);
    ctx.lineTo(hx + 2, -hry * 1.45);
    ctx.lineTo(hx - 6, -hry * 1.15);
    ctx.closePath();
    ctx.moveTo(hx - 2, hry * 0.9);
    ctx.lineTo(hx + 2, hry * 1.45);
    ctx.lineTo(hx - 6, hry * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (outfit === 'reef_pirate') {
    ctx.fillStyle = '#0F3D56';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx + 4, 0);
    ctx.lineTo(hx - 7, -hry * 1.12);
    ctx.lineTo(hx - 5, hry * 1.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Glossy wet nose + specular highlight dot
  if (heroId !== 'eagle' && heroId !== 'sky_griffin') {
    ctx.fillStyle = '#1D1009';
    ctx.beginPath();
    ctx.ellipse(hx + hrx - 0.6, 0, 2.5, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.ellipse(hx + hrx - 1.2, -0.7, 0.9, 0.55, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHeroPortrait(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  size: number = 64,
  outfit: OutfitId = 'default'
): void {
  const bgColors: Record<HeroId, string> = {
    meerkat: '#C99652',
    jaguar: '#3B6632',
    fennec: '#D49A4E',
    polar_bear: '#9BBBD0',
    eagle: '#6B7463',
    crocodile: '#445E37',
    komodo: '#6E3B2B',
    sea_turtle: '#2E7C8F',
    panda: '#567A4B',
    night_wolf: '#2C344D',
    crystal_lynx: '#353154',
    sky_griffin: '#2563EB',
    eclipse_panther: '#2E1065',
    rudolph: '#7F1D1D',
  };

  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);

  // Medallion backdrop tinted subtly by skin/outfit
  ctx.fillStyle =
    outfit === 'shadow_aura' || outfit === 'eclipse_cloak'
      ? '#241738'
      : outfit === 'neon_glow' || outfit === 'cyber_hoodie' || outfit === 'sky_armor' || outfit === 'reef_pirate'
      ? '#102C36'
      : outfit === 'frost_viking'
      ? '#1E3A5F'
      : outfit === 'lava_king' || outfit === 'magma_scales'
      ? '#4A1D12'
      : outfit === 'street_hoodie'
      ? '#4A2F1C'
      : outfit === 'golden_fur' || outfit === 'bamboo_monk'
      ? '#8F6B1A'
      : outfit === 'emerald_spirit' || outfit === 'jungle_crown'
      ? '#1A5434'
      : outfit === 'star_king'
      ? '#1E1B4B'
      : outfit === 'cloud_robe'
      ? '#0E7490'
      : bgColors[heroId];
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.clip();

  // ALWAYS render the clothed hero (Wachterspak or equipped outfit) in portraits — never naked!
  ctx.save();
  const sc = (size / 64) * 1.18;
  ctx.scale(sc, sc);
  ctx.rotate(-Math.PI * 0.36);
  ctx.translate(-2, 0);
  drawHeroTopDown(
    ctx,
    heroId,
    outfit,
    { id: 'claws', name: '', description: '', price: 0, damage: 1, reachBonus: 0, cooldownMult: 1, effect: 'none', bladeColor: '', hiltColor: '', slashColor: '', length: 0 },
    { id: 'none', name: '', description: '', price: 0, charges: 0, color: '', rimColor: '' },
    false,
    0.5,
    0.3,
    0,
    1
  );
  ctx.restore();
  ctx.restore();
}
