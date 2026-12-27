import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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

interface HeroPalette {
  fur: number;
  belly: number;
  dark: number;
  earInner: number;
  nose: number;
  eyeRing: number;
  tailTip: number;
  earScale: [number, number, number];
  snoutLen: number;
  bodyScale: [number, number, number];
  isBird?: boolean;
  isReptile?: boolean;
  hasShell?: boolean;
  iris?: number;
  hasWhiskers?: boolean;
}

const HERO_PALETTES: Record<HeroId, HeroPalette> = {
  meerkat: {
    fur: 0xc9965d,
    belly: 0xf1dec2,
    dark: 0x4b2f1a,
    earInner: 0x704a2b,
    nose: 0x1a120d,
    eyeRing: 0x2e1c11,
    tailTip: 0x2d1b10,
    earScale: [0.95, 0.72, 0.55],
    snoutLen: 1.0,
    bodyScale: [1, 1, 1],
    iris: 0x7a481e,
    hasWhiskers: true,
  },
  jaguar: {
    fur: 0xd99b38,
    belly: 0xf5e5c4,
    dark: 0x2b1d12,
    earInner: 0x6b4724,
    nose: 0x1a110e,
    eyeRing: 0x3b2615,
    tailTip: 0x24170f,
    earScale: [0.92, 0.85, 0.5],
    snoutLen: 0.9,
    bodyScale: [1.12, 1.02, 1.06],
    iris: 0x8cc63f,
    hasWhiskers: true,
  },
  fennec: {
    fur: 0xe6be8a,
    belly: 0xfff3de,
    dark: 0x8b5d34,
    earInner: 0xdca09a,
    nose: 0x1d130e,
    eyeRing: 0x6e4729,
    tailTip: 0x432a17,
    earScale: [1.15, 2.3, 0.45],
    snoutLen: 1.15,
    bodyScale: [0.92, 0.96, 0.92],
    iris: 0x5c3618,
    hasWhiskers: true,
  },
  polar_bear: {
    fur: 0xedf2f7,
    belly: 0xffffff,
    dark: 0xc5d2de,
    earInner: 0xdbe5ee,
    nose: 0x181b20,
    eyeRing: 0xc9d5df,
    tailTip: 0xffffff,
    earScale: [1.05, 0.95, 0.65],
    snoutLen: 1.05,
    bodyScale: [1.26, 1.1, 1.2],
    iris: 0x4a5568,
  },
  eagle: {
    fur: 0x5c3e26,
    belly: 0xf2eee8,
    dark: 0x312014,
    earInner: 0x5c3e26,
    nose: 0xf5a623,
    eyeRing: 0xf5b342,
    tailTip: 0xebe6df,
    earScale: [0.25, 0.25, 0.25],
    snoutLen: 1.25,
    bodyScale: [1.08, 1.04, 1.02],
    isBird: true,
    iris: 0xf5b342,
  },
  crocodile: {
    fur: 0x4f7841,
    belly: 0xb9cf9b,
    dark: 0x2c4724,
    earInner: 0x3c5c31,
    nose: 0x1d2b17,
    eyeRing: 0x314a28,
    tailTip: 0x253a1d,
    earScale: [0.35, 0.35, 0.4],
    snoutLen: 1.55,
    bodyScale: [1.18, 1.0, 1.12],
    isReptile: true,
    iris: 0xd4e82e,
  },
  komodo: {
    fur: 0x625a4c,
    belly: 0x9c927d,
    dark: 0x38322a,
    earInner: 0x4c4438,
    nose: 0x1f1c18,
    eyeRing: 0x473f33,
    tailTip: 0x2c261f,
    earScale: [0.3, 0.3, 0.35],
    snoutLen: 1.4,
    bodyScale: [1.18, 1.0, 1.14],
    isReptile: true,
    iris: 0xf57c20,
  },
  sea_turtle: {
    fur: 0x3f8f82,
    belly: 0xd9e8c8,
    dark: 0x1f594f,
    earInner: 0x2d7367,
    nose: 0x183d37,
    eyeRing: 0x266158,
    tailTip: 0x25695f,
    earScale: [0.3, 0.3, 0.3],
    snoutLen: 0.72,
    bodyScale: [1.22, 0.96, 1.24],
    hasShell: true,
    iris: 0x2d7d6e,
  },
  panda: {
    fur: 0xf4f4f2,
    belly: 0xffffff,
    dark: 0x1e2024,
    earInner: 0x1e2024,
    nose: 0x141518,
    eyeRing: 0x1e2024,
    tailTip: 0xf4f4f2,
    earScale: [1.15, 1.08, 0.6],
    snoutLen: 0.85,
    bodyScale: [1.26, 1.08, 1.22],
    iris: 0x3d2f23,
  },
  night_wolf: {
    fur: 0x475066,
    belly: 0xaab4cc,
    dark: 0x222736,
    earInner: 0x626c87,
    nose: 0x11131a,
    eyeRing: 0x283047,
    tailTip: 0x1e2230,
    earScale: [0.95, 1.6, 0.5],
    snoutLen: 1.25,
    bodyScale: [1.08, 1.05, 1.04],
    iris: 0x60a5fa,
    hasWhiskers: true,
  },
  crystal_lynx: {
    fur: 0x8cc8db,
    belly: 0xe3f6fc,
    dark: 0x2e647a,
    earInner: 0xbef0ff,
    nose: 0x1c3d4f,
    eyeRing: 0x3b7b94,
    tailTip: 0x1f495c,
    earScale: [0.85, 1.75, 0.45],
    snoutLen: 0.9,
    bodyScale: [1.06, 1.04, 1.02],
    iris: 0x38bdf8,
    hasWhiskers: true,
  },
  sky_griffin: {
    fur: 0xdbeafe,
    belly: 0xf8fafc,
    dark: 0x3b82f6,
    earInner: 0xfef3c7,
    nose: 0xf59e0b,
    eyeRing: 0x60a5fa,
    tailTip: 0xfbbf24,
    earScale: [1.05, 1.35, 0.48],
    snoutLen: 1.2,
    bodyScale: [1.14, 1.08, 1.08],
    isBird: true,
    iris: 0xfbbf24,
  },
  eclipse_panther: {
    fur: 0x261d3a,
    belly: 0x583b87,
    dark: 0x110c1c,
    earInner: 0xa855f7,
    nose: 0xc084fc,
    eyeRing: 0x7e22ce,
    tailTip: 0xf472b6,
    earScale: [0.95, 1.15, 0.48],
    snoutLen: 0.96,
    bodyScale: [1.12, 1.06, 1.05],
    iris: 0xe879f9,
    hasWhiskers: true,
  },
};

const BIOME_PEDESTAL: Record<MapId, { top: number; rim: number; glow: number; particle: number }> = {
  savanna: { top: 0xd9a85d, rim: 0x805528, glow: 0xffa64d, particle: 0xffe099 },
  jungle: { top: 0x3b7a44, rim: 0x224729, glow: 0x69db7c, particle: 0xb2f2bb },
  desert: { top: 0xe8be78, rim: 0x9c6e34, glow: 0xffbe55, particle: 0xffe8a3 },
  tundra: { top: 0xcbe5f5, rim: 0x5c84a3, glow: 0x74c0fc, particle: 0xe7f5ff },
  mountains: { top: 0x7c8791, rim: 0x424b54, glow: 0xa5d8ff, particle: 0xdee2e6 },
  swamp: { top: 0x4a6b48, rim: 0x283827, glow: 0x94d82d, particle: 0xc0eb75 },
  volcano: { top: 0x4a3430, rim: 0x291a18, glow: 0xff6b2b, particle: 0xffa94d },
  ocean: { top: 0x2f9aa8, rim: 0x185c6b, glow: 0x3bc9db, particle: 0xc5f6fa },
  bamboo: { top: 0x5f8f54, rim: 0x314d2c, glow: 0x8ce99a, particle: 0xd3f9d8 },
  nightwood: { top: 0x393c61, rim: 0x1d1f36, glow: 0x9775fa, particle: 0xd0bfff },
  crystal: { top: 0x478da8, rim: 0x1c475c, glow: 0x66d9e8, particle: 0xc5f6fa },
  sky_ruins: { top: 0x9ec5f0, rim: 0x3b598a, glow: 0xfde047, particle: 0xe0f2fe },
  shadow_citadel: { top: 0x3b2852, rim: 0x1a1026, glow: 0xc084fc, particle: 0xf0abfc },
};

function createFleeceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7f848c';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle heather grey knit fibers
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 108 + Math.floor(Math.random() * 52);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 1);
  }
  // Fine horizontal weave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.8, 1.8);
  return tex;
}

