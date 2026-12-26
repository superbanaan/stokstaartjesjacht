import React from 'react';
import {
  Compass,
  Crown,
  Flame,
  Gem,
  Moon,
  PawPrint,
  Shield,
  Sparkles,
  Star,
  Sword,
  Zap,
} from 'lucide-react';
import { PROFILE_ICONS } from '../game/catalog';
import { AvatarIconId } from '../game/types';

interface ProfileIconProps {
  iconId?: AvatarIconId | string;
  size?: number;
  className?: string;
}

export const ProfileIcon: React.FC<ProfileIconProps> = ({
  iconId = 'meerkat',
  size = 20,
  className = '',
}) => {
  const def = PROFILE_ICONS.find((i) => i.id === iconId) ?? PROFILE_ICONS[0];
  const color = def.color;

  switch (def.id) {
    case 'meerkat':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="6" cy="7.5" r="2.2" fill="#5A391E" />
          <circle cx="18" cy="7.5" r="2.2" fill="#5A391E" />
          <ellipse cx="12" cy="12.8" rx="6.2" ry="6.8" fill={color} />
          <ellipse cx="12" cy="14.5" rx="3.4" ry="3.6" fill="#F2DEC1" />
          <ellipse cx="9.2" cy="11.2" rx="1.9" ry="1.5" fill="#2A1B12" />
          <ellipse cx="14.8" cy="11.2" rx="1.9" ry="1.5" fill="#2A1B12" />
          <circle cx="9.2" cy="11.2" r="0.7" fill="#FFF" />
          <circle cx="14.8" cy="11.2" r="0.7" fill="#FFF" />
          <ellipse cx="12" cy="14" rx="1.15" ry="0.85" fill="#1B120C" />
          <path d="M9.5 16.4c1.2 1.1 3.8 1.1 5 0" stroke="#4D2F18" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'banana':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M16.5 4.2c1.1 5.6-1.2 11.7-7.1 14.3-2.1.9-4.1.9-5.3.4 2.7-.8 5.2-2.6 7-5.1 2-2.8 3.2-6.2 3.3-9.3l2.1-.3Z"
            fill={color}
            stroke="#8B5E08"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M14.7 4.4l2.2-.8" stroke="#5A391E" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'crown':
      return <Crown size={size} style={{ color }} className={className} />;
    case 'shield':
      return <Shield size={size} style={{ color }} className={className} />;
    case 'flame':
      return <Flame size={size} style={{ color }} className={className} />;
    case 'crystal':
      return <Gem size={size} style={{ color }} className={className} />;
    case 'paw':
      return <PawPrint size={size} style={{ color }} className={className} />;
    case 'sword':
      return <Sword size={size} style={{ color }} className={className} />;
    case 'moon':
      return <Moon size={size} style={{ color }} className={className} />;
    case 'bolt':
      return <Zap size={size} style={{ color }} className={className} />;
    case 'compass':
      return <Compass size={size} style={{ color }} className={className} />;
    case 'star':
      return <Star size={size} style={{ color }} className={className} />;
    default:
      return <Sparkles size={size} style={{ color }} className={className} />;
  }
};
