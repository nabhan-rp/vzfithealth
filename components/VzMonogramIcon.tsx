import React from 'react';
import type { PortalService } from '@/lib/types';

interface VzMonogramIconProps {
  portal: PortalService;
  className?: string;
}

export function VzMonogramIcon({ portal, className = 'w-7 h-7' }: VzMonogramIconProps) {
  const isFit = portal === 'fit';
  const bgId = isFit ? 'vzTopBarFitBg' : 'vzTopBarHealthBg';
  const accentId = isFit ? 'vzTopBarFitAccent' : 'vzTopBarHealthAccent';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 rounded-[7px] shadow-xs ${className}`}
      aria-hidden="true"
    >
      <defs>
        {isFit ? (
          <>
            <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#0A1813" />
              <stop offset="0.55" stopColor="#0F241C" />
              <stop offset="1" stopColor="#07110D" />
            </linearGradient>
            <linearGradient id={accentId} x1="12" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#34D399" />
              <stop offset="1" stopColor="#10B981" />
            </linearGradient>
          </>
        ) : (
          <>
            <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#081523" />
              <stop offset="0.55" stopColor="#0C2136" />
              <stop offset="1" stopColor="#060F1A" />
            </linearGradient>
            <linearGradient id={accentId} x1="12" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#38BDF8" />
              <stop offset="1" stopColor="#0284C7" />
            </linearGradient>
          </>
        )}
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${bgId})`} />
      <rect
        x="2.25"
        y="2.25"
        width="59.5"
        height="59.5"
        rx="12.75"
        stroke={`url(#${accentId})`}
        strokeWidth="1.5"
        strokeOpacity="0.4"
      />
      <path d="M11.5 21H17.6L23.5 38.2L29.4 21H35.2L26.2 46H20.8L11.5 21Z" fill="#F8FAFC" />
      <path
        d="M34.5 29.5H50.5L35 45.5H51.5"
        stroke={`url(#${accentId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {isFit ? (
        <path
          d="M36 16.5H41L43.2 12.2L46.4 20.8L48.8 16.5H52.5"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M44.5 11.5V20.5M40 16H49"
          stroke="#38BDF8"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