function createSurfaceBumpTexture(kind: 'fur' | 'scales' | 'feathers' | 'fleece'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  if (kind === 'scales') {
    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      const offset = (row % 2) * 10;
      for (let col = -1; col < 14; col++) {
        const x = col * 20 + offset;
        const g = ctx.createRadialGradient(x + 10, y + 6, 1, x + 10, y + 8, 10);
        g.addColorStop(0, '#d8d8d8');
        g.addColorStop(0.7, '#999999');
        g.addColorStop(1, '#323232');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + 10, y + 8, 10, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'feathers') {
    for (let row = 0; row < 14; row++) {
      const y = row * 19;
      const offset = (row % 2) * 14;
      for (let col = -1; col < 11; col++) {
        const x = col * 28 + offset;
        const g = ctx.createLinearGradient(x, y, x, y + 20);
        g.addColorStop(0, '#dcdcdc');
        g.addColorStop(1, '#3a3a3a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + 14, y + 10, 14, 12, 0, 0, Math.PI);
        ctx.fill();
      }
    }
  } else if (kind === 'fleece') {
    for (let i = 0; i < 4800; i++) {
      const v = 90 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  } else {
    for (let i = 0; i < 3800; i++) {
      const v = 70 + Math.floor(Math.random() * 130);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 6 + Math.random() * 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'fleece' ? 2.0 : 1.4, kind === 'fleece' ? 2.0 : 1.4);
  return tex;
}

function createFurTexture(baseHex: number, stripeHex: number, heroId: HeroId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  const sCol = new THREE.Color(stripeHex);
  const darkHex = `#${sCol.getHexString()}`;

  if (heroId === 'jaguar') {
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 28; i++) {
      const rx = 18 + Math.random() * 220;
      const ry = 18 + Math.random() * 220;
      const r = 9 + Math.random() * 6;
      ctx.fillStyle = '#8e5a16';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darkHex;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(rx, ry, r + 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (heroId === 'eagle' || heroId === 'sky_griffin') {
    ctx.globalAlpha = 0.28;
    for (let row = 0; row < 12; row++) {
      const y = row * 22;
      const offset = (row % 2) * 14;
      for (let colI = -1; colI < 10; colI++) {
        ctx.fillStyle = (row + colI) % 2 === 0 ? darkHex : '#ffffff';
        ctx.beginPath();
        ctx.ellipse(colI * 28 + offset + 14, y + 10, 14, 10, 0, 0, Math.PI);
        ctx.fill();
      }
    }
  } else if (heroId === 'crocodile' || heroId === 'komodo' || heroId === 'sea_turtle') {
    ctx.globalAlpha = 0.3;
    for (let row = 0; row < 14; row++) {
      const y = row * 19;
      const offset = (row % 2) * 11;
      for (let colI = -1; colI < 13; colI++) {
        ctx.strokeStyle = darkHex;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(colI * 22 + offset + 11, y + 9, 10.5, 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else {
    // Soft organic dorsal bands
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = darkHex;
    for (let y = 28; y < 235; y += 38) {
      ctx.beginPath();
      ctx.ellipse(128, y, 124, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine directional fur / micro-grain strokes
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const light = Math.random() > 0.45;
    ctx.fillStyle = light ? '#ffffff' : darkHex;
    ctx.fillRect(x, y, 1.1, 5 + Math.random() * 6);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStonePedestalTexture(topHex: number, rimHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  g.addColorStop(0, `#${new THREE.Color(topHex).getHexString()}`);
  g.addColorStop(0.84, `#${new THREE.Color(topHex).offsetHSL(0, 0, -0.08).getHexString()}`);
  g.addColorStop(1, `#${new THREE.Color(rimHex).getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle carved concentric emblem rings
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Tactile grain specks
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number,
  bulge = 0
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);
    const r = radiusStart + (radiusEnd - radiusStart) * t + Math.sin(t * Math.PI) * bulge;
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = p.x + r * (cos * n.x + sin * b.x);
      const vy = p.y + r * (cos * n.y + sin * b.y);
      const vz = p.z + r * (cos * n.z + sin * b.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const row = radialSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = row * (i - 1) + (j - 1);
      const c = row * i + (j - 1);
      const d = row * i + j;
      const e = row * (i - 1) + j;
      indices.push(a, c, e);
      indices.push(c, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createRoundedTrapezoidGeometry(
  topWidth: number,
  bottomWidth: number,
  height: number,
  radius: number,
  depth: number,
  bevelSize = 0.018
): THREE.ExtrudeGeometry {
  const hwT = topWidth * 0.5;
  const hwB = bottomWidth * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hwT * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hwB + r, -hh);
  shape.lineTo(hwB - r, -hh);
  shape.quadraticCurveTo(hwB, -hh, hwB, -hh + r);
  shape.lineTo(hwT, hh - r);
  shape.quadraticCurveTo(hwT, hh, hwT - r, hh);
  shape.lineTo(-hwT + r, hh);
  shape.quadraticCurveTo(-hwT, hh, -hwT, hh - r);
  shape.lineTo(-hwB, -hh + r);
  shape.quadraticCurveTo(-hwB, -hh, -hwB + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function disposeObject(root: THREE.Object3D): void {
  const seenGeom = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeom.has(mesh.geometry)) {
      seenGeom.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (seenMat.has(m)) continue;
      seenMat.add(m);
      const std = m as THREE.MeshStandardMaterial;
      if (std.map) std.map.dispose();
      if (std.bumpMap) std.bumpMap.dispose();
      m.dispose();
    }
  });
}

export const Hero3DCanvas: React.FC<Hero3DCanvasProps> = ({
  heroId,
  outfitId,
  mapId,
  emote,
  onEmoteDone,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({ heroId, outfitId, mapId, emote, onEmoteDone });
  propsRef.current = { heroId, outfitId, mapId, emote, onEmoteDone };

  const emoteStateRef = useRef<{ kind: HeroEmote; elapsed: number }>({
    kind: emote,
    elapsed: 0,
  });

  useEffect(() => {
    emoteStateRef.current = { kind: emote, elapsed: 0 };
  }, [emote]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 1.85, 5.15);
    camera.lookAt(0, 1.25, 0);

    // Three-point heroic lighting
    const hemi = new THREE.HemisphereLight(0xfff4df, 0x3f3229, 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3de, 2.3);
    key.position.set(3.2, 5.4, 4.2);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 14;
      key.shadow.camera.left = -2.4;
      key.shadow.camera.right = 2.4;
      key.shadow.camera.top = 3.2;
      key.shadow.camera.bottom = -1.2;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xff9b42, 1.25);
    rim.position.set(-3.4, 2.8, -3.2);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0x9bd2ff, 0.7);
    fill.position.set(-2.6, 1.6, 3.0);
    scene.add(fill);

    // Soft warm ground bounce light sculpting chin, snout, and chest
    const bounce = new THREE.PointLight(0xffbe7a, 1.15, 4.4, 1.6);
    bounce.position.set(0, 0.28, 1.38);
    scene.add(bounce);

    // Stage pedestal group
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const pedestalMat = new THREE.MeshStandardMaterial({
      roughness: 0.72,
      metalness: 0.12,
    });
    const pedestalSideMat = new THREE.MeshStandardMaterial({
      color: 0x5c422a,
      roughness: 0.8,
      metalness: 0.14,
    });
    const glowRingMat = new THREE.MeshBasicMaterial({
      color: 0xffa64d,
      transparent: true,
      opacity: 0.62,
    });

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 0.24, 40), [
      pedestalSideMat,
      pedestalMat,
      pedestalSideMat,
    ]);
    disc.position.y = -0.12;
    disc.receiveShadow = true;
    stageGroup.add(disc);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.032, 10, 48), glowRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.005;
    stageGroup.add(baseRing);

    const innerShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 32),
      new THREE.MeshBasicMaterial({ color: 0x160f08, transparent: true, opacity: 0.28 })
    );
    innerShadow.rotation.x = -Math.PI / 2;
    innerShadow.position.y = 0.004;
    stageGroup.add(innerShadow);

    // Floating ambient motes
    const moteCount = isSoftwareGl ? 14 : 30;
    const motePos = new Float32Array(moteCount * 3);
    const moteSeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const r = 1.15 + Math.random() * 0.95;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.2 + Math.random() * 2.5;
      motePos[i * 3 + 2] = Math.sin(a) * r;
      moteSeeds[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffe099,
      size: 0.065,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    stageGroup.add(motes);

    // Slash arc mesh (visible during 'attack' emote)
    const slashGeo = new THREE.TorusGeometry(0.95, 0.06, 8, 28, Math.PI * 0.85);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xff8a24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const slashArc = new THREE.Mesh(slashGeo, slashMat);
    slashArc.position.set(0.1, 1.32, 0.65);
    scene.add(slashArc);

    // Character holder
    const heroRoot = new THREE.Group();
    scene.add(heroRoot);

    interface RigRefs {
      body: THREE.Group;
      torso: THREE.Group;
      head: THREE.Group;
      leftArm: THREE.Group;
      rightArm: THREE.Group;
      leftLeg: THREE.Group;
      rightLeg: THREE.Group;
      tail: THREE.Group;
      tailTip: THREE.Group;
      leftLid: THREE.Mesh;
      rightLid: THREE.Mesh;
      leftEar?: THREE.Group;
      rightEar?: THREE.Group;
      leftWing?: THREE.Group;
      rightWing?: THREE.Group;
      leftString?: THREE.Group;
      rightString?: THREE.Group;
      cape?: THREE.Mesh;
      auraRing?: THREE.Mesh;
    }

    let rig: RigRefs | null = null;
    let builtKey = '';
    let builtMap: MapId | '' = '';

    const applyMapTheme = (m: MapId) => {
      const theme = BIOME_PEDESTAL[m] ?? BIOME_PEDESTAL.savanna;
      if (pedestalMat.map) pedestalMat.map.dispose();
      const pTex = createStonePedestalTexture(theme.top, theme.rim);
      pTex.anisotropy = maxAniso;
      pedestalMat.map = pTex;
      pedestalMat.needsUpdate = true;
      pedestalSideMat.color.setHex(theme.rim);
      glowRingMat.color.setHex(theme.glow);
      moteMat.color.setHex(theme.particle);
      rim.color.setHex(theme.glow);
      bounce.color.setHex(theme.particle);
    };

    const buildHeroModel = (hId: HeroId, oId: OutfitId) => {
      if (rig) {
        disposeObject(heroRoot);
        heroRoot.clear();
        rig = null;
      }

      const pal = HERO_PALETTES[hId] ?? HERO_PALETTES.meerkat;
      const isHoodie = oId === 'grey_hoodie' || oId === 'cyber_hoodie' || oId === 'street_hoodie';
      const isCyberHoodie = oId === 'cyber_hoodie';
      const isGolden = oId === 'golden_fur';
      const isShadow = oId === 'shadow_aura' || oId === 'eclipse_cloak';
      const isNeon = oId === 'neon_glow' || oId === 'sky_armor';
      const isEmerald = oId === 'emerald_spirit' || oId === 'jungle_crown' || oId === 'bamboo_monk';
      const isCloudRobe = oId === 'cloud_robe' || oId === 'frost_viking' || oId === 'reef_pirate';
      const isStarKing = oId === 'star_king';
      const isLava = oId === 'lava_king' || oId === 'volcano_armor' || oId === 'magma_scales';

      const furColor = isGolden ? 0xf2bf3b : isStarKing ? 0x1f254f : oId === 'street_hoodie' ? 0xd99b66 : oId === 'frost_viking' ? 0x8bb8d9 : oId === 'reef_pirate' ? 0x2c6e8a : oId === 'sky_armor' ? 0x9bb7d9 : oId === 'bamboo_monk' ? 0xc29c52 : oId === 'jungle_crown' ? 0x3b6e3c : isShadow ? 0x241936 : isEmerald ? 0x289e6b : isLava ? 0x2b1d1c : pal.fur;
      const bellyColor = isGolden ? 0xffe99a : isStarKing ? 0x7c8cf8 : oId === 'street_hoodie' ? 0xf2c99e : oId === 'frost_viking' ? 0xdcebf7 : oId === 'reef_pirate' ? 0x7dc4cf : oId === 'sky_armor' ? 0xe0f2fe : oId === 'bamboo_monk' ? 0xefdc9e : oId === 'jungle_crown' ? 0xa3d977 : isShadow ? 0x452d6b : isEmerald ? 0x9cf2c8 : isLava ? 0x4a2920 : pal.belly;
      const darkColor = isGolden ? 0xa37112 : isStarKing ? 0x0d1029 : oId === 'frost_viking' ? 0x274059 : oId === 'reef_pirate' ? 0x143342 : oId === 'sky_armor' ? 0x355070 : oId === 'bamboo_monk' ? 0x5c441c : oId === 'jungle_crown' ? 0x1c3d1e : isShadow ? 0x10081c : isEmerald ? 0x104d34 : pal.dark;

      const surfKind: 'fur' | 'scales' | 'feathers' =
        pal.isBird ? 'feathers' : pal.isReptile || pal.hasShell ? 'scales' : 'fur';
      const furTex = createFurTexture(furColor, darkColor, hId);
      furTex.anisotropy = maxAniso;
      const furBump = createSurfaceBumpTexture(surfKind);
      furBump.anisotropy = maxAniso;
      const isGlossySkin = isGolden || isStarKing || oId === 'sky_armor' || pal.isReptile || pal.hasShell;
      const furMat = new THREE.MeshPhysicalMaterial({
        map: furTex,
        bumpMap: furBump,
        bumpScale: surfKind === 'scales' ? 0.055 : 0.032,
        roughness: isGolden || isStarKing || oId === 'sky_armor' ? 0.25 : pal.isReptile ? 0.56 : 0.82,
        metalness: isGolden || isStarKing || oId === 'sky_armor' ? 0.72 : 0.04,
        sheen: surfKind === 'fur' && !isGlossySkin ? 0.48 : 0.12,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(bellyColor),
        clearcoat: pal.isReptile || pal.hasShell ? 0.55 : 0,
        clearcoatRoughness: 0.28,
        emissive: isShadow ? 0x2f1557 : oId === 'neon_glow' ? 0x052e38 : oId === 'sky_armor' ? 0x1d4ed8 : isEmerald ? 0x0b4a30 : isLava ? 0x3b0f05 : isStarKing ? 0x312e81 : 0x000000,
        emissiveIntensity: isShadow || oId === 'neon_glow' || oId === 'sky_armor' || isEmerald || isLava || isStarKing ? 0.52 : 0,
      });

      const bellyMat = new THREE.MeshPhysicalMaterial({
        color: bellyColor,
        roughness: isGolden ? 0.3 : 0.88,
        metalness: isGolden ? 0.6 : 0.02,
        sheen: 0.42,
        sheenRoughness: 0.72,
      });
      const darkMat = new THREE.MeshPhysicalMaterial({
        color: darkColor,
        roughness: pal.isReptile ? 0.52 : 0.74,
        metalness: 0.08,
        sheen: pal.isReptile ? 0.1 : 0.35,
      });
      const noseMat = new THREE.MeshPhysicalMaterial({
        color: pal.nose,
        roughness: 0.16,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const eyeRingMat = new THREE.MeshStandardMaterial({
        color: pal.eyeRing,
        roughness: 0.78,
      });
      const irisColor = isNeon ? 0x40f2ff : isLava ? 0xff7b29 : pal.iris ?? 0x7a481e;
      const irisMat = new THREE.MeshPhysicalMaterial({
        color: irisColor,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        emissive: isNeon ? 0x00d9ff : isLava ? 0xff5a1f : 0x000000,
        emissiveIntensity: isNeon || isLava ? 0.7 : 0,
      });
      const pupilMat = new THREE.MeshPhysicalMaterial({
        color: 0x070606,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
      });
      const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.5 });

      const body = new THREE.Group();
      body.scale.set(pal.bodyScale[0], pal.bodyScale[1], pal.bodyScale[2]);
      heroRoot.add(body);

      const makeMesh = (
        geo: THREE.BufferGeometry,
        mat: THREE.Material,
        castShadow = !isSoftwareGl
      ) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = castShadow;
        m.receiveShadow = !isSoftwareGl;
        return m;
      };

      // Legs + paws (or athletic sneakers when wearing a hoodie!) standing squarely on y=0
      const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.62 });
      const shoeAccentMat = new THREE.MeshStandardMaterial({
        color: isCyberHoodie ? 0x22d3ee : 0xff6b1a,
        roughness: isCyberHoodie ? 0.3 : 0.56,
        emissive: isCyberHoodie ? 0x0891b2 : 0x000000,
        emissiveIntensity: isCyberHoodie ? 0.5 : 0,
      });
      const hoodiePantMat = new THREE.MeshPhysicalMaterial({
        color: isCyberHoodie ? 0x334155 : 0x475569,
        roughness: 0.88,
        sheen: 0.45,
        sheenColor: new THREE.Color(0x94a3b8),
      });

      const makeLeg = (side: number) => {
        const g = new THREE.Group();
        g.position.set(side * 0.165, 0.44, 0.03);
        const legCurvePts = [
          new THREE.Vector2(0.001, -0.34),
          new THREE.Vector2(0.076, -0.32),
          new THREE.Vector2(0.086, -0.18),
          new THREE.Vector2(0.104, -0.02),
          new THREE.Vector2(0.092, 0.08),
          new THREE.Vector2(0.001, 0.1),
        ];
        const thigh = makeMesh(new THREE.LatheGeometry(legCurvePts, 16), isHoodie ? hoodiePantMat : furMat);
        g.add(thigh);

        if (isHoodie) {
          // Jogger ankle cuff + rounded sneaker with white sole rim & orange stripe
          const ankleCuff = makeMesh(new THREE.CylinderGeometry(0.08, 0.074, 0.075, 16), shoeAccentMat);
          ankleCuff.position.set(0, -0.285, 0.005);
          g.add(ankleCuff);

          const sneakerUpper = makeMesh(new THREE.SphereGeometry(0.108, 16, 12), darkMat);
          sneakerUpper.scale.set(0.92, 0.62, 1.52);
          sneakerUpper.position.set(0, -0.355, 0.09);
          g.add(sneakerUpper);

          const toeCap = makeMesh(new THREE.SphereGeometry(0.084, 14, 10), shoeAccentMat);
          toeCap.scale.set(0.98, 0.56, 1.05);
          toeCap.position.set(0, -0.365, 0.172);
          g.add(toeCap);

          const sole = makeMesh(new THREE.CylinderGeometry(0.104, 0.11, 0.046, 18), shoeSoleMat);
          sole.scale.set(0.95, 1, 1.56);
          sole.position.set(0, -0.405, 0.09);
          g.add(sole);

          const stripe = makeMesh(new THREE.BoxGeometry(0.12, 0.022, 0.06), shoeSoleMat, false);
          stripe.position.set(0, -0.31, 0.118);
          stripe.rotation.x = 0.45;
          g.add(stripe);
        } else {
          // Sculpted animal ankle & cushioned paw with 3 curved claws
          const foot = makeMesh(new THREE.SphereGeometry(0.115, 16, 12), darkMat);
          foot.scale.set(0.92, 0.56, 1.48);
          foot.position.set(0, -0.365, 0.09);
          g.add(foot);
          for (let c = -1; c <= 1; c++) {
            const toe = makeMesh(new THREE.SphereGeometry(0.036, 10, 8), darkMat);
            toe.scale.set(0.88, 0.72, 1.3);
            toe.position.set(c * 0.048, -0.375, 0.198);
            g.add(toe);
            const claw = makeMesh(new THREE.ConeGeometry(0.017, 0.062, 6), noseMat);
            claw.rotation.x = Math.PI * 0.46;
            claw.position.set(c * 0.048, -0.39, 0.252);
            g.add(claw);
          }
        }
        return g;
      };

      const leftLeg = makeLeg(-1);
      const rightLeg = makeLeg(1);
      body.add(leftLeg, rightLeg);

      // Torso group
      const torso = new THREE.Group();
      torso.position.set(0, 0.96, 0);
      body.add(torso);

      const fleeceTex = createFleeceTexture();
      fleeceTex.anisotropy = maxAniso;
      const fleeceBump = createSurfaceBumpTexture('fleece');
      fleeceBump.anisotropy = maxAniso;
      const hoodieMat = new THREE.MeshPhysicalMaterial({
        map: fleeceTex,
        bumpMap: fleeceBump,
        bumpScale: 0.026,
        color: isCyberHoodie ? 0x5c6674 : 0x8f96a0,
        roughness: isCyberHoodie ? 0.58 : 0.92,
        metalness: isCyberHoodie ? 0.24 : 0.02,
        sheen: 0.62,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color(0xdbe4ee),
      });
      const orangeAccentMat = new THREE.MeshStandardMaterial({
        color: isCyberHoodie ? 0x22d3ee : 0xff6b1a,
        roughness: isCyberHoodie ? 0.28 : 0.56,
        metalness: isCyberHoodie ? 0.28 : 0.06,
        emissive: isCyberHoodie ? 0x0891b2 : 0x000000,
        emissiveIntensity: isCyberHoodie ? 0.65 : 0,
      });
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.88,
      });
      const pocketSeamMat = new THREE.MeshStandardMaterial({
        color: isCyberHoodie ? 0x3f4754 : 0x6b7280,
        roughness: 0.95,
      });

      if (isHoodie) {
        // Slim sculpted hoodie body profile
        const hoodiePts = [
          new THREE.Vector2(0.001, -0.44),
          new THREE.Vector2(0.24, -0.42),
          new THREE.Vector2(0.285, -0.28),
          new THREE.Vector2(0.295, -0.05),
          new THREE.Vector2(0.288, 0.22),
          new THREE.Vector2(0.252, 0.41),
          new THREE.Vector2(0.18, 0.48),
          new THREE.Vector2(0.001, 0.49),
        ];
        const hTorso = makeMesh(new THREE.LatheGeometry(hoodiePts, 28), hoodieMat);
        hTorso.scale.set(1.0, 1.0, 0.85);
        torso.add(hTorso);

        // Orange ribbed bottom waistband hem
        const hem = makeMesh(new THREE.CylinderGeometry(0.274, 0.254, 0.115, 28), orangeAccentMat);
        hem.scale.set(1.0, 1, 0.85);
        hem.position.y = -0.375;
        torso.add(hem);

        // Smooth rounded trapezoidal kangaroo pocket with subtle side openings & stitched trim
        const pocketGeo = createRoundedTrapezoidGeometry(0.29, 0.36, 0.23, 0.04, 0.052, 0.02);
        const pocket = makeMesh(pocketGeo, hoodieMat);
        pocket.position.set(0, -0.175, 0.22);
        pocket.rotation.x = 0.05;
        torso.add(pocket);

        const pocketRimGeo = createRoundedTrapezoidGeometry(0.3, 0.31, 0.024, 0.011, 0.038, 0.007);
        const pocketTrim = makeMesh(pocketRimGeo, orangeAccentMat);
        pocketTrim.position.set(0, -0.052, 0.228);
        torso.add(pocketTrim);

        for (const ps of [-1, 1]) {
          const slit = makeMesh(new THREE.CapsuleGeometry(0.012, 0.11, 4, 8), pocketSeamMat, false);
          slit.position.set(ps * 0.156, -0.145, 0.234);
          slit.rotation.z = ps * 0.24;
          torso.add(slit);
        }

        // Sleek rounded metallic zipper track + beveled pull tab
        const zipper = makeMesh(new THREE.CapsuleGeometry(0.014, 0.72, 6, 10), metalMat);
        zipper.position.set(0, 0.04, 0.252);
        torso.add(zipper);

        const zipRing = makeMesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), metalMat, false);
        zipRing.position.set(0, 0.31, 0.266);
        torso.add(zipRing);
        const zipPullGeo = createRoundedTrapezoidGeometry(0.032, 0.042, 0.068, 0.012, 0.016, 0.005);
        const zipPull = makeMesh(zipPullGeo, orangeAccentMat);
        zipPull.position.set(0, 0.265, 0.273);
        torso.add(zipPull);

        // Crisp beveled Dierenwacht emblem badge on chest
        const emblem = makeMesh(new THREE.OctahedronGeometry(0.064, 0), orangeAccentMat);
        emblem.scale.set(1, 1.1, 0.32);
        emblem.position.set(0.14, 0.18, 0.24);
        torso.add(emblem);
        const emblemRim = makeMesh(new THREE.TorusGeometry(0.05, 0.008, 6, 4), metalMat, false);
        emblemRim.position.set(0.14, 0.18, 0.255);
        torso.add(emblemRim);
        const emblemCore = makeMesh(new THREE.SphereGeometry(0.019, 10, 8), highlightMat, false);
        emblemCore.position.set(0.14, 0.18, 0.26);
        torso.add(emblemCore);

        // Soft folded collar cowl framing the neck warmly
        const collar = makeMesh(new THREE.TorusGeometry(0.255, 0.085, 14, 28), hoodieMat);
        collar.rotation.x = Math.PI / 2 - 0.16;
        collar.position.set(0, 0.435, -0.02);
        torso.add(collar);
        const innerCollar = makeMesh(new THREE.TorusGeometry(0.228, 0.036, 10, 24), orangeAccentMat);
        innerCollar.rotation.x = Math.PI / 2 - 0.16;
        innerCollar.position.set(0, 0.46, -0.01);
        torso.add(innerCollar);
      } else {
        // Slim sculpted athletic animal torso using LatheGeometry
        const torsoPts = [
          new THREE.Vector2(0.001, -0.45),
          new THREE.Vector2(0.175, -0.43),
          new THREE.Vector2(0.24, -0.26),
          new THREE.Vector2(0.228, -0.02),
          new THREE.Vector2(0.262, 0.22),
          new THREE.Vector2(0.208, 0.41),
          new THREE.Vector2(0.135, 0.48),
          new THREE.Vector2(0.001, 0.49),
        ];
        const core = makeMesh(new THREE.LatheGeometry(torsoPts, 28), furMat);
        core.scale.set(1.0, 1.0, 0.82);
        torso.add(core);

        const bellyPts = [
          new THREE.Vector2(0.001, -0.35),
          new THREE.Vector2(0.135, -0.32),
          new THREE.Vector2(0.178, -0.1),
          new THREE.Vector2(0.172, 0.14),
          new THREE.Vector2(0.135, 0.31),
          new THREE.Vector2(0.001, 0.35),
        ];
        const belly = makeMesh(new THREE.LatheGeometry(bellyPts, 20), bellyMat);
        belly.scale.set(0.92, 0.96, 0.48);
        belly.position.set(0, -0.01, 0.125);
        torso.add(belly);

        // Sculpted fluffy chest ruff tufts on mammals
        if (!pal.isBird && !pal.isReptile && !pal.hasShell) {
          for (const rf of [-1, 0, 1]) {
            const tuft = makeMesh(new THREE.SphereGeometry(rf === 0 ? 0.132 : 0.098, 14, 12), bellyMat);
            tuft.scale.set(1.02, 0.82, 0.5);
            tuft.position.set(rf * 0.088, 0.27 - Math.abs(rf) * 0.03, 0.175 - Math.abs(rf) * 0.018);
            torso.add(tuft);
          }
        }

        // Raised dorsal scute ridge on reptiles
        if (pal.isReptile) {
          for (let i = 0; i < 5; i++) {
            const ridge = makeMesh(new THREE.ConeGeometry(0.046, 0.125, 5), darkMat);
            ridge.position.set(0, 0.28 - i * 0.145, -0.205);
            ridge.rotation.x = -Math.PI * 0.42;
            torso.add(ridge);
          }
        }

        // Optional turtle shell with hexagonal scute ridge detail on back
        if (pal.hasShell) {
          const shellMat = new THREE.MeshPhysicalMaterial({
            color: 0x2f5e42,
            roughness: 0.34,
            metalness: 0.14,
            clearcoat: 0.72,
            clearcoatRoughness: 0.2,
          });
          const shell = makeMesh(new THREE.SphereGeometry(0.38, 22, 16), shellMat);
          shell.scale.set(0.86, 1.02, 0.52);
          shell.position.set(0, 0.04, -0.18);
          torso.add(shell);
          const scuteMat = new THREE.MeshStandardMaterial({ color: 0x86c9a8, roughness: 0.42 });
          const scuteRing = makeMesh(new THREE.TorusGeometry(0.19, 0.024, 8, 6), scuteMat);
          scuteRing.position.set(0, 0.04, -0.37);
          torso.add(scuteRing);
          const scuteRim = makeMesh(new THREE.TorusGeometry(0.31, 0.026, 8, 24), scuteMat);
          scuteRim.scale.set(0.95, 1.06, 0.6);
          scuteRim.position.set(0, 0.04, -0.26);
          torso.add(scuteRim);
        }

        // Non-hoodie outfit body layers
        if (oId === 'safari') {
          const vestMat = new THREE.MeshPhysicalMaterial({ color: 0x6e7342, roughness: 0.85, sheen: 0.3 });
          const vest = makeMesh(new THREE.CylinderGeometry(0.27, 0.26, 0.58, 24), vestMat);
          vest.scale.set(1.0, 1, 0.85);
          torso.add(vest);
        } else if (oId === 'arctic_coat') {
          const coatMat = new THREE.MeshPhysicalMaterial({ color: 0x3b76a8, roughness: 0.75, sheen: 0.35 });
          const coat = makeMesh(new THREE.CapsuleGeometry(0.275, 0.54, 10, 22), coatMat);
          coat.scale.set(1.0, 1, 0.86);
          torso.add(coat);
          const furTrim = makeMesh(new THREE.TorusGeometry(0.245, 0.072, 12, 24), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.95, sheen: 0.6 }));
          furTrim.rotation.x = Math.PI / 2;
          furTrim.position.y = 0.41;
          torso.add(furTrim);
        } else if (oId === 'samurai' || isLava) {
          const armorMat = new THREE.MeshPhysicalMaterial({
            color: isLava ? 0x261d1c : 0x992020,
            roughness: 0.28,
            metalness: 0.64,
            clearcoat: 0.4,
            emissive: isLava ? 0xff4500 : 0x000000,
            emissiveIntensity: isLava ? 0.38 : 0,
          });
          const plateGeo = createRoundedTrapezoidGeometry(0.52, 0.44, 0.48, 0.07, 0.36, 0.035);
          const plate = makeMesh(plateGeo, armorMat);
          plate.position.set(0, 0.07, 0.01);
          torso.add(plate);
        } else if (oId === 'pirate') {
          const sashMat = new THREE.MeshStandardMaterial({ color: 0xc2252c, roughness: 0.7 });
          const sash = makeMesh(new THREE.TorusGeometry(0.245, 0.05, 10, 24), sashMat);
          sash.rotation.x = Math.PI / 2 + 0.12;
          sash.position.y = -0.22;
          torso.add(sash);
        } else if (oId === 'neon_glow') {
          const neonMat = new THREE.MeshBasicMaterial({ color: 0x2beeff });
          const strip = makeMesh(new THREE.TorusGeometry(0.25, 0.022, 8, 28), neonMat, false);
          strip.rotation.x = Math.PI / 2;
          strip.position.y = 0.06;
          torso.add(strip);
        }
      }

      // Smooth neck bridge connecting torso cleanly to head (zero floating head seam!)
      const neckBridge = makeMesh(
        new THREE.CylinderGeometry(0.14, 0.175, 0.28, 18),
        isHoodie ? furMat : furMat
      );
      neckBridge.position.set(0, 0.5, 0.01);
      torso.add(neckBridge);

      // Drawstrings on hoodie (pivoted so they physically sway!)
      let leftString: THREE.Group | undefined;
      let rightString: THREE.Group | undefined;
      if (isHoodie) {
        const makeString = (side: number) => {
          const sg = new THREE.Group();
          sg.position.set(side * 0.092, 0.41, 0.252);
          const cord = makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 8), orangeAccentMat, false);
          cord.position.y = -0.16;
          sg.add(cord);
          const aglet = makeMesh(new THREE.CapsuleGeometry(0.017, 0.034, 4, 8), metalMat, false);
          aglet.position.y = -0.335;
          sg.add(aglet);
          torso.add(sg);
          return sg;
        };
        leftString = makeString(-1);
        rightString = makeString(1);
      }

      // Layered curved 3D wings for bird heroes (eagle & sky_griffin)
      let leftWing: THREE.Group | undefined;
      let rightWing: THREE.Group | undefined;
      if (pal.isBird) {
        const featherTipMat = new THREE.MeshPhysicalMaterial({
          color: pal.tailTip,
          roughness: 0.72,
          sheen: 0.35,
        });
        const makeWing = (side: number) => {
          const wg = new THREE.Group();
          wg.position.set(side * 0.19, 0.22, isHoodie ? -0.25 : -0.19);
          wg.rotation.y = side * 0.42;
          wg.rotation.z = side * 0.22;

          // Sculpted wing covert shoulder base
          const shoulder = makeMesh(new THREE.SphereGeometry(0.18, 14, 12), furMat);
          shoulder.scale.set(1.25, 0.72, 0.52);
          shoulder.position.set(side * 0.14, 0.02, 0);
          wg.add(shoulder);

          // 5 fanned layered feather blades curving outward & slightly back
          for (let f = 0; f < 5; f++) {
            const len = 0.52 - f * 0.065;
            const spread = f * 0.22 - 0.12;
            const feather = makeMesh(
              new THREE.SphereGeometry(0.095 - f * 0.008, 12, 10),
              f % 2 === 0 ? furMat : f === 1 ? darkMat : featherTipMat
            );
            feather.scale.set(len * 2.55, 0.42, 0.18);
            feather.position.set(
              side * (0.28 + Math.cos(spread) * len * 0.48),
              0.08 - f * 0.105,
              -0.02 - f * 0.018
            );
            feather.rotation.z = side * (0.28 - f * 0.24);
            feather.rotation.y = side * -0.14;
            wg.add(feather);
          }
          torso.add(wg);
          return wg;
        };
        leftWing = makeWing(-1);
        rightWing = makeWing(1);
      }

      // Flowing cape for Red Cape, Royal, Swamp Cloak
      let cape: THREE.Mesh | undefined;
      if (oId === 'red_cape' || oId === 'royal' || oId === 'swamp_cloak' || isCloudRobe || isStarKing) {
        const capeColor = oId === 'royal' ? 0x5c238f : oId === 'swamp_cloak' ? 0x2b5739 : isCloudRobe ? 0xe0f2fe : isStarKing ? 0x312e81 : 0xc92a2a;
        const capeMat = new THREE.MeshPhysicalMaterial({
          color: capeColor,
          roughness: isStarKing ? 0.38 : 0.78,
          sheen: 0.45,
          side: THREE.DoubleSide,
          emissive: isStarKing ? 0x4338ca : isCloudRobe ? 0x38bdf8 : 0x000000,
          emissiveIntensity: isStarKing ? 0.35 : isCloudRobe ? 0.16 : 0,
        });
        const capeGeo = createRoundedTrapezoidGeometry(0.44, 0.66, 0.94, 0.09, 0.03, 0.014);
        cape = makeMesh(capeGeo, capeMat);
        cape.position.set(0, -0.05, -0.26);
        cape.rotation.x = 0.2;
        torso.add(cape);
        const clasp = makeMesh(new THREE.SphereGeometry(0.052, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.88, roughness: 0.2 }));
        clasp.position.set(0, 0.37, 0.235);
        torso.add(clasp);
      }

      // Arms + sculpted shoulder caps + cuffs + articulated paws
      const makeArm = (side: number) => {
        const g = new THREE.Group();
        g.position.set(side * 0.3, 0.29, 0.02);
        const upperMat = isHoodie ? hoodieMat : furMat;

        // Smooth shoulder cap bridging torso seamlessly during waves/dances
        const shoulderCap = makeMesh(new THREE.SphereGeometry(0.112, 14, 12), upperMat);
        shoulderCap.scale.set(1.04, 0.98, 0.94);
        g.add(shoulderCap);

        const armPts = [
          new THREE.Vector2(0.001, -0.44),
          new THREE.Vector2(0.074, -0.42),
          new THREE.Vector2(0.086, -0.22),
          new THREE.Vector2(0.098, -0.04),
          new THREE.Vector2(0.001, 0.04),
        ];
        const sleeve = makeMesh(new THREE.LatheGeometry(armPts, 16), upperMat);
        sleeve.position.set(side * 0.028, 0, 0.015);
        sleeve.rotation.z = side * 0.14;
        g.add(sleeve);

        if (isHoodie) {
          const cuff = makeMesh(new THREE.CylinderGeometry(0.082, 0.074, 0.084, 18), orangeAccentMat);
          cuff.position.set(side * 0.084, -0.395, 0.028);
          cuff.rotation.z = side * 0.14;
          g.add(cuff);
        }

        const paw = makeMesh(new THREE.SphereGeometry(0.088, 14, 12), darkMat);
        paw.scale.set(0.96, 0.92, 1.08);
        paw.position.set(side * 0.096, -0.49, 0.048);
        g.add(paw);

        // Little thumb pad + 3 rounded finger/claw tips
        const thumb = makeMesh(new THREE.SphereGeometry(0.038, 10, 8), darkMat, false);
        thumb.position.set(side * 0.038, -0.472, 0.1);
        g.add(thumb);
        for (let tc = -1; tc <= 1; tc++) {
          const toe = makeMesh(new THREE.ConeGeometry(0.015, 0.046, 5), noseMat, false);
          toe.rotation.x = Math.PI * 0.56;
          toe.position.set(side * 0.096 + tc * 0.032, -0.525, 0.125);
          g.add(toe);
        }
        return g;
      };
      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);
      torso.add(leftArm, rightArm);

      // Head group
      const head = new THREE.Group();
      head.position.set(0, 0.69, 0.02);
      torso.add(head);

      const skull = makeMesh(new THREE.SphereGeometry(0.325, 28, 22), furMat);
      skull.scale.set(1.07, 0.97, 1.02);
      head.add(skull);

      // Warm sculpted light face mask + soft cheek tufts (mammal charm!)
      const faceMask = makeMesh(new THREE.SphereGeometry(0.245, 20, 16), bellyMat);
      faceMask.scale.set(1.04, 0.86, 0.68);
      faceMask.position.set(0, -0.048, 0.165);
      head.add(faceMask);

      if (!pal.isBird && !pal.isReptile && !pal.hasShell) {
        for (const cs of [-1, 1]) {
          const cheek = makeMesh(new THREE.SphereGeometry(0.115, 14, 12), bellyMat);
          cheek.scale.set(1.15, 0.78, 0.72);
          cheek.position.set(cs * 0.21, -0.075, 0.145);
          head.add(cheek);
        }
      }

      // Raised hood cowl framing the BACK, TOP, and SIDES of the head —
      // leaving the entire +Z face, eyes, and snout completely unobstructed!
      if (isHoodie) {
        const hoodShellMat = hoodieMat.clone();
        hoodShellMat.side = THREE.DoubleSide;
        const hoodShell = makeMesh(
          new THREE.SphereGeometry(0.4, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
          hoodShellMat
        );
        hoodShell.rotation.x = -Math.PI * 0.5;
        hoodShell.position.set(0, 0.03, -0.03);
        hoodShell.scale.set(1.06, 1.04, 1.1);
        head.add(hoodShell);

        // Clean orange inner hood rim framing forehead and cheeks
        const hoodRim = makeMesh(
          new THREE.TorusGeometry(0.382, 0.042, 14, 32, Math.PI * 1.38),
          orangeAccentMat
        );
        hoodRim.rotation.z = -Math.PI * 0.19;
        hoodRim.position.set(0, 0.03, 0.042);
        hoodRim.scale.set(1.04, 1.02, 1);
        head.add(hoodRim);
      }

      // Snout / Curved Beak + Nostrils + Smile + Whiskers
      if (pal.isBird) {
        const upperBeak = makeMesh(new THREE.ConeGeometry(0.102, 0.31, 14), noseMat);
        upperBeak.rotation.x = Math.PI / 2 + 0.22;
        upperBeak.position.set(0, -0.025, 0.415);
        head.add(upperBeak);
        const lowerBeak = makeMesh(new THREE.ConeGeometry(0.068, 0.19, 10), darkMat);
        lowerBeak.rotation.x = Math.PI / 2 - 0.06;
        lowerBeak.position.set(0, -0.075, 0.365);
        head.add(lowerBeak);
        if (!isHoodie) {
          for (let f = -1; f <= 1; f++) {
            const crest = makeMesh(new THREE.ConeGeometry(0.052, 0.22, 8), f === 0 ? bellyMat : darkMat);
            crest.position.set(f * 0.065, 0.335, -0.045);
            crest.rotation.x = -0.58;
            crest.rotation.z = f * -0.22;
            head.add(crest);
          }
        }
      } else {
        const snoutZ = 0.24 + (pal.snoutLen - 1) * 0.085;
        const noseZ = 0.352 + (pal.snoutLen - 1) * 0.14;
        const snout = makeMesh(
          new THREE.CapsuleGeometry(0.112, 0.135 * pal.snoutLen, 10, 16),
          bellyMat
        );
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(1.08, 1, 0.78);
        snout.position.set(0, -0.068, snoutZ);
        head.add(snout);

        const nose = makeMesh(new THREE.SphereGeometry(0.064, 16, 14), noseMat);
        nose.scale.set(1.25, 0.84, 0.88);
        nose.position.set(0, -0.018, noseZ);
        head.add(nose);

        // Soft glossy highlight glint on wet nose tip
        const noseGlint = makeMesh(new THREE.SphereGeometry(0.014, 8, 6), highlightMat, false);
        noseGlint.scale.set(1.3, 0.7, 0.6);
        noseGlint.position.set(0.018, 0.008, noseZ + 0.048);
        head.add(noseGlint);

        // Two subtle nostrils
        for (const ns of [-1, 1]) {
          const nostril = makeMesh(new THREE.SphereGeometry(0.013, 8, 6), pupilMat, false);
          nostril.position.set(ns * 0.032, -0.025, noseZ + 0.048);
          head.add(nostril);
        }

        // Warm sculpted smile curve + tiny philtrum crease
        const mouthMat = new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.7 });
        const philtrum = makeMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.055, 6), mouthMat, false);
        philtrum.position.set(0, -0.072, noseZ + 0.004);
        head.add(philtrum);

        const smileCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.088, -0.095, noseZ - 0.038),
          new THREE.Vector3(-0.04, -0.118, noseZ - 0.006),
          new THREE.Vector3(0, -0.098, noseZ + 0.004),
          new THREE.Vector3(0.04, -0.118, noseZ - 0.006),
          new THREE.Vector3(0.088, -0.095, noseZ - 0.038),
        ]);
        const smile = makeMesh(new THREE.TubeGeometry(smileCurve, 16, 0.0085, 6, false), mouthMat, false);
        head.add(smile);

        // Delicate curved whiskers on mammals
        if (pal.hasWhiskers) {
          for (const ws of [-1, 1]) {
            for (const row of [0, 1]) {
              const wCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(ws * 0.085, -0.062 - row * 0.024, noseZ - 0.02),
                new THREE.Vector3(ws * 0.18, -0.052 - row * 0.036, noseZ - 0.042),
                new THREE.Vector3(ws * 0.275, -0.072 - row * 0.052, noseZ - 0.09),
              ]);
              const whisker = makeMesh(
                createTaperedTubeGeometry(wCurve, 8, 5, 0.005, 0.0015),
                whiskerMat,
                false
              );
              head.add(whisker);
            }
          }
        }
      }

      // Deeply seated expressive eye assembly — zero bug-eyes, clean horizontal arched brows, smooth lids!
      const lashMat = new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.65 });
      const makeEye = (side: number) => {
        const ex = side * 0.132;
        const ey = 0.074;

        // Soft anatomical eye socket patch flush against skull
        const ring = makeMesh(new THREE.SphereGeometry(0.098, 18, 14), eyeRingMat);
        ring.scale.set(1.16, 0.94, 0.42);
        ring.position.set(ex, ey, 0.236);
        ring.rotation.y = side * 0.2;
        head.add(ring);

        // Recessed sclera seated cleanly inside socket
        const sclera = makeMesh(new THREE.SphereGeometry(0.068, 18, 14), highlightMat, false);
        sclera.scale.set(1, 1.02, 0.64);
        sclera.position.set(ex, ey + 0.003, 0.252);
        head.add(sclera);

        // Glossy curved iris hugging sclera front
        const iris = makeMesh(new THREE.SphereGeometry(0.052, 18, 14), irisMat, false);
        iris.scale.set(0.98, 1.02, 0.4);
        iris.position.set(ex, ey + 0.002, 0.281);
        head.add(iris);

        // Deep clearcoat pupil
        const pupil = makeMesh(new THREE.SphereGeometry(0.032, 14, 12), pupilMat, false);
        pupil.scale.set(1, 1, 0.36);
        pupil.position.set(ex, ey + 0.002, 0.296);
        head.add(pupil);

        // Crisp dual catchlights for warm animated life
        const glint1 = makeMesh(new THREE.SphereGeometry(0.015, 8, 8), highlightMat, false);
        glint1.scale.set(1, 1, 0.5);
        glint1.position.set(ex + 0.018, ey + 0.022, 0.312);
        head.add(glint1);
        const glint2 = makeMesh(new THREE.SphereGeometry(0.0075, 6, 6), highlightMat, false);
        glint2.scale.set(1, 1, 0.5);
        glint2.position.set(ex - 0.014, ey - 0.014, 0.311);
        head.add(glint2);

        // Subtle dark upper lash-line rim framing the eye cleanly
        const lash = makeMesh(new THREE.TorusGeometry(0.068, 0.01, 8, 18, Math.PI * 0.92), lashMat, false);
        lash.rotation.z = Math.PI * 0.04;
        lash.position.set(ex, ey + 0.008, 0.27);
        head.add(lash);

        // Properly arched HORIZONTAL brow ridge (previously rotated near-vertical!)
        const brow = makeMesh(new THREE.CapsuleGeometry(0.017, 0.072, 6, 10), darkMat, false);
        brow.rotation.z = Math.PI * 0.5 + side * -0.18;
        brow.rotation.y = side * -0.22;
        brow.position.set(ex, ey + 0.095, 0.264);
        head.add(brow);

        // Oversized curved blinking lid that tucks behind upper lash when open & sweeps smoothly down on blink
        const lid = makeMesh(
          new THREE.SphereGeometry(0.078, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
          furMat,
          false
        );
        lid.scale.set(1.06, 1.0, 0.72);
        lid.position.set(ex, ey + 0.004, 0.26);
        lid.rotation.x = -0.82;
        head.add(lid);
        return lid;
      };
      const leftLid = makeEye(-1);
      const rightLid = makeEye(1);

      // Ears (positioned cleanly with ZERO clipping into the orange hood rim!)
      let leftEar: THREE.Group | undefined;
      let rightEar: THREE.Group | undefined;
      if ((hId === 'sky_griffin' || !pal.isBird) && !pal.hasShell) {
        const earInnerMat = new THREE.MeshStandardMaterial({ color: pal.earInner, roughness: 0.78 });
        const makeEar = (side: number) => {
          const earG = new THREE.Group();
          if (isHoodie) {
            earG.position.set(side * 0.315, 0.295, -0.05);
            earG.rotation.z = side * (pal.earScale[1] > 1.3 ? -0.36 : -0.58);
          } else {
            earG.position.set(side * 0.275, 0.245, -0.025);
            earG.rotation.z = side * (pal.earScale[1] > 1.3 ? -0.3 : -0.52);
          }
          const earScaleFactor = isHoodie ? 0.88 : 1.0;
          const outer = makeMesh(new THREE.SphereGeometry(0.112, 14, 12), darkMat);
          outer.scale.set(
            pal.earScale[0] * earScaleFactor,
            pal.earScale[1] * earScaleFactor,
            pal.earScale[2] * earScaleFactor
          );
          earG.add(outer);
          const inner = makeMesh(new THREE.SphereGeometry(0.074, 12, 10), earInnerMat);
          inner.scale.set(
            pal.earScale[0] * 0.86 * earScaleFactor,
            pal.earScale[1] * 0.82 * earScaleFactor,
            pal.earScale[2] * 0.56 * earScaleFactor
          );
          inner.position.set(0, -0.008, 0.032);
          earG.add(inner);
          head.add(earG);
          return earG;
        };
        leftEar = makeEar(-1);
        rightEar = makeEar(1);
      }

      // Headgear outfits
      if (oId === 'royal' || oId === 'lava_king' || isStarKing || oId === 'jungle_crown') {
        const goldMat = new THREE.MeshStandardMaterial({
          color: oId === 'lava_king' ? 0xff9b21 : isStarKing ? 0xfde047 : oId === 'jungle_crown' ? 0x4ade80 : 0xf5be2a,
          metalness: 0.88,
          roughness: 0.18,
          emissive: oId === 'lava_king' ? 0xff4500 : isStarKing ? 0xf59e0b : oId === 'jungle_crown' ? 0x166534 : 0x000000,
          emissiveIntensity: oId === 'lava_king' || isStarKing || oId === 'jungle_crown' ? 0.55 : 0,
        });
        const crownBand = makeMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.12, 20), goldMat);
        crownBand.position.y = 0.31;
        head.add(crownBand);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const pt = makeMesh(new THREE.ConeGeometry(0.05, 0.15, 6), goldMat);
          pt.position.set(Math.cos(a) * 0.19, 0.42, Math.sin(a) * 0.19);
          head.add(pt);
          const gem = makeMesh(new THREE.SphereGeometry(0.02, 8, 8), highlightMat, false);
          gem.position.set(Math.cos(a) * 0.19, 0.495, Math.sin(a) * 0.19);
          head.add(gem);
        }
      } else if (oId === 'safari') {
        const hatMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.88 });
        const brim = makeMesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 28), hatMat);
        brim.position.y = 0.25;
        const dome = makeMesh(new THREE.SphereGeometry(0.25, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
        dome.position.y = 0.26;
        const band = makeMesh(new THREE.TorusGeometry(0.246, 0.022, 8, 24), darkMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 0.27;
        head.add(brim, dome, band);
      } else if (oId === 'ninja') {
        const band = makeMesh(new THREE.TorusGeometry(0.325, 0.048, 10, 28), new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.6 }));
        band.rotation.x = Math.PI / 2 - 0.1;
        band.position.y = 0.18;
        head.add(band);
        const plateGeo = createRoundedTrapezoidGeometry(0.22, 0.22, 0.078, 0.016, 0.028, 0.008);
        const plate = makeMesh(plateGeo, metalMat);
        plate.position.set(0, 0.21, 0.305);
        head.add(plate);
      } else if (oId === 'pirate' || oId === 'reef_pirate') {
        const hatMat = new THREE.MeshStandardMaterial({ color: oId === 'reef_pirate' ? 0x0f3d56 : 0x1f1918, roughness: 0.72 });
        const brim = makeMesh(new THREE.CylinderGeometry(0.42, 0.32, 0.14, 3), hatMat);
        brim.position.set(0, 0.31, 0.02);
        brim.rotation.y = Math.PI / 2;
        head.add(brim);
      } else if (oId === 'frost_viking') {
        const helmMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
        const dome = makeMesh(new THREE.SphereGeometry(0.26, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), helmMat);
        dome.position.y = 0.22;
        head.add(dome);
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
        for (const s of [-1, 1]) {
          const hornCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(s * 0.21, 0.25, 0.02),
            new THREE.Vector3(s * 0.32, 0.31, 0.03),
            new THREE.Vector3(s * 0.35, 0.44, 0.06),
          ]);
          const horn = makeMesh(createTaperedTubeGeometry(hornCurve, 10, 8, 0.052, 0.008), hornMat);
          head.add(horn);
        }
      }

      // Single seamless curved tapered tail with fluffy plume tip (zero gap!)
      const tail = new THREE.Group();
      tail.position.set(0, 0.56, -0.185);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0.02),
        new THREE.Vector3(0, -0.1, -0.22),
        new THREE.Vector3(0, -0.16, -0.44),
        new THREE.Vector3(0, -0.02, -0.62),
        new THREE.Vector3(0, 0.14, -0.68),
      ]);
      const tailBaseGeo = createTaperedTubeGeometry(
        tailCurve,
        22,
        12,
        0.105,
        0.048,
        pal.isReptile ? 0.01 : 0.022
      );
      const tailBody = makeMesh(tailBaseGeo, furMat);
      tail.add(tailBody);

      const tailTip = new THREE.Group();
      tailTip.position.set(0, 0.12, -0.67);
      const tipMat = new THREE.MeshPhysicalMaterial({
        color: pal.tailTip,
        roughness: 0.78,
        sheen: 0.45,
      });
      const tipPlume = makeMesh(new THREE.SphereGeometry(0.064, 14, 12), tipMat);
      tipPlume.scale.set(0.95, 1.5, 0.95);
      tipPlume.position.set(0, 0.045, -0.01);
      tipPlume.rotation.x = -0.35;
      tailTip.add(tipPlume);
      tail.add(tailTip);
      body.add(tail);

      // Mystical aura ring for premium skins
      let auraRing: THREE.Mesh | undefined;
      if (isShadow || isNeon || isEmerald || isLava || isStarKing || isCyberHoodie || isCloudRobe) {
        const auraColor = isShadow ? 0xa855f7 : isNeon || isCyberHoodie ? 0x22d3ee : isEmerald ? 0x34d399 : isStarKing ? 0xfde047 : isCloudRobe ? 0xbae6fd : 0xff6b2b;
        auraRing = makeMesh(
          new THREE.TorusGeometry(0.74, 0.022, 10, 42),
          new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.68 }),
          false
        );
        auraRing.rotation.x = Math.PI / 2 + 0.18;
        auraRing.position.y = 1.05;
        heroRoot.add(auraRing);
      }

      rig = {
        body,
        torso,
        head,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        tail,
        tailTip,
        leftLid,
        rightLid,
        leftEar,
        rightEar,
        leftWing,
        rightWing,
        leftString,
        rightString,
        cape,
        auraRing,
      };
    };

    // Orbit drag + head look pointer state
    let targetYaw = 0.18;
    let currentYaw = 0.18;
    let isDragging = false;
    let lastX = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;
    let blinkTimer = 2.6;
    let blinkAmount = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNormX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
      pointerNormY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
      if (isDragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        targetYaw += dx * 0.011;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      builtKey = '';
      builtMap = '';
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let lastW = 0;
    let lastH = 0;
    let resizeRafId = 0;
    let lastResizeCheck = 0;
    const resize = () => {
      const w = Math.max(100, Math.round(container.clientWidth));
      const h = Math.max(100, Math.round(container.clientHeight));
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.position.z = w < 420 ? 5.65 : 5.0;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        resize();
      });
    };
    resize();
    window.addEventListener('resize', scheduleResize);
    window.visualViewport?.addEventListener('resize', scheduleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let totalTime = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      totalTime += dt;

      if (now - lastResizeCheck >= 250) {
        lastResizeCheck = now;
        resize();
      }

      const { heroId: curHero, outfitId: curOutfit, mapId: curMap, onEmoteDone: doneCb } = propsRef.current;

      if (curMap !== builtMap) {
        builtMap = curMap;
        applyMapTheme(curMap);
      }
      const keyStr = `${curHero}|${curOutfit}`;
      if (keyStr !== builtKey) {
        builtKey = keyStr;
        buildHeroModel(curHero, curOutfit);
      }

      // Smooth orbit damping + gentle idle drift when not dragged
      if (!isDragging) {
        targetYaw += Math.sin(totalTime * 0.45) * 0.0008;
      }
      currentYaw += (targetYaw - currentYaw) * Math.min(1, dt * 8);
      heroRoot.rotation.y = currentYaw;

      // Floating motes rotation (zero allocations)
      motes.rotation.y = totalTime * 0.14;
      const posArr = moteGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        posArr[i * 3 + 1] += Math.sin(totalTime * 1.4 + moteSeeds[i]) * 0.0022;
      }
      moteGeo.attributes.position.needsUpdate = true;

      if (!rig) {
        renderer.render(scene, camera);
        return;
      }

      // Natural blinking
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkTimer = 2.6 + Math.random() * 2.8;
      }
      const blinkTarget = blinkTimer > 2.46 ? 1 : 0;
      blinkAmount += (blinkTarget - blinkAmount) * Math.min(1, dt * 24);
      const lidRotX = -0.82 + blinkAmount * 2.15;
      rig.leftLid.rotation.x = lidRotX;
      rig.rightLid.rotation.x = lidRotX;

      const em = emoteStateRef.current;
      em.elapsed += dt;

      // Reset pose targets
      let bodyY = 0;
      let torsoRotX = 0.03 + Math.sin(totalTime * 2.2) * 0.025;
      let torsoRotY = 0;
      let torsoRotZ = Math.sin(totalTime * 1.4) * 0.02;
      let lArmX = -0.12 + Math.sin(totalTime * 2.0) * 0.06;
      let lArmZ = -0.18;
      let rArmX = -0.12 - Math.sin(totalTime * 2.0) * 0.06;
      let rArmZ = 0.18;
      let lLegX = 0;
      let rLegX = 0;
      let headX = pointerNormY * 0.18;
      let headY = Math.max(-0.48, Math.min(0.48, pointerNormX * 0.42 - (currentYaw % (Math.PI * 2)) * 0.12));
      let headZ = Math.sin(totalTime * 1.3) * 0.04;
      let tailY = Math.sin(totalTime * 3.1) * 0.28;
      let slashOpacity = 0;

      if (em.kind === 'wave') {
        const p = em.elapsed;
        bodyY = Math.max(0, Math.sin(p * 6.5) * 0.08);
        rArmX = -2.45;
        rArmZ = 0.55 + Math.sin(p * 12) * 0.36;
        lArmZ = -0.3;
        headZ = -0.18 + Math.sin(p * 6) * 0.06;
        tailY = Math.sin(p * 9) * 0.42;
        if (p > 2.4 && doneCb) {
          em.kind = 'idle';
          doneCb();
        }
      } else if (em.kind === 'dance') {
        const p = em.elapsed;
        bodyY = Math.abs(Math.sin(p * 7.2)) * 0.22;
        torsoRotY = Math.sin(p * 3.6) * 0.35;
        torsoRotZ = Math.sin(p * 7.2) * 0.16;
        lArmX = -1.1 + Math.sin(p * 7.2) * 0.9;
        rArmX = -1.1 - Math.sin(p * 7.2) * 0.9;
        lArmZ = -0.45;
        rArmZ = 0.45;
        lLegX = Math.sin(p * 7.2) * 0.28;
        rLegX = -Math.sin(p * 7.2) * 0.28;
        tailY = Math.sin(p * 10) * 0.55;
        headZ = Math.cos(p * 7.2) * 0.14;
        if (p > 3.6 && doneCb) {
          em.kind = 'idle';
          doneCb();
        }
      } else if (em.kind === 'attack') {
        const p = em.elapsed;
        if (p < 0.24) {
          const t = p / 0.24;
          bodyY = -0.06 * t;
          torsoRotY = -0.55 * t;
          rArmX = -1.6 * t;
          rArmZ = 0.75 * t;
        } else if (p < 0.52) {
          const t = (p - 0.24) / 0.28;
          torsoRotY = -0.55 + 1.25 * t;
          torsoRotX = 0.28 * Math.sin(t * Math.PI);
          rArmX = -1.6 + 2.35 * t;
          rArmZ = 0.75 - 1.15 * t;
          slashOpacity = Math.sin(t * Math.PI) * 0.92;
          slashArc.rotation.z = 0.8 - t * 2.2;
          slashArc.rotation.y = 0.25;
        } else {
          const t = Math.min(1, (p - 0.52) / 0.45);
          torsoRotY = 0.7 * (1 - t);
        }
        if (p > 1.15 && doneCb) {
          em.kind = 'idle';
          doneCb();
        }
      } else if (em.kind === 'cheer') {
        const p = em.elapsed;
        bodyY = Math.abs(Math.sin(p * 8.4)) * 0.34;
        lArmX = -2.65;
        rArmX = -2.65;
        lArmZ = -0.45 + Math.sin(p * 11) * 0.2;
        rArmZ = 0.45 - Math.sin(p * 11) * 0.2;
        headX = -0.18;
        tailY = Math.sin(p * 12) * 0.52;
        if (p > 2.4 && doneCb) {
          em.kind = 'idle';
          doneCb();
        }
      } else {
        // Natural idle breathing + subtle weight shift
        const breath = Math.sin(totalTime * 2.1);
        rig.torso.scale.set(
          1 + breath * 0.02,
          1 - breath * 0.012,
          1 + breath * 0.022
        );
        bodyY = Math.sin(totalTime * 2.1) * 0.014;
        torsoRotZ = Math.sin(totalTime * 1.15) * 0.032;
      }

      rig.body.position.y = bodyY;
      rig.torso.rotation.set(torsoRotX, torsoRotY, torsoRotZ);
      rig.leftArm.rotation.set(lArmX, 0, lArmZ);
      rig.rightArm.rotation.set(rArmX, 0, rArmZ);
      rig.leftLeg.rotation.x = lLegX;
      rig.rightLeg.rotation.x = rLegX;
      rig.head.rotation.x += (headX - rig.head.rotation.x) * Math.min(1, dt * 10);
      rig.head.rotation.y += (headY - rig.head.rotation.y) * Math.min(1, dt * 10);
      rig.head.rotation.z += (headZ - rig.head.rotation.z) * Math.min(1, dt * 10);
      rig.tail.rotation.y = tailY;
      rig.tailTip.rotation.z = Math.sin(totalTime * 3.1 - 0.8) * 0.22;

      if (rig.leftWing && rig.rightWing) {
        const wingFlap =
          em.kind === 'cheer'
            ? Math.sin(em.elapsed * 11) * 0.45
            : em.kind === 'attack'
            ? 0.28
            : Math.sin(totalTime * 2.2) * 0.08;
        rig.leftWing.rotation.y = -0.42 - wingFlap;
        rig.rightWing.rotation.y = 0.42 + wingFlap;
        rig.leftWing.rotation.z = -0.22 - wingFlap * 0.25;
        rig.rightWing.rotation.z = 0.22 + wingFlap * 0.25;
      }

      if (rig.leftEar && rig.rightEar) {
        const earTwitch = Math.pow(Math.max(0, Math.sin(totalTime * 0.9)), 24) * 0.18;
        rig.leftEar.rotation.x = earTwitch * 0.5;
        rig.rightEar.rotation.x = -earTwitch * 0.35;
      }

      if (rig.leftString && rig.rightString) {
        rig.leftString.rotation.z = Math.sin(totalTime * 2.8) * 0.08 + torsoRotZ * 1.4;
        rig.rightString.rotation.z = -Math.sin(totalTime * 2.6 + 0.4) * 0.08 + torsoRotZ * 1.4;
        rig.leftString.rotation.x = Math.max(-0.35, -bodyY * 1.1);
        rig.rightString.rotation.x = Math.max(-0.35, -bodyY * 1.1);
      }
      if (rig.cape) {
        rig.cape.rotation.x = 0.2 + Math.sin(totalTime * 3.2) * 0.08 + bodyY * 0.5;
      }
      if (rig.auraRing) {
        rig.auraRing.rotation.z = totalTime * 1.1;
        rig.auraRing.position.y = 1.0 + Math.sin(totalTime * 2.4) * 0.08;
      }

      slashMat.opacity = slashOpacity;
      slashArc.visible = slashOpacity > 0.02;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      window.removeEventListener('resize', scheduleResize);
      window.visualViewport?.removeEventListener('resize', scheduleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject(heroRoot);
      disposeObject(stageGroup);
      slashGeo.dispose();
      slashMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className="rounded-3xl bg-[#2c1f14]/80 border border-amber-300/30 px-6 py-8 text-center">
          <div className="text-xl font-black text-amber-200">Dierenwacht 3D</div>
          <p className="mt-1 text-xs text-amber-100/75">
            3D-weergave niet beschikbaar op dit apparaat
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactief 3D-personage"
    />
  );
};
