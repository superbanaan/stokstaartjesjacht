import { useEffect, useRef } from 'react';
import { drawHeroPortrait, drawRescueAnimal } from '../game/drawAnimals';
import { AnimalKind, HeroId, OutfitId } from '../game/types';

interface HeroAvatarProps {
  heroId: HeroId;
  size?: number;
  className?: string;
  blurred?: boolean;
  outfit?: OutfitId;
}

export function HeroAvatar({
  heroId,
  size = 48,
  className = '',
  blurred = false,
  outfit = 'default',
}: HeroAvatarProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHeroPortrait(ctx, heroId, size, outfit);
  }, [heroId, size, outfit]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        filter: blurred ? 'blur(5.5px) grayscale(0.8)' : undefined,
        opacity: blurred ? 0.42 : undefined,
      }}
      className={`shrink-0 transition-[filter,opacity] ${className}`}
      aria-hidden="true"
    />
  );
}

interface AnimalAvatarProps {
  kind: AnimalKind;
  size?: number;
  className?: string;
}

export function AnimalAvatar({ kind, size = 64, className = '' }: AnimalAvatarProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2 + 4);
    const sc = size / 82;
    ctx.scale(sc, sc);
    drawRescueAnimal(ctx, kind, 0.3, false);
    ctx.restore();
  }, [kind, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
