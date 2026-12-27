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

function createFurTexture(baseHex: number, stripeHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  const sCol = new THREE.Color(stripeHex);
  const darkHex = `#${sCol.getHexString()}`;
  // Soft organic dorsal bands
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = darkHex;
  for (let y = 34; y < 230; y += 44) {
    ctx.beginPath();
    ctx.ellipse(128, y, 120, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine directional fur strokes
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const light = Math.random() > 0.45;
    ctx.fillStyle = light ? '#ffffff' : darkHex;
    ctx.fillRect(x, y, 1.2, 5 + Math.random() * 4);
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

    const fill = new THREE.DirectionalLight(0x9bd2ff, 0.65);
    fill.position.set(-2.6, 1.6, 3.0);
    scene.add(fill);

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

      const furTex = createFurTexture(furColor, darkColor);
      furTex.anisotropy = maxAniso;
      const furMat = new THREE.MeshStandardMaterial({
        map: furTex,
        roughness: isGolden || isStarKing || oId === 'sky_armor' ? 0.26 : 0.78,
        metalness: isGolden || isStarKing || oId === 'sky_armor' ? 0.72 : 0.04,
        emissive: isShadow ? 0x2f1557 : oId === 'neon_glow' ? 0x052e38 : oId === 'sky_armor' ? 0x1d4ed8 : isEmerald ? 0x0b4a30 : isLava ? 0x3b0f05 : isStarKing ? 0x312e81 : 0x000000,
        emissiveIntensity: isShadow || oId === 'neon_glow' || oId === 'sky_armor' || isEmerald || isLava || isStarKing ? 0.52 : 0,
      });

      const bellyMat = new THREE.MeshStandardMaterial({
        color: bellyColor,
        roughness: isGolden ? 0.3 : 0.85,
        metalness: isGolden ? 0.6 : 0.02,
      });
      const darkMat = new THREE.MeshStandardMaterial({
        color: darkColor,
        roughness: 0.72,
        metalness: 0.08,
      });
      const noseMat = new THREE.MeshStandardMaterial({
        color: pal.nose,
        roughness: 0.22,
        metalness: 0.2,
      });
      const eyeRingMat = new THREE.MeshStandardMaterial({
        color: pal.eyeRing,
        roughness: 0.72,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: isNeon ? 0x40f2ff : isLava ? 0xffa033 : 0x0e0c0a,
        roughness: 0.08,
        metalness: 0.25,
        emissive: isNeon ? 0x00d9ff : isLava ? 0xff5a1f : 0x000000,
        emissiveIntensity: isNeon || isLava ? 0.85 : 0,
      });
      const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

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

      // Legs + paws standing squarely on y=0
      const makeLeg = (side: number) => {
        const g = new THREE.Group();
        g.position.set(side * 0.22, 0.42, 0.04);
        const thigh = makeMesh(new THREE.CapsuleGeometry(0.115, 0.16, 6, 12), furMat);
        thigh.position.y = -0.14;
        g.add(thigh);
        const foot = makeMesh(new THREE.SphereGeometry(0.135, 14, 12), darkMat);
        foot.scale.set(0.92, 0.56, 1.45);
        foot.position.set(0, -0.34, 0.09);
        g.add(foot);
        // Tiny claws
        for (let c = -1; c <= 1; c++) {
          const claw = makeMesh(new THREE.ConeGeometry(0.022, 0.075, 6), noseMat);
          claw.rotation.x = Math.PI * 0.45;
          claw.position.set(c * 0.055, -0.37, 0.25);
          g.add(claw);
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
      const hoodieMat = new THREE.MeshStandardMaterial({
        map: fleeceTex,
        color: isCyberHoodie ? 0x626b78 : 0x8f959e,
        roughness: isCyberHoodie ? 0.65 : 0.92,
        metalness: isCyberHoodie ? 0.22 : 0.03,
      });
      const orangeAccentMat = new THREE.MeshStandardMaterial({
        color: isCyberHoodie ? 0x22d3ee : 0xff6b1a,
        roughness: isCyberHoodie ? 0.3 : 0.58,
        metalness: isCyberHoodie ? 0.25 : 0.06,
        emissive: isCyberHoodie ? 0x0891b2 : 0x000000,
        emissiveIntensity: isCyberHoodie ? 0.65 : 0,
      });
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xdce2e8,
        roughness: 0.24,
        metalness: 0.85,
      });

      if (isHoodie) {
        // Sculpted heather-grey hoodie body
        const hTorso = makeMesh(new THREE.CapsuleGeometry(0.365, 0.52, 10, 20), hoodieMat);
        hTorso.scale.set(1.06, 1.0, 0.92);
        torso.add(hTorso);

        // Orange ribbed bottom waistband hem
        const hem = makeMesh(new THREE.CylinderGeometry(0.365, 0.34, 0.13, 24), orangeAccentMat);
        hem.scale.set(1.06, 1, 0.92);
        hem.position.y = -0.39;
        torso.add(hem);

        // Front kangaroo pocket with subtle raised rim
        const pocket = makeMesh(new THREE.BoxGeometry(0.46, 0.24, 0.14), hoodieMat);
        pocket.position.set(0, -0.17, 0.295);
        torso.add(pocket);
        const pocketTrim = makeMesh(new THREE.BoxGeometry(0.47, 0.028, 0.15), orangeAccentMat);
        pocketTrim.position.set(0, -0.055, 0.295);
        torso.add(pocketTrim);

        // Center silver zipper track
        const zipper = makeMesh(new THREE.BoxGeometry(0.03, 0.72, 0.035), metalMat);
        zipper.position.set(0, 0.02, 0.335);
        torso.add(zipper);
        const zipPull = makeMesh(new THREE.BoxGeometry(0.048, 0.075, 0.048), orangeAccentMat);
        zipPull.position.set(0, 0.28, 0.352);
        torso.add(zipPull);

        // Crisp orange diamond chest emblem (Dierenwacht badge)
        const emblem = makeMesh(new THREE.OctahedronGeometry(0.072, 0), orangeAccentMat);
        emblem.scale.set(1, 1, 0.35);
        emblem.position.set(0.18, 0.18, 0.325);
        torso.add(emblem);
        const emblemCore = makeMesh(new THREE.SphereGeometry(0.026, 8, 8), highlightMat);
        emblemCore.position.set(0.18, 0.18, 0.352);
        torso.add(emblemCore);

        // Soft thick folded collar cowl around neck
        const collar = makeMesh(new THREE.TorusGeometry(0.32, 0.105, 12, 24), hoodieMat);
        collar.rotation.x = Math.PI / 2 - 0.14;
        collar.position.set(0, 0.43, -0.02);
        torso.add(collar);
        const innerCollar = makeMesh(new THREE.TorusGeometry(0.285, 0.048, 10, 22), orangeAccentMat);
        innerCollar.rotation.x = Math.PI / 2 - 0.14;
        innerCollar.position.set(0, 0.455, -0.01);
        torso.add(innerCollar);
      } else {
        // Natural sculpted animal torso
        const core = makeMesh(new THREE.CapsuleGeometry(0.33, 0.56, 10, 18), furMat);
        core.scale.set(1.02, 1.0, 0.88);
        torso.add(core);
        const belly = makeMesh(new THREE.CapsuleGeometry(0.23, 0.46, 8, 16), bellyMat);
        belly.scale.set(0.95, 0.96, 0.55);
        belly.position.set(0, -0.02, 0.19);
        torso.add(belly);

        // Optional turtle shell on back
        if (pal.hasShell) {
          const shellMat = new THREE.MeshStandardMaterial({
            color: 0x2f5e42,
            roughness: 0.45,
            metalness: 0.15,
          });
          const shell = makeMesh(new THREE.SphereGeometry(0.42, 18, 14), shellMat);
          shell.scale.set(0.95, 1.05, 0.55);
          shell.position.set(0, 0.04, -0.22);
          torso.add(shell);
        }

        // Non-hoodie outfit body layers
        if (oId === 'safari') {
          const vestMat = new THREE.MeshStandardMaterial({ color: 0x6e7342, roughness: 0.85 });
          const vest = makeMesh(new THREE.CylinderGeometry(0.35, 0.34, 0.6, 18), vestMat);
          vest.scale.set(1.03, 1, 0.92);
          torso.add(vest);
        } else if (oId === 'arctic_coat') {
          const coatMat = new THREE.MeshStandardMaterial({ color: 0x3b76a8, roughness: 0.78 });
          const coat = makeMesh(new THREE.CapsuleGeometry(0.37, 0.54, 8, 18), coatMat);
          coat.scale.set(1.06, 1, 0.94);
          torso.add(coat);
          const furTrim = makeMesh(new THREE.TorusGeometry(0.31, 0.085, 10, 22), new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.95 }));
          furTrim.rotation.x = Math.PI / 2;
          furTrim.position.y = 0.41;
          torso.add(furTrim);
        } else if (oId === 'samurai' || isLava) {
          const armorMat = new THREE.MeshStandardMaterial({
            color: isLava ? 0x261d1c : 0x992020,
            roughness: 0.32,
            metalness: 0.58,
            emissive: isLava ? 0xff4500 : 0x000000,
            emissiveIntensity: isLava ? 0.35 : 0,
          });
          const plate = makeMesh(new THREE.BoxGeometry(0.7, 0.52, 0.58), armorMat);
          plate.position.set(0, 0.08, 0.01);
          torso.add(plate);
        } else if (oId === 'pirate') {
          const sashMat = new THREE.MeshStandardMaterial({ color: 0xc2252c, roughness: 0.7 });
          const sash = makeMesh(new THREE.TorusGeometry(0.33, 0.06, 8, 22), sashMat);
          sash.rotation.x = Math.PI / 2 + 0.12;
          sash.position.y = -0.22;
          torso.add(sash);
        } else if (oId === 'neon_glow') {
          const neonMat = new THREE.MeshBasicMaterial({ color: 0x2beeff });
          const strip = makeMesh(new THREE.TorusGeometry(0.33, 0.025, 8, 24), neonMat, false);
          strip.rotation.x = Math.PI / 2;
          strip.position.y = 0.06;
          torso.add(strip);
        }
      }

      // Drawstrings on hoodie (pivoted so they physically sway!)
      let leftString: THREE.Group | undefined;
      let rightString: THREE.Group | undefined;
      if (isHoodie) {
        const makeString = (side: number) => {
          const sg = new THREE.Group();
          sg.position.set(side * 0.11, 0.39, 0.33);
          const cord = makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), orangeAccentMat, false);
          cord.position.y = -0.17;
          sg.add(cord);
          const aglet = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.055, 8), metalMat, false);
          aglet.position.y = -0.35;
          sg.add(aglet);
          torso.add(sg);
          return sg;
        };
        leftString = makeString(-1);
        rightString = makeString(1);
      }

      // Flowing cape for Red Cape, Royal, Swamp Cloak
      let cape: THREE.Mesh | undefined;
      if (oId === 'red_cape' || oId === 'royal' || oId === 'swamp_cloak' || isCloudRobe || isStarKing) {
        const capeColor = oId === 'royal' ? 0x5c238f : oId === 'swamp_cloak' ? 0x2b5739 : isCloudRobe ? 0xe0f2fe : isStarKing ? 0x312e81 : 0xc92a2a;
        const capeMat = new THREE.MeshStandardMaterial({
          color: capeColor,
          roughness: isStarKing ? 0.4 : 0.78,
          side: THREE.DoubleSide,
          emissive: isStarKing ? 0x4338ca : isCloudRobe ? 0x38bdf8 : 0x000000,
          emissiveIntensity: isStarKing ? 0.35 : isCloudRobe ? 0.16 : 0,
        });
        cape = makeMesh(new THREE.BoxGeometry(0.68, 0.92, 0.04), capeMat);
        cape.position.set(0, -0.05, -0.33);
        cape.rotation.x = 0.18;
        torso.add(cape);
        const clasp = makeMesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffc83b, metalness: 0.85, roughness: 0.22 }));
        clasp.position.set(0, 0.36, 0.31);
        torso.add(clasp);
      }

      // Arms + articulated paws (hoodie sleeves + orange cuffs!)
      const makeArm = (side: number) => {
        const g = new THREE.Group();
        g.position.set(side * 0.42, 0.28, 0.04);
        const upperMat = isHoodie ? hoodieMat : furMat;
        const upper = makeMesh(new THREE.CapsuleGeometry(0.115, 0.34, 8, 12), upperMat);
        upper.position.set(side * 0.04, -0.2, 0.04);
        upper.rotation.z = side * 0.16;
        g.add(upper);

        if (isHoodie) {
          const cuff = makeMesh(new THREE.CylinderGeometry(0.118, 0.105, 0.085, 16), orangeAccentMat);
          cuff.position.set(side * 0.078, -0.39, 0.05);
          cuff.rotation.z = side * 0.16;
          g.add(cuff);
        }

        const paw = makeMesh(new THREE.SphereGeometry(0.105, 12, 10), darkMat);
        paw.position.set(side * 0.09, -0.49, 0.07);
        g.add(paw);
        return g;
      };
      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);
      torso.add(leftArm, rightArm);

      // Head group
      const head = new THREE.Group();
      head.position.set(0, 0.68, 0.02);
      torso.add(head);

      const skull = makeMesh(new THREE.SphereGeometry(0.32, 20, 18), furMat);
      skull.scale.set(1.06, 0.96, 1.04);
      head.add(skull);

      // Cheek ruff / light face mask
      const faceMask = makeMesh(new THREE.SphereGeometry(0.24, 16, 14), bellyMat);
      faceMask.scale.set(1.02, 0.85, 0.72);
      faceMask.position.set(0, -0.04, 0.17);
      head.add(faceMask);

      // Raised hood cowl framing the BACK, TOP, and SIDES of the head —
      // leaving the entire +Z face, eyes, and snout completely unobstructed!
      if (isHoodie) {
        const hoodShellMat = hoodieMat.clone();
        hoodShellMat.side = THREE.DoubleSide;
        const hoodShell = makeMesh(
          new THREE.SphereGeometry(0.39, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
          hoodShellMat
        );
        // Rotate pole (+Y) straight backward (-Z) so the opening faces the camera (+Z)
        hoodShell.rotation.x = -Math.PI * 0.5;
        hoodShell.position.set(0, 0.03, -0.02);
        hoodShell.scale.set(1.06, 1.04, 1.08);
        head.add(hoodShell);

        // Bright orange inner hood rim framing forehead and cheeks
        const hoodRim = makeMesh(
          new THREE.TorusGeometry(0.372, 0.044, 12, 28, Math.PI * 1.36),
          orangeAccentMat
        );
        hoodRim.rotation.z = -Math.PI * 0.18;
        hoodRim.position.set(0, 0.03, 0.048);
        hoodRim.scale.set(1.04, 1.02, 1);
        head.add(hoodRim);
      }

      // Snout / Beak
      if (pal.isBird) {
        const beak = makeMesh(new THREE.ConeGeometry(0.11, 0.29, 8), noseMat);
        beak.rotation.x = Math.PI / 2 + 0.12;
        beak.position.set(0, -0.03, 0.42);
        head.add(beak);
      } else {
        const snout = makeMesh(
          new THREE.CapsuleGeometry(0.115, 0.14 * pal.snoutLen, 8, 12),
          bellyMat
        );
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(1.05, 1, 0.78);
        snout.position.set(0, -0.065, 0.26 + (pal.snoutLen - 1) * 0.09);
        head.add(snout);

        const nose = makeMesh(new THREE.SphereGeometry(0.068, 12, 10), noseMat);
        nose.scale.set(1.22, 0.85, 0.9);
        nose.position.set(0, -0.015, 0.37 + (pal.snoutLen - 1) * 0.15);
        head.add(nose);
      }

      // Dark iconic eye patches + glossy eyes + specular catchlight + blinking lids
      const makeEye = (side: number) => {
        const ring = makeMesh(new THREE.SphereGeometry(0.098, 14, 12), eyeRingMat);
        ring.scale.set(1.18, 0.92, 0.45);
        ring.position.set(side * 0.135, 0.075, 0.265);
        head.add(ring);

        const eye = makeMesh(new THREE.SphereGeometry(0.062, 14, 12), eyeMat);
        eye.position.set(side * 0.135, 0.078, 0.298);
        head.add(eye);

        const glint = makeMesh(new THREE.SphereGeometry(0.02, 8, 8), highlightMat, false);
        glint.position.set(side * 0.135 + 0.022, 0.102, 0.348);
        head.add(glint);

        const lid = makeMesh(new THREE.SphereGeometry(0.072, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), furMat, false);
        lid.position.set(side * 0.135, 0.088, 0.302);
        lid.scale.y = 0.05;
        head.add(lid);
        return lid;
      };
      const leftLid = makeEye(-1);
      const rightLid = makeEye(1);

      // Ears
      if (!pal.isBird && !pal.hasShell) {
        const earInnerMat = new THREE.MeshStandardMaterial({ color: pal.earInner, roughness: 0.78 });
        for (const side of [-1, 1]) {
          const earG = new THREE.Group();
          earG.position.set(side * 0.295, isHoodie ? 0.17 : 0.24, isHoodie ? 0.06 : -0.02);
          earG.rotation.z = side * (pal.earScale[1] > 1.3 ? 0.38 : 0.65);
          const outer = makeMesh(new THREE.SphereGeometry(0.11, 12, 10), darkMat);
          outer.scale.set(pal.earScale[0], pal.earScale[1], pal.earScale[2]);
          earG.add(outer);
          const inner = makeMesh(new THREE.SphereGeometry(0.072, 10, 8), earInnerMat);
          inner.scale.set(pal.earScale[0] * 0.9, pal.earScale[1] * 0.85, pal.earScale[2] * 0.6);
          inner.position.set(0, -0.01, 0.032);
          earG.add(inner);
          head.add(earG);
        }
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
        const crownBand = makeMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.12, 16), goldMat);
        crownBand.position.y = 0.31;
        head.add(crownBand);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const pt = makeMesh(new THREE.ConeGeometry(0.05, 0.15, 6), goldMat);
          pt.position.set(Math.cos(a) * 0.19, 0.42, Math.sin(a) * 0.19);
          head.add(pt);
        }
      } else if (oId === 'safari') {
        const hatMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.88 });
        const brim = makeMesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 24), hatMat);
        brim.position.y = 0.25;
        const dome = makeMesh(new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
        dome.position.y = 0.26;
        head.add(brim, dome);
      } else if (oId === 'ninja') {
        const band = makeMesh(new THREE.TorusGeometry(0.32, 0.048, 8, 24), new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.6 }));
        band.rotation.x = Math.PI / 2 - 0.1;
        band.position.y = 0.18;
        head.add(band);
        const plate = makeMesh(new THREE.BoxGeometry(0.22, 0.075, 0.04), metalMat);
        plate.position.set(0, 0.21, 0.31);
        head.add(plate);
      } else if (oId === 'pirate' || oId === 'reef_pirate') {
        const hatMat = new THREE.MeshStandardMaterial({ color: oId === 'reef_pirate' ? 0x0f3d56 : 0x1f1918, roughness: 0.72 });
        const brim = makeMesh(new THREE.CylinderGeometry(0.42, 0.32, 0.14, 3), hatMat);
        brim.position.set(0, 0.31, 0.02);
        brim.rotation.y = Math.PI / 2;
        head.add(brim);
      } else if (oId === 'frost_viking') {
        const helmMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
        const dome = makeMesh(new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), helmMat);
        dome.position.y = 0.22;
        head.add(dome);
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
        for (const s of [-1, 1]) {
          const horn = makeMesh(new THREE.ConeGeometry(0.055, 0.22, 8), hornMat);
          horn.position.set(s * 0.28, 0.31, 0.02);
          horn.rotation.z = s * -0.75;
          head.add(horn);
        }
      }

      // Balancing multi-segment tail
      const tail = new THREE.Group();
      tail.position.set(0, 0.56, -0.26);
      const t1 = makeMesh(new THREE.CapsuleGeometry(0.088, 0.45, 6, 10), furMat);
      t1.rotation.x = -0.82;
      t1.position.set(0, -0.1, -0.24);
      tail.add(t1);

      const tailTip = new THREE.Group();
      tailTip.position.set(0, -0.24, -0.44);
      const tipMesh = makeMesh(
        new THREE.CapsuleGeometry(0.068, 0.32, 6, 10),
        new THREE.MeshStandardMaterial({ color: pal.tailTip, roughness: 0.75 })
      );
      tipMesh.rotation.x = -1.25;
      tipMesh.position.set(0, -0.02, -0.18);
      tailTip.add(tipMesh);
      tail.add(tailTip);
      body.add(tail);

      // Mystical aura ring for premium skins
      let auraRing: THREE.Mesh | undefined;
      if (isShadow || isNeon || isEmerald || isLava || isStarKing || isCyberHoodie || isCloudRobe) {
        const auraColor = isShadow ? 0xa855f7 : isNeon || isCyberHoodie ? 0x22d3ee : isEmerald ? 0x34d399 : isStarKing ? 0xfde047 : isCloudRobe ? 0xbae6fd : 0xff6b2b;
        auraRing = makeMesh(
          new THREE.TorusGeometry(0.72, 0.024, 8, 36),
          new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.7 }),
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
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let totalTime = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      totalTime += dt;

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
      rig.leftLid.scale.y = 0.05 + blinkAmount * 0.92;
      rig.rightLid.scale.y = 0.05 + blinkAmount * 0.92;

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
        // Gentle idle breathing
        rig.torso.scale.set(
          1 + Math.sin(totalTime * 2.2) * 0.015,
          1 - Math.sin(totalTime * 2.2) * 0.01,
          1 + Math.sin(totalTime * 2.2) * 0.018
        );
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
      rig.tailTip.rotation.y = Math.sin(totalTime * 3.1 - 0.8) * 0.28;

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
      ro.disconnect();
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
