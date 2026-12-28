export type SeasonId =
  | 'kerst'
  | 'oud_nieuw'
  | 'winter'
  | 'lente'
  | 'pasen'
  | 'zomer'
  | 'herfst'
  | 'halloween';

export interface SeasonTheme {
  id: SeasonId;
  label: string;
  accentHex: string;
  secondaryHex: string;
  overlayGradient: string;
  particleKind: 'snow' | 'confetti' | 'petal' | 'spark' | 'leaf';
  particleColors: string[];
  moteColorHex: number;
  ringGlowHex: number;
  ambientLightHex: number;
  hasLights: boolean;
  hasTrees: boolean;
  lightColors: string[];
  emoji: string;
}

export function getCurrentSeasonTheme(date: Date = new Date()): SeasonTheme {
  const month = date.getMonth() + 1; // 1–12
  const day = date.getDate();

  // Kerst: 1 t/m 29 december
  if (month === 12 && day <= 29) {
    return {
      id: 'kerst',
      label: 'Kerstsfeer',
      accentHex: '#F87171',
      secondaryHex: '#4ADE80',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(254, 243, 199, 0.14) 0%, rgba(220, 38, 38, 0.08) 38%, rgba(15, 23, 42, 0.22) 100%)',
      particleKind: 'snow',
      particleColors: ['#FFFFFF', '#E0F2FE', '#FEF3C7'],
      moteColorHex: 0xffffff,
      ringGlowHex: 0xfde047,
      ambientLightHex: 0xdbeafe,
      hasLights: true,
      hasTrees: true,
      lightColors: ['#EF4444', '#FDE047', '#22C55E', '#38BDF8', '#F97316'],
      emoji: '🎄',
    };
  }

  // Oud & Nieuw: 30 december t/m 4 januari
  if ((month === 12 && day >= 30) || (month === 1 && day <= 4)) {
    return {
      id: 'oud_nieuw',
      label: 'Oud & Nieuw',
      accentHex: '#FDE047',
      secondaryHex: '#38BDF8',
      overlayGradient:
        'radial-gradient(ellipse at 50% 10%, rgba(253, 224, 71, 0.16) 0%, rgba(56, 189, 248, 0.08) 44%, rgba(15, 23, 42, 0.28) 100%)',
      particleKind: 'confetti',
      particleColors: ['#FDE047', '#38BDF8', '#F472B6', '#4ADE80', '#FFFFFF'],
      moteColorHex: 0xfde047,
      ringGlowHex: 0x38bdf8,
      ambientLightHex: 0xfef08a,
      hasLights: true,
      hasTrees: false,
      lightColors: ['#FDE047', '#38BDF8', '#F472B6', '#FFFFFF'],
      emoji: '✨',
    };
  }

  // Winter: januari–februari
  if (month === 1 || month === 2) {
    return {
      id: 'winter',
      label: 'Wintersfeer',
      accentHex: '#BAE6FD',
      secondaryHex: '#E0F2FE',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(186, 230, 253, 0.16) 0%, rgba(56, 189, 248, 0.07) 45%, rgba(12, 24, 42, 0.2) 100%)',
      particleKind: 'snow',
      particleColors: ['#FFFFFF', '#E0F2FE', '#BAE6FD'],
      moteColorHex: 0xe0f2fe,
      ringGlowHex: 0x7dd3fc,
      ambientLightHex: 0xcbe8ff,
      hasLights: false,
      hasTrees: false,
      lightColors: [],
      emoji: '❄️',
    };
  }

  // Pasen: begin april (eenvoudige benadering 1–14 april)
  if (month === 4 && day <= 14) {
    return {
      id: 'pasen',
      label: 'Paassfeer',
      accentHex: '#F9A8D4',
      secondaryHex: '#FDE68A',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(253, 230, 138, 0.14) 0%, rgba(249, 168, 212, 0.09) 45%, rgba(0, 0, 0, 0) 100%)',
      particleKind: 'petal',
      particleColors: ['#FDE68A', '#F9A8D4', '#A7F3D0', '#BFDBFE'],
      moteColorHex: 0xfde68a,
      ringGlowHex: 0xf9a8d4,
      ambientLightHex: 0xfff7ed,
      hasLights: false,
      hasTrees: false,
      lightColors: [],
      emoji: '🌷',
    };
  }

  // Lente: maart–mei
  if (month >= 3 && month <= 5) {
    return {
      id: 'lente',
      label: 'Lentesfeer',
      accentHex: '#F9A8D4',
      secondaryHex: '#86EFAC',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(254, 205, 211, 0.12) 0%, rgba(134, 239, 172, 0.07) 48%, rgba(0, 0, 0, 0) 100%)',
      particleKind: 'petal',
      particleColors: ['#FBCFE8', '#FDE68A', '#FFFFFF'],
      moteColorHex: 0xfbcfe8,
      ringGlowHex: 0x86efac,
      ambientLightHex: 0xfff1f2,
      hasLights: false,
      hasTrees: false,
      lightColors: [],
      emoji: '🌸',
    };
  }

  // Zomer: juni–augustus
  if (month >= 6 && month <= 8) {
    return {
      id: 'zomer',
      label: 'Zomersfeer',
      accentHex: '#FCD34D',
      secondaryHex: '#38BDF8',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(252, 211, 77, 0.18) 0%, rgba(249, 115, 22, 0.06) 46%, rgba(0, 0, 0, 0) 100%)',
      particleKind: 'spark',
      particleColors: ['#FDE68A', '#FCD34D', '#FED7AA'],
      moteColorHex: 0xfde047,
      ringGlowHex: 0xfb923c,
      ambientLightHex: 0xfef3c7,
      hasLights: false,
      hasTrees: false,
      lightColors: [],
      emoji: '☀️',
    };
  }

  // Halloween: 24–31 oktober
  if (month === 10 && day >= 24) {
    return {
      id: 'halloween',
      label: 'Halloween',
      accentHex: '#FB923C',
      secondaryHex: '#C084FC',
      overlayGradient:
        'radial-gradient(ellipse at 50% 0%, rgba(192, 132, 252, 0.14) 0%, rgba(251, 146, 60, 0.11) 45%, rgba(10, 5, 18, 0.28) 100%)',
      particleKind: 'leaf',
      particleColors: ['#FB923C', '#C084FC', '#FDE047'],
      moteColorHex: 0xfb923c,
      ringGlowHex: 0xc084fc,
      ambientLightHex: 0xe9d5ff,
      hasLights: true,
      hasTrees: false,
      lightColors: ['#FB923C', '#A855F7', '#FDE047'],
      emoji: '🎃',
    };
  }

  // Herfst: september–november
  return {
    id: 'herfst',
    label: 'Herfstsfeer',
    accentHex: '#F59E0B',
    secondaryHex: '#EA580C',
    overlayGradient:
      'radial-gradient(ellipse at 50% 0%, rgba(245, 158, 11, 0.14) 0%, rgba(234, 88, 12, 0.08) 48%, rgba(28, 14, 6, 0.16) 100%)',
    particleKind: 'leaf',
    particleColors: ['#F59E0B', '#EA580C', '#DC2626', '#FCD34D'],
    moteColorHex: 0xf59e0b,
    ringGlowHex: 0xea580c,
    ambientLightHex: 0xffedd5,
    hasLights: false,
    hasTrees: false,
    lightColors: [],
    emoji: '🍂',
  };
}
