import React from 'react';
import { PROFILE_ICONS } from '../game/catalog';
import { AvatarIconId } from '../game/types';

interface ProfileIconProps {
  iconId?: AvatarIconId | string;
  size?: number;
  className?: string;
}

/**
 * High-contrast, richly illustrated vector player pictograms (18 total).
 * Includes the signature grey-hoodie meerkat icon matching the app emblem.
 */
export const ProfileIcon: React.FC<ProfileIconProps> = ({
  iconId = 'hoodie_meerkat',
  size = 22,
  className = '',
}) => {
  const def = PROFILE_ICONS.find((i) => i.id === iconId) ?? PROFILE_ICONS[0];
  const c = def.color;

  switch (def.id) {
    case 'hoodie_meerkat':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#3D2414" />
          <path d="M5 24c0-7.2 4.9-14 11-14s11 6.8 11 14v5H5v-5Z" fill="#7E858E" stroke="#4D535B" strokeWidth="1.2" />
          <path d="M8.5 23.5c0-5.4 3.4-9.8 7.5-9.8s7.5 4.4 7.5 9.8" stroke="#FF7A26" strokeWidth="2.1" strokeLinecap="round" />
          <ellipse cx="16" cy="20.5" rx="6.4" ry="6.2" fill="#D9A366" />
          <ellipse cx="16" cy="22.3" rx="3.8" ry="3.2" fill="#F6E5C9" />
          <ellipse cx="13.2" cy="19.1" rx="2.0" ry="1.5" fill="#2A1910" />
          <ellipse cx="18.8" cy="19.1" rx="2.0" ry="1.5" fill="#2A1910" />
          <circle cx="13.2" cy="19.1" r="0.8" fill="#FFFFFF" />
          <circle cx="18.8" cy="19.1" r="0.8" fill="#FFFFFF" />
          <ellipse cx="16" cy="21.7" rx="1.25" ry="0.9" fill="#18100A" />
          <path d="M13.5 23.9c1.2 1.1 3.8 1.1 5 0" stroke="#4D2F18" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M11.6 26.8v3M20.4 26.8v3" stroke="#FF7A26" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'meerkat':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="8" cy="9.5" r="3.2" fill="#5A391E" />
          <circle cx="24" cy="9.5" r="3.2" fill="#5A391E" />
          <ellipse cx="16" cy="17" rx="8.4" ry="9.2" fill={c} stroke="#6E4419" strokeWidth="1.2" />
          <ellipse cx="16" cy="19.5" rx="4.7" ry="4.5" fill="#F4E2C5" />
          <ellipse cx="12.2" cy="14.9" rx="2.5" ry="2.0" fill="#2B1A10" />
          <ellipse cx="19.8" cy="14.9" rx="2.5" ry="2.0" fill="#2B1A10" />
          <circle cx="12.2" cy="14.8" r="0.95" fill="#FFF" />
          <circle cx="19.8" cy="14.8" r="0.95" fill="#FFF" />
          <ellipse cx="16" cy="18.7" rx="1.55" ry="1.15" fill="#1B120C" />
          <path d="M12.6 22c1.6 1.5 5.2 1.5 6.8 0" stroke="#4D2F18" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'banana':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M23.5 5.5c1.5 8.1-2 17-10.2 20.5-3.1 1.3-6 1.3-7.8.5 3.9-1.2 7.5-3.8 10.1-7.4 2.9-4 4.6-8.9 4.8-13.2l3.1-.4Z" fill="#FFE14D" stroke="#9A6708" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M19.8 6.8c-.4 5.2-2.4 10.4-6.1 14.3" stroke="#FFF9C4" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M20.8 5.5l3.2-1.1" stroke="#5A391E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 22L6.5 9l6 6.2L16 6l3.5 9.2L25.5 9 28 22H4Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="4" y="22" width="24" height="4.2" rx="1.6" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
          <circle cx="16" cy="18" r="1.9" fill="#EF4444" />
          <circle cx="10.2" cy="19.5" r="1.3" fill="#38BDF8" />
          <circle cx="21.8" cy="19.5" r="1.3" fill="#38BDF8" />
        </svg>
      );

    case 'phoenix':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4c2.8 4.4 2.5 8.5 0 11.5-2.5-3-2.8-7.1 0-11.5Z" fill="#FDE047" />
          <path d="M16 27c-6.2-1.8-10.5-6.6-11-13.5 3.6 1.5 6.4 4.1 8.1 7.2-.8-4 .4-8.2 2.9-11.2 2.5 3 3.7 7.2 2.9 11.2 1.7-3.1 4.5-5.7 8.1-7.2-.5 6.9-4.8 11.7-11 13.5Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M16 24.5c-2.8-1.4-4.2-4-4-7 1.4 1.3 2.5 2.7 3.2 4.3.2-2.2.8-4 1.8-5.3 1 1.3 1.6 3.1 1.8 5.3.7-1.6 1.8-3 3.2-4.3.2 3-1.2 5.6-4 7Z" fill="#FEF08A" />
        </svg>
      );

    case 'dragon':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M8 7l4.2 5.5L8.5 14 8 7ZM24 7l-4.2 5.5 3.7 1.5L24 7Z" fill="#C084FC" stroke="#581C87" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M16 7l7 5.5-2 10.5-5 4-5-4-2-10.5L16 7Z" fill="#9333EA" stroke="#3B0764" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16 10l4 3.5-1.4 7-2.6 2.5-2.6-2.5-1.4-7L16 10Z" fill="#A855F7" />
          <ellipse cx="12.6" cy="15.8" rx="1.7" ry="1.1" transform="rotate(-14 12.6 15.8)" fill="#FDE047" />
          <ellipse cx="19.4" cy="15.8" rx="1.7" ry="1.1" transform="rotate(14 19.4 15.8)" fill="#FDE047" />
          <path d="M14 21.5h4" stroke="#E9D5FF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'trident':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 5v22" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M8 9c0 5.5 3.2 8 8 8s8-2.5 8-8" stroke="#0EA5E9" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 3.5l2.6 4.5h-5.2L16 3.5ZM8 6.5l2.2 3.8H5.8L8 6.5ZM24 6.5l2.2 3.8h-4.4L24 6.5Z" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="16" cy="17" r="2.2" fill="#E0F2FE" />
        </svg>
      );

    case 'trophy':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9 8H5.5a2.5 2.5 0 0 0 0 5H9M23 8h3.5a2.5 2.5 0 0 1 0 5H23" stroke="#D97706" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M9 6h14v7.5a7 7 0 0 1-14 0V6Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
          <path d="M16 20.5v4.5M11.5 26.5h9" stroke="#B45309" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M16 9l1.2 2.4 2.6.4-1.9 1.8.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.8 2.6-.4L16 9Z" fill="#FFFBEB" />
        </svg>
      );

    case 'diamond':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 6h13L28 13 16 27 4 13l5.5-7Z" fill="#22D3EE" stroke="#155E75" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9.5 6L12 13l4 14 4-14 2.5-7" stroke="#E0F2FE" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M4 13h24" stroke="#A5F3FC" strokeWidth="1.3" />
          <path d="M12 13l4-7 4 7" fill="#CCFBF1" fillOpacity="0.45" />
        </svg>
      );

    case 'shield':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4l10.5 4v7.6C26.5 22.1 21.9 26.4 16 28.5 10.1 26.4 5.5 22.1 5.5 15.6V8L16 4Z" fill="#2DD4BF" stroke="#115E59" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 7.5l6.8 2.6v5.2c0 4.6-2.9 7.8-6.8 9.6-3.9-1.8-6.8-5-6.8-9.6v-5.2L16 7.5Z" fill="#0F766E" />
          <path d="M16 10.5v11.5M11.5 15.5h9" stroke="#CCFBF1" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'sword':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M25 6L12.5 18.5l1.5 1.5L26.5 7.5 25 6Z" fill="#E2E8F0" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M9.5 16.5l6 6" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M6.5 25.5l4.8-4.8" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="6.2" cy="25.8" r="2" fill="#FACC15" />
        </svg>
      );

    case 'flame':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16.5 3.5c2 5 6.8 7.5 6.8 14.2a7.5 7.5 0 0 1-15 0c0-3.2 1.8-5.9 3.6-7.6-.2 2.4 1 3.7 2 4-.8-3.8-.1-7.4 2.6-10.6Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16 13.5c1.5 2.4 3.4 4.1 3.4 6.9a3.4 3.4 0 0 1-6.8 0c0-2.1 1.4-4 3.4-6.9Z" fill="#FDE047" />
        </svg>
      );

    case 'crystal':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 3.5l8 8.5-3.5 16.5h-9L8 12l8-8.5Z" fill="#67E8F9" stroke="#155E75" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16 3.5l3.5 10L16 28.5l-3.5-15L16 3.5Z" fill="#E0F2FE" fillOpacity="0.65" />
        </svg>
      );

    case 'paw':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <ellipse cx="16" cy="20.5" rx="6.5" ry="5.5" fill={c} stroke="#065F46" strokeWidth="1.4" />
          <circle cx="9.2" cy="13" r="2.8" fill={c} stroke="#065F46" strokeWidth="1.2" />
          <circle cx="13.8" cy="8.8" r="2.8" fill={c} stroke="#065F46" strokeWidth="1.2" />
          <circle cx="18.8" cy="8.8" r="2.8" fill={c} stroke="#065F46" strokeWidth="1.2" />
          <circle cx="23.2" cy="13" r="2.8" fill={c} stroke="#065F46" strokeWidth="1.2" />
        </svg>
      );

    case 'moon':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M23.5 21.5A10 10 0 0 1 11.5 7a9.8 9.8 0 1 0 12 14.5Z" fill="#C7D2FE" stroke="#4338CA" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="9.5" r="1.4" fill="#FDE047" />
          <circle cx="25.5" cy="14" r="1.0" fill="#FDE047" />
        </svg>
      );

    case 'bolt':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M18.5 3.5L7.5 17.5h7.2L13.5 28.5l11-14h-7.2l1.2-11Z" fill="#FDE047" stroke="#A16207" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );

    case 'compass':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="11" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
          <path d="M20.5 11.5l-2.6 6.4-6.4 2.6 2.6-6.4 6.4-2.6Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="1.7" fill="#FFFBEB" />
        </svg>
      );

    case 'star':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4l3.5 7.4 8.1 1.1-5.9 5.6 1.5 8-7.2-3.9-7.2 3.9 1.5-8-5.9-5.6 8.1-1.1L16 4Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
};
