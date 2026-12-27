import React, { useId } from 'react';
import { PROFILE_ICONS } from '../game/catalog';
import { AvatarIconId } from '../game/types';

interface ProfileIconProps {
  iconId?: AvatarIconId | string;
  size?: number;
  className?: string;
}

/**
 * High-contrast, richly shaded vector player pictograms (36 total).
 * Uses React.useId() for collision-free SVG linear/radial gradients.
 */
export const ProfileIcon: React.FC<ProfileIconProps> = ({
  iconId = 'hoodie_meerkat',
  size = 24,
  className = '',
}) => {
  const rawId = useId();
  const gid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const def = PROFILE_ICONS.find((i) => i.id === iconId) ?? PROFILE_ICONS[0];
  const c = def.color;

  const badgeBg = (top: string, bottom: string, rim: string, children: React.ReactNode) => (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${gid}-bg`} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <linearGradient id={`${gid}-shine`} x1="18" y1="2" x2="18" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="33" height="33" rx="9.5" fill={`url(#${gid}-bg)`} stroke={rim} strokeWidth="1.5" />
      <rect x="3" y="3" width="30" height="14" rx="7" fill={`url(#${gid}-shine)`} />
      {children}
    </svg>
  );

  switch (def.id) {
    case 'hoodie_meerkat':
      return badgeBg('#5B3920', '#24140B', '#F97316', (
        <>
          <defs>
            <linearGradient id={`${gid}-hd`} x1="18" y1="9" x2="18" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#A6ACB4" />
              <stop offset="1" stopColor="#5D646E" />
            </linearGradient>
            <radialGradient id={`${gid}-fc`} cx="0.45" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#E6B67A" />
              <stop offset="1" stopColor="#A9703C" />
            </radialGradient>
          </defs>
          <path d="M5.5 27c0-8.4 5.4-16.5 12.5-16.5S30.5 18.6 30.5 27v6.5h-25V27Z" fill={`url(#${gid}-hd)`} stroke="#3B4048" strokeWidth="1.3" />
          <path d="M9.6 25.5c0-6 3.7-11 8.4-11s8.4 5 8.4 11" stroke="#FF7A26" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="18" cy="22.8" rx="7.2" ry="7" fill={`url(#${gid}-fc)`} />
          <ellipse cx="18" cy="25" rx="4.2" ry="3.5" fill="#F8E7CA" />
          <ellipse cx="14.8" cy="21.1" rx="2.3" ry="1.75" fill="#2A1910" />
          <ellipse cx="21.2" cy="21.1" rx="2.3" ry="1.75" fill="#2A1910" />
          <circle cx="14.8" cy="21" r="1.25" fill="#120B07" />
          <circle cx="21.2" cy="21" r="1.25" fill="#120B07" />
          <circle cx="15.2" cy="20.6" r="0.55" fill="#FFFFFF" />
          <circle cx="21.6" cy="20.6" r="0.55" fill="#FFFFFF" />
          <ellipse cx="18" cy="24.2" rx="1.5" ry="1.05" fill="#160E09" />
          <ellipse cx="17.5" cy="23.9" rx="0.55" ry="0.3" fill="#FFFFFF" fillOpacity="0.6" />
          <path d="M15.4 26.6c1.3 1.1 3.9 1.1 5.2 0" stroke="#4D2F18" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M13 29.8v3.7M23 29.8v3.7" stroke="#FF7A26" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ));

    case 'meerkat':
      return badgeBg('#6B4423', '#2E1A0C', '#D4A15C', (
        <>
          <circle cx="9.2" cy="12" r="3.6" fill="#4E2F18" stroke="#2D1A0C" strokeWidth="1" />
          <circle cx="26.8" cy="12" r="3.6" fill="#4E2F18" stroke="#2D1A0C" strokeWidth="1" />
          <circle cx="9.2" cy="12" r="1.8" fill="#8A5A35" />
          <circle cx="26.8" cy="12" r="1.8" fill="#8A5A35" />
          <ellipse cx="18" cy="19.5" rx="9.4" ry="10.2" fill={c} stroke="#5B3516" strokeWidth="1.4" />
          <ellipse cx="18" cy="22.4" rx="5.3" ry="4.9" fill="#F8E7CA" />
          <ellipse cx="13.8" cy="17.2" rx="2.9" ry="2.2" fill="#2A1910" />
          <ellipse cx="22.2" cy="17.2" rx="2.9" ry="2.2" fill="#2A1910" />
          <circle cx="13.8" cy="17.2" r="1.4" fill="#120B07" />
          <circle cx="22.2" cy="17.2" r="1.4" fill="#120B07" />
          <circle cx="14.3" cy="16.7" r="0.6" fill="#FFFFFF" />
          <circle cx="22.7" cy="16.7" r="0.6" fill="#FFFFFF" />
          <ellipse cx="18" cy="21.3" rx="1.8" ry="1.25" fill="#19100A" />
          <ellipse cx="17.4" cy="20.9" rx="0.6" ry="0.32" fill="#FFFFFF" fillOpacity="0.55" />
          <path d="M14.2 25c1.9 1.6 5.7 1.6 7.6 0" stroke="#4D2F18" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ));

    case 'jaguar_badge':
      return badgeBg('#6E4312', '#2B1805', '#F59E0B', (
        <>
          <circle cx="9.5" cy="11.5" r="3.8" fill="#D99B38" stroke="#5A330B" strokeWidth="1.2" />
          <circle cx="26.5" cy="11.5" r="3.8" fill="#D99B38" stroke="#5A330B" strokeWidth="1.2" />
          <ellipse cx="18" cy="19.5" rx="9.8" ry="9.4" fill="#E3A33B" stroke="#5A330B" strokeWidth="1.4" />
          <circle cx="12.5" cy="13" r="1.5" fill="#2D1B0B" />
          <circle cx="23.5" cy="13" r="1.5" fill="#2D1B0B" />
          <circle cx="18" cy="12" r="1.2" fill="#2D1B0B" />
          <ellipse cx="18" cy="23.2" rx="5.2" ry="4.2" fill="#FCEAC7" />
          <path d="M11.5 17.5l4.2 1.2-4 1.3Z" fill="#24160A" />
          <path d="M24.5 17.5l-4.2 1.2 4 1.3Z" fill="#24160A" />
          <circle cx="14.2" cy="18.6" r="1.25" fill="#FDE047" />
          <circle cx="21.8" cy="18.6" r="1.25" fill="#FDE047" />
          <circle cx="14.2" cy="18.6" r="0.65" fill="#0F0B08" />
          <circle cx="21.8" cy="18.6" r="0.65" fill="#0F0B08" />
          <path d="M16 21.8h4l-2 2.2-2-2.2Z" fill="#21130C" />
          <path d="M10.8 22.8h-2.5M10.8 24.4h-2.2M25.2 22.8h2.5M25.2 24.4h2.2" stroke="#2D1B0B" strokeWidth="1.1" strokeLinecap="round" />
        </>
      ));

    case 'fennec_badge':
      return badgeBg('#7D532B', '#331F0D', '#F3C88B', (
        <>
          <path d="M5.5 7.5l7.5 10.5L8 20 5.5 7.5Z" fill="#ECC58E" stroke="#6E451F" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M30.5 7.5L23 18l5 2 2.5-12.5Z" fill="#ECC58E" stroke="#6E451F" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M7.6 10.6l4 5.9-2.7 1.1L7.6 10.6Z" fill="#DFA09A" />
          <path d="M28.4 10.6l-4 5.9 2.7 1.1 1.3-7Z" fill="#DFA09A" />
          <path d="M18 13l8.5 7.2L18 29.5 9.5 20.2 18 13Z" fill="#F1CCA0" stroke="#6E451F" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M18 21l5.5 3L18 29.5 12.5 24 18 21Z" fill="#FFF7E6" />
          <circle cx="14.2" cy="20" r="2.1" fill="#1C120A" />
          <circle cx="21.8" cy="20" r="2.1" fill="#1C120A" />
          <circle cx="14.8" cy="19.4" r="0.7" fill="#FFF" />
          <circle cx="22.4" cy="19.4" r="0.7" fill="#FFF" />
          <ellipse cx="18" cy="25.2" rx="1.6" ry="1.15" fill="#1D120C" />
        </>
      ));

    case 'polar_badge':
      return badgeBg('#3B6E99', '#162F47', '#BAE6FD', (
        <>
          <circle cx="9.2" cy="11.5" r="3.6" fill="#E8F1F8" stroke="#6486A3" strokeWidth="1.2" />
          <circle cx="26.8" cy="11.5" r="3.6" fill="#E8F1F8" stroke="#6486A3" strokeWidth="1.2" />
          <circle cx="9.2" cy="11.5" r="1.7" fill="#B6CEE0" />
          <circle cx="26.8" cy="11.5" r="1.7" fill="#B6CEE0" />
          <ellipse cx="18" cy="19.6" rx="10.4" ry="9.8" fill="#F4F9FD" stroke="#6E92B0" strokeWidth="1.3" />
          <ellipse cx="18" cy="23.5" rx="5.2" ry="4.2" fill="#FFFFFF" />
          <circle cx="13.8" cy="17.8" r="1.7" fill="#16212B" />
          <circle cx="22.2" cy="17.8" r="1.7" fill="#16212B" />
          <circle cx="14.3" cy="17.2" r="0.6" fill="#FFF" />
          <circle cx="22.7" cy="17.2" r="0.6" fill="#FFF" />
          <ellipse cx="18" cy="22.2" rx="2.4" ry="1.6" fill="#1C2833" />
          <ellipse cx="17.2" cy="21.7" rx="0.7" ry="0.35" fill="#FFF" fillOpacity="0.55" />
          <path d="M18 23.8v1.6M15.8 25.8c1 0.8 3.4 0.8 4.4 0" stroke="#48647A" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ));

    case 'eagle_badge':
      return badgeBg('#4A331E', '#1D140C', '#FBBF24', (
        <>
          <path d="M5.5 14c4-4.5 9-6.5 12.5-6.5S26.5 9.5 30.5 14c-2.5 5.5-7 13-12.5 14.5C12.5 27 8 19.5 5.5 14Z" fill="#F8FAFC" stroke="#4A331E" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M8.5 13l7 2.2M27.5 13l-7 2.2" stroke="#3B2716" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="13.5" cy="16.5" r="1.8" fill="#FBBF24" />
          <circle cx="22.5" cy="16.5" r="1.8" fill="#FBBF24" />
          <circle cx="13.5" cy="16.5" r="0.95" fill="#120E09" />
          <circle cx="22.5" cy="16.5" r="0.95" fill="#120E09" />
          <path d="M18 17.5l4.2 3.2-4.2 6.8-4.2-6.8 4.2-3.2Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M16 19.8l2 1.2 2-1.2" stroke="#FEF08A" strokeWidth="1.1" strokeLinecap="round" />
        </>
      ));

    case 'croc_badge':
      return badgeBg('#2D5A2A', '#122912', '#84CC16', (
        <>
          <path d="M6 17l5-7h14l5 7-3 10H9L6 17Z" fill="#4D8A43" stroke="#1E3F1C" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10.5 11.5l2 2.5 2.5-3 3 3 2.5-3 2.5 3 2-2.5" stroke="#84CC16" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="13" cy="15.8" rx="2.6" ry="2.2" fill="#65A34E" stroke="#1E3F1C" strokeWidth="1" />
          <ellipse cx="23" cy="15.8" rx="2.6" ry="2.2" fill="#65A34E" stroke="#1E3F1C" strokeWidth="1" />
          <circle cx="13" cy="15.8" r="1.25" fill="#FDE047" />
          <circle cx="23" cy="15.8" r="1.25" fill="#FDE047" />
          <rect x="12.7" y="14.6" width="0.65" height="2.4" rx="0.3" fill="#101A10" />
          <rect x="22.7" y="14.6" width="0.65" height="2.4" rx="0.3" fill="#101A10" />
          <path d="M9.5 23h17" stroke="#1B3618" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M12.5 23l1.1 2.2 1.1-2.2M17 23l1 2.5 1-2.5M21.3 23l1.1 2.2 1.1-2.2" fill="#FFFFFF" />
        </>
      ));

    case 'komodo_badge':
      return badgeBg('#4A4236', '#1F1B15', '#D6B882', (
        <>
          <path d="M18 7l10 7-3 13-7 3-7-3-3-13 10-7Z" fill="#7D725F" stroke="#2D271E" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 10l6.5 4.8-2.2 9.2-4.3 2-4.3-2-2.2-9.2L18 10Z" fill="#9A8E77" />
          <circle cx="13.5" cy="17" r="1.8" fill="#F59E0B" />
          <circle cx="22.5" cy="17" r="1.8" fill="#F59E0B" />
          <circle cx="13.5" cy="17" r="0.85" fill="#14110D" />
          <circle cx="22.5" cy="17" r="0.85" fill="#14110D" />
          <path d="M18 23.5v4l-2.3 2.5M18 27.5l2.3 2.5" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ));

    case 'turtle_badge':
      return badgeBg('#1C6B6E', '#0B3036', '#5EEAD4', (
        <>
          <ellipse cx="18" cy="18" rx="11.5" ry="12.5" fill="#14B8A6" stroke="#0B4A4A" strokeWidth="1.4" />
          <path d="M18 9.5l6.2 3.8v7.4L18 24.5l-6.2-3.8v-7.4L18 9.5Z" fill="#0F766E" stroke="#99F6E4" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 5.5v4M18 24.5v5.5M6.5 14.5l5.3-1.2M29.5 14.5l-5.3-1.2M6.5 21.5l5.3-0.8M29.5 21.5l-5.3-0.8" stroke="#CCFBF1" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="18" cy="17" r="2.2" fill="#5EEAD4" />
        </>
      ));

    case 'panda_badge':
      return badgeBg('#2E6642', '#102919', '#86EFAC', (
        <>
          <circle cx="9" cy="10.5" r="4" fill="#181A1F" />
          <circle cx="27" cy="10.5" r="4" fill="#181A1F" />
          <ellipse cx="18" cy="19.5" rx="10.5" ry="9.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.4" />
          <ellipse cx="13" cy="18.2" rx="3.5" ry="2.9" transform="rotate(-18 13 18.2)" fill="#181A1F" />
          <ellipse cx="23" cy="18.2" rx="3.5" ry="2.9" transform="rotate(18 23 18.2)" fill="#181A1F" />
          <circle cx="13.2" cy="18" r="1.2" fill="#FFFFFF" />
          <circle cx="22.8" cy="18" r="1.2" fill="#FFFFFF" />
          <circle cx="13.4" cy="18" r="0.65" fill="#0A0B0D" />
          <circle cx="22.6" cy="18" r="0.65" fill="#0A0B0D" />
          <ellipse cx="18" cy="22.4" rx="2.1" ry="1.35" fill="#181A1F" />
          <path d="M15.4 25.2c1.4 1.1 3.8 1.1 5.2 0" stroke="#181A1F" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ));

    case 'wolf_badge':
      return badgeBg('#2B3654', '#101629', '#93C5FD', (
        <>
          <path d="M8 7l6 7.5-6.5 2L8 7ZM28 7l-6 7.5 6.5 2L28 7Z" fill="#64748B" stroke="#1E293B" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M18 10l9 7.2-3 10.2L18 30l-6-2.6-3-10.2L18 10Z" fill="#475569" stroke="#1E293B" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 15l5.5 4.2-2 8.2L18 29l-3.5-1.6-2-8.2L18 15Z" fill="#CBD5E1" />
          <path d="M11.8 18.2l4.2 1.2-3.6 1.5Z" fill="#38BDF8" />
          <path d="M24.2 18.2l-4.2 1.2 3.6 1.5Z" fill="#38BDF8" />
          <circle cx="14.2" cy="19.3" r="0.7" fill="#E0F2FE" />
          <circle cx="21.8" cy="19.3" r="0.7" fill="#E0F2FE" />
          <path d="M15.8 23.8h4.4l-2.2 2.4-2.2-2.4Z" fill="#0F172A" />
        </>
      ));

    case 'lynx_badge':
      return badgeBg('#1C5B75', '#0B2A38', '#67E8F9', (
        <>
          <path d="M7.5 6l7 9-6.5 3L7.5 6ZM28.5 6l-7 9 6.5 3L28.5 6Z" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M7.5 6L6 3.5M28.5 6L30 3.5" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 11l10 8-3 8.5L18 29.5l-7-2-3-8.5 10-8Z" fill="#A5F3FC" stroke="#0E7490" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 16l4 3-4 6-4-6 4-3Z" fill="#E0F2FE" />
          <ellipse cx="13.5" cy="19" rx="2.1" ry="1.3" transform="rotate(-12 13.5 19)" fill="#0284C7" />
          <ellipse cx="22.5" cy="19" rx="2.1" ry="1.3" transform="rotate(12 22.5 19)" fill="#0284C7" />
          <circle cx="13.8" cy="18.7" r="0.7" fill="#FFF" />
          <circle cx="22.2" cy="18.7" r="0.7" fill="#FFF" />
          <path d="M16.5 23.5h3l-1.5 1.8-1.5-1.8Z" fill="#083344" />
        </>
      ));

    case 'griffin_badge':
      return badgeBg('#2563EB', '#0F2A6B', '#FDE047', (
        <>
          <path d="M4.5 15c3-5 7.5-7.5 11.5-7.5L13 13l-8.5 2Z" fill="#F8FAFC" stroke="#1E40AF" strokeWidth="1" strokeLinejoin="round" />
          <path d="M31.5 15c-3-5-7.5-7.5-11.5-7.5L23 13l8.5 2Z" fill="#F8FAFC" stroke="#1E40AF" strokeWidth="1" strokeLinejoin="round" />
          <path d="M18 8l7.5 6.5-2.5 11L18 29l-5-3.5-2.5-11L18 8Z" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="14.2" cy="16.8" r="1.7" fill="#F59E0B" />
          <circle cx="21.8" cy="16.8" r="1.7" fill="#F59E0B" />
          <path d="M18 17.8l3.8 2.8-3.8 6.4-3.8-6.4 3.8-2.8Z" fill="#FBBF24" stroke="#92400E" strokeWidth="1.3" strokeLinejoin="round" />
        </>
      ));

    case 'panther_badge':
      return badgeBg('#3B1D6E', '#140829', '#E879F9', (
        <>
          <circle cx="18" cy="18" r="11.5" fill="#1E1333" stroke="#C084FC" strokeWidth="1.5" />
          <path d="M8.5 10l5.5 5-5 1.5L8.5 10ZM27.5 10l-5.5 5 5 1.5 0.5-6.5Z" fill="#6B21A8" stroke="#E879F9" strokeWidth="1" strokeLinejoin="round" />
          <path d="M11 18l4.8 1.5-4.4 1.6Z" fill="#F472B6" />
          <path d="M25 18l-4.8 1.5 4.4 1.6Z" fill="#F472B6" />
          <circle cx="13.8" cy="19.3" r="0.8" fill="#FDF4FF" />
          <circle cx="22.2" cy="19.3" r="0.8" fill="#FDF4FF" />
          <path d="M16 23.8h4l-2 2.1-2-2.1Z" fill="#E879F9" />
          <path d="M12.5 27c2 1.2 9 1.2 11 0" stroke="#A855F7" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ));

    case 'viking_helm':
      return badgeBg('#334E6B', '#111E2E', '#93C5FD', (
        <>
          <path d="M10.5 17C5.5 15 4 9.5 6.8 6c0.8 4.8 3.2 7.2 6.8 8.2" fill="#F1F5F9" stroke="#475569" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M25.5 17c5-2 6.5-7.5 3.7-11-0.8 4.8-3.2 7.2-6.8 8.2" fill="#F1F5F9" stroke="#475569" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M9.5 23v-4a8.5 8.5 0 0 1 17 0v4H9.5Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="8.5" y="21.5" width="19" height="4.2" rx="1.5" fill="#475569" stroke="#0F172A" strokeWidth="1.3" />
          <rect x="16.4" y="13" width="3.2" height="15.5" rx="1" fill="#64748B" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="12" cy="23.6" r="0.9" fill="#E2E8F0" />
          <circle cx="24" cy="23.6" r="0.9" fill="#E2E8F0" />
        </>
      ));

    case 'samurai_helm':
      return badgeBg('#7F1D1D', '#290909', '#FACC15', (
        <>
          <path d="M18 14L8.5 6.5l5.5 10.5M18 14l9.5-7.5L22 17" fill="#FACC15" stroke="#78350F" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M10 21c0-5 3.6-8.8 8-8.8s8 3.8 8 8.8l3.2 4.5H6.8L10 21Z" fill="#B91C1C" stroke="#450A0A" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="11" y="22.5" width="14" height="5.5" rx="2" fill="#1F2937" stroke="#FACC15" strokeWidth="1.2" />
          <path d="M13 25.2h10" stroke="#FDE047" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ));

    case 'golden_mask':
      return badgeBg('#78440A', '#2B1603', '#FDE047', (
        <>
          <defs>
            <linearGradient id={`${gid}-gm`} x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M9 12l9-5.5L27 12l-2.2 13.2L18 30l-6.8-4.8L9 12Z" fill={`url(#${gid}-gm)`} stroke="#78350F" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.5 17.5l4 1.2-3.6 1.5Z" fill="#291202" />
          <path d="M23.5 17.5l-4 1.2 3.6 1.5Z" fill="#291202" />
          <circle cx="18" cy="12" r="2.1" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1" />
          <path d="M14.8 24h6.4" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ));

    case 'ice_crown':
      return badgeBg('#0E7490', '#082F49', '#A5F3FC', (
        <>
          <path d="M6 25l3-11 5.5 5.5L18 6.5l3.5 13L27 14l3 11H6Z" fill="#67E8F9" stroke="#0E7490" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 6.5l2.5 11.5L18 25l-2.5-7L18 6.5Z" fill="#ECFEFF" fillOpacity="0.7" />
          <rect x="6" y="24.5" width="24" height="4.2" rx="1.6" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1.2" />
          <circle cx="18" cy="20.5" r="2" fill="#FFFFFF" />
        </>
      ));

    case 'meteor':
      return badgeBg('#451A03', '#140802', '#FB923C', (
        <>
          <path d="M29 6.5L13 15l5 8 11-16.5Z" fill="#F97316" fillOpacity="0.85" />
          <path d="M26 9.5L15 16l3.5 5.5 7.5-12Z" fill="#FDE047" />
          <circle cx="13.5" cy="22.5" r="7.2" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.5" />
          <circle cx="13" cy="22.2" r="4.8" fill="#FB923C" />
          <circle cx="11.5" cy="20.5" r="1.4" fill="#FEF08A" />
          <circle cx="15.8" cy="24.2" r="1.2" fill="#7C2D12" fillOpacity="0.55" />
        </>
      ));

    case 'galaxy_orb':
      return badgeBg('#2E1065', '#09021C', '#D8B4FE', (
        <>
          <ellipse cx="18" cy="18" rx="13.5" ry="5" transform="rotate(-24 18 18)" stroke="#38BDF8" strokeWidth="2.1" />
          <circle cx="18" cy="18" r="8.2" fill="#7E22CE" stroke="#E9D5FF" strokeWidth="1.3" />
          <circle cx="15.5" cy="15.2" r="3" fill="#F0ABFC" fillOpacity="0.65" />
          <circle cx="11" cy="10" r="1.2" fill="#FEF08A" />
          <circle cx="27" cy="11.5" r="1" fill="#BAE6FD" />
          <circle cx="25" cy="26" r="1.3" fill="#FEF08A" />
        </>
      ));

    case 'banana':
      return badgeBg('#4F3B0F', '#1F1605', '#FACC15', (
        <>
          <path d="M26.5 6.8c1.8 9.2-2.2 19-11.5 23-3.5 1.5-6.7 1.4-8.8 0.5 4.5-1.3 8.5-4.3 11.4-8.4 3.3-4.5 5.2-10 5.4-14.7l3.5-0.4Z" fill="#FFE14D" stroke="#9A6708" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22.3 8.2c-0.5 5.8-2.8 11.6-7 16" stroke="#FFF9C4" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23.5 6.8l3.5-1.3" stroke="#5A391E" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ));

    case 'crown':
      return badgeBg('#5C3B0A', '#261703', '#FACC15', (
        <>
          <path d="M5 25L7.8 10.5l6.8 6.8L18 6.5l3.4 10.8 6.8-6.8L31 25H5Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="5" y="24.5" width="26" height="4.8" rx="1.8" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
          <circle cx="18" cy="20" r="2.2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
          <circle cx="11.2" cy="21.5" r="1.5" fill="#38BDF8" />
          <circle cx="24.8" cy="21.5" r="1.5" fill="#38BDF8" />
        </>
      ));

    case 'phoenix':
      return badgeBg('#7C2D12', '#2B0D04', '#FB923C', (
        <>
          <path d="M18 4.5c3.2 5 2.8 9.6 0 13-2.8-3.4-3.2-8 0-13Z" fill="#FDE047" />
          <path d="M18 30.5c-7-2-11.8-7.4-12.4-15.2 4 1.7 7.2 4.6 9 8.2-0.9-4.5 0.5-9.2 3.4-12.6 2.9 3.4 4.3 8.1 3.4 12.6 1.8-3.6 5-6.5 9-8.2-0.6 7.8-5.4 13.2-12.4 15.2Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 27.6c-3.1-1.6-4.7-4.5-4.5-7.8 1.6 1.5 2.8 3 3.6 4.8 0.2-2.4 0.9-4.5 2-6 1.1 1.5 1.8 3.6 2 6 0.8-1.8 2-3.3 3.6-4.8 0.2 3.3-1.4 6.2-4.5 7.8Z" fill="#FEF08A" />
        </>
      ));

    case 'dragon':
      return badgeBg('#4C1D95', '#1C0938', '#C084FC', (
        <>
          <path d="M8.5 7.8l5 6.4-4.2 1.7-0.8-8.1ZM27.5 7.8l-5 6.4 4.2 1.7 0.8-8.1Z" fill="#D8B4FE" stroke="#581C87" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M18 7.5l8 6.4-2.2 11.8L18 30l-5.8-4.3L10 13.9l8-6.4Z" fill="#9333EA" stroke="#3B0764" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 11l4.6 4-1.6 7.8-3 2.8-3-2.8-1.6-7.8L18 11Z" fill="#A855F7" />
          <ellipse cx="14" cy="17.8" rx="2" ry="1.25" transform="rotate(-14 14 17.8)" fill="#FDE047" />
          <ellipse cx="22" cy="17.8" rx="2" ry="1.25" transform="rotate(14 22 17.8)" fill="#FDE047" />
          <path d="M15.8 24.4h4.4" stroke="#F3E8FF" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ));

    case 'trident':
      return badgeBg('#075985', '#082032', '#38BDF8', (
        <>
          <path d="M18 5.8v24.4" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M9 10.5c0 6.2 3.6 9 9 9s9-2.8 9-9" stroke="#0EA5E9" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M18 3.8l3 5.2h-6l3-5.2ZM9 7.2l2.5 4.4H6.5L9 7.2ZM27 7.2l2.5 4.4h-5L27 7.2Z" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="18" cy="19.5" r="2.5" fill="#E0F2FE" />
        </>
      ));

    case 'trophy':
      return badgeBg('#5C3E0B', '#241703', '#FACC15', (
        <>
          <path d="M10.2 9H6.2a2.8 2.8 0 0 0 0 5.6h4M25.8 9h4a2.8 2.8 0 0 1 0 5.6h-4" stroke="#F59E0B" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M10 6.8h16v8.5a8 8 0 0 1-16 0V6.8Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.6" />
          <path d="M18 23.3v4.8M12.8 29.5h10.4" stroke="#D97706" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M18 10.2l1.4 2.7 2.9 0.5-2.1 2 0.5 2.9-2.7-1.4-2.7 1.4 0.5-2.9-2.1-2 2.9-0.5L18 10.2Z" fill="#FFFBEB" />
        </>
      ));

    case 'diamond':
      return badgeBg('#0E7490', '#082F49', '#67E8F9', (
        <>
          <path d="M10.8 6.8h14.4L31.5 14.5 18 30.2 4.5 14.5l6.3-7.7Z" fill="#22D3EE" stroke="#155E75" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10.8 6.8l2.7 7.7L18 30.2l4.5-15.7 2.7-7.7" stroke="#ECFEFF" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M4.5 14.5h27" stroke="#A5F3FC" strokeWidth="1.4" />
          <path d="M13.5 14.5l4.5-7.7 4.5 7.7" fill="#CCFBF1" fillOpacity="0.55" />
        </>
      ));

    case 'shield':
      return badgeBg('#115E59', '#052E2B', '#5EEAD4', (
        <>
          <path d="M18 4.5l11.8 4.5v8.6C29.8 25 24.6 29.7 18 32c-6.6-2.3-11.8-7-11.8-14.4V9L18 4.5Z" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 8.4l7.6 3v5.8c0 5.2-3.2 8.8-7.6 10.8-4.4-2-7.6-5.6-7.6-10.8v-5.8L18 8.4Z" fill="#0F766E" />
          <path d="M18 11.8v13M13 17.5h10" stroke="#CCFBF1" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ));

    case 'sword':
      return badgeBg('#334155', '#0F172A', '#CBD5E1', (
        <>
          <path d="M28 6.5L13.8 20.7l1.8 1.8L29.8 8.3 28 6.5Z" fill="#F1F5F9" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10.5 18.5l7 7" stroke="#F59E0B" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M7 29l5.5-5.5" stroke="#78350F" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="6.8" cy="29.2" r="2.2" fill="#FACC15" />
        </>
      ));

    case 'flame':
      return badgeBg('#7C2D12', '#260C04', '#FB923C', (
        <>
          <path d="M18.6 4.2c2.3 5.6 7.7 8.4 7.7 16a8.4 8.4 0 0 1-16.8 0c0-3.6 2-6.6 4-8.6-0.2 2.7 1.1 4.2 2.2 4.5-0.9-4.3-0.1-8.3 2.9-11.9Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 15.2c1.7 2.7 3.8 4.6 3.8 7.8a3.8 3.8 0 0 1-7.6 0c0-2.4 1.6-4.5 3.8-7.8Z" fill="#FDE047" />
        </>
      ));

    case 'crystal':
      return badgeBg('#155E75', '#062633', '#67E8F9', (
        <>
          <path d="M18 4l9 9.5-4 18.5h-10L9 13.5 18 4Z" fill="#67E8F9" stroke="#155E75" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 4l4 11.2L18 32l-4-16.8L18 4Z" fill="#ECFEFF" fillOpacity="0.65" />
        </>
      ));

    case 'paw':
      return badgeBg('#065F46', '#04291E', '#6EE7B7', (
        <>
          <ellipse cx="18" cy="23.2" rx="7.2" ry="6" fill={c} stroke="#064E3B" strokeWidth="1.5" />
          <circle cx="10.2" cy="14.6" r="3.1" fill={c} stroke="#064E3B" strokeWidth="1.3" />
          <circle cx="15.4" cy="9.8" r="3.1" fill={c} stroke="#064E3B" strokeWidth="1.3" />
          <circle cx="21" cy="9.8" r="3.1" fill={c} stroke="#064E3B" strokeWidth="1.3" />
          <circle cx="25.8" cy="14.6" r="3.1" fill={c} stroke="#064E3B" strokeWidth="1.3" />
        </>
      ));

    case 'moon':
      return badgeBg('#312E81', '#0F0E2E', '#A5B4FC', (
        <>
          <path d="M26.5 24A11.2 11.2 0 0 1 13 8a11 11 0 1 0 13.5 16Z" fill="#E0E7FF" stroke="#4338CA" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="25.2" cy="10.8" r="1.7" fill="#FDE047" />
          <circle cx="28.6" cy="16" r="1.2" fill="#FDE047" />
        </>
      ));

    case 'bolt':
      return badgeBg('#713F12', '#261404', '#FDE047', (
        <>
          <path d="M20.8 4L8.5 19.6h8L15.2 32l12.3-15.6h-8L20.8 4Z" fill="#FDE047" stroke="#A16207" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      ));

    case 'compass':
      return badgeBg('#78350F', '#2B1304', '#FDE68A', (
        <>
          <circle cx="18" cy="18" r="11.8" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.9" />
          <path d="M23.2 12.8l-3 7.4-7.4 3 3-7.4 7.4-3Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="18" cy="18" r="2" fill="#FFFBEB" />
        </>
      ));

    case 'star':
    default:
      return badgeBg('#713F12', '#241403', '#FACC15', (
        <>
          <path d="M18 4.5l4 8.3 9.1 1.2-6.6 6.3 1.7 9-8.2-4.4-8.2 4.4 1.7-9-6.6-6.3 9.1-1.2L18 4.5Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      ));
  }
};
