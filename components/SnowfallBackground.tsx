'use client';

import type { CSSProperties } from 'react';

const STARS = [
  { left: '5%', top: '10%', size: 3, duration: '3.6s', delay: '0s' },
  { left: '12%', top: '24%', size: 2, duration: '4.4s', delay: '1.1s' },
  { left: '19%', top: '7%', size: 4, duration: '5.0s', delay: '0.5s' },
  { left: '28%', top: '16%', size: 2, duration: '3.3s', delay: '2.0s' },
  { left: '37%', top: '9%', size: 3, duration: '4.8s', delay: '0.3s' },
  { left: '49%', top: '6%', size: 3, duration: '4.1s', delay: '1.6s' },
  { left: '61%', top: '13%', size: 2, duration: '3.9s', delay: '0.8s' },
  { left: '72%', top: '8%', size: 4, duration: '5.3s', delay: '1.2s' },
  { left: '81%', top: '20%', size: 2, duration: '4.0s', delay: '2.3s' },
  { left: '90%', top: '11%', size: 3, duration: '4.6s', delay: '0.4s' },
  { left: '95%', top: '28%', size: 2, duration: '3.5s', delay: '1.5s' },
  { left: '8%', top: '58%', size: 2, duration: '4.7s', delay: '0.9s' },
  { left: '91%', top: '62%', size: 3, duration: '5.1s', delay: '1.8s' },
];

const SNOWFLAKES = [
  { left: '3%', size: 5, duration: '14s', delay: '-2s', drift: '22px', opacity: 0.5 },
  { left: '10%', size: 3, duration: '20s', delay: '-7s', drift: '-18px', opacity: 0.35 },
  { left: '18%', size: 6, duration: '13s', delay: '-4s', drift: '28px', opacity: 0.55 },
  { left: '26%', size: 4, duration: '18s', delay: '-11s', drift: '-15px', opacity: 0.35 },
  { left: '35%', size: 5, duration: '16s', delay: '-5s', drift: '24px', opacity: 0.45 },
  { left: '44%', size: 3, duration: '22s', delay: '-9s', drift: '-20px', opacity: 0.3 },
  { left: '53%', size: 6, duration: '15s', delay: '-3s', drift: '20px', opacity: 0.5 },
  { left: '62%', size: 4, duration: '19s', delay: '-12s', drift: '-24px', opacity: 0.4 },
  { left: '71%', size: 5, duration: '14s', delay: '-6s', drift: '26px', opacity: 0.5 },
  { left: '80%', size: 4, duration: '21s', delay: '-14s', drift: '-16px', opacity: 0.35 },
  { left: '89%', size: 6, duration: '16s', delay: '-8s', drift: '18px', opacity: 0.45 },
  { left: '96%', size: 3, duration: '19s', delay: '-1s', drift: '-14px', opacity: 0.35 },
];

export function SnowfallBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Northern Lights (Aurora Borealis) ribbons */}
      <div
        className="animate-aurora absolute -left-24 -top-28 h-80 w-[68vw] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(45, 212, 191, 0.16) 0%, rgba(99, 102, 241, 0.12) 45%, transparent 72%)',
        }}
      />
      <div
        className="animate-aurora absolute -right-24 top-4 h-72 w-[58vw] rounded-full blur-3xl"
        style={{
          animationDelay: '-7s',
          background:
            'radial-gradient(ellipse at center, rgba(245, 185, 66, 0.14) 0%, rgba(236, 72, 153, 0.08) 45%, transparent 72%)',
        }}
      />

      {/* Luminous Crescent Moon */}
      <div className="absolute -right-8 -top-8 h-64 w-64 rounded-full bg-amber-200/10 blur-3xl" />
      <div className="absolute right-8 top-7 hidden h-14 w-14 rounded-full bg-amber-100/90 shadow-[0_0_40px_rgba(254,243,199,0.55)] md:block">
        <div className="absolute -right-2.5 -top-1 h-12 w-12 rounded-full bg-[#0a1026]" />
      </div>

      {/* Twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={`star-${idx}`}
          className="animate-twinkle absolute rounded-full bg-amber-100 shadow-[0_0_10px_rgba(254,243,199,0.85)]"
          style={
            {
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              '--star-duration': star.duration,
              '--star-delay': star.delay,
            } as CSSProperties
          }
        />
      ))}

      {/* Gentle multi-depth falling snowflakes */}
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={`flake-${idx}`}
          className="animate-snowfall absolute top-0 rounded-full bg-white/90 blur-[0.4px]"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              '--flake-duration': flake.duration,
              '--flake-delay': flake.delay,
              '--flake-drift': flake.drift,
              '--flake-opacity': flake.opacity,
            } as CSSProperties
          }
        />
      ))}

      {/* Royal Rajasthani Fort / Haveli Chhatri silhouette over moonlit Thar dunes */}
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-28 w-full opacity-70 md:h-40"
      >
        {/* Distant moonlit Thar desert dunes */}
        <path
          d="M0 155 Q260 112 520 148 T1040 132 T1440 150 L1440 200 L0 200 Z"
          fill="#111836"
        />
        {/* Left Royal Haveli & Chhatri Domes */}
        <g fill="#0c1229">
          <rect x="70" y="102" width="170" height="72" />
          <path d="M95 102 Q120 62 145 102 Z" />
          <path d="M165 102 Q190 56 215 102 Z" />
          <rect x="118" y="58" width="4" height="10" />
          <rect x="188" y="52" width="4" height="10" />
          <path d="M240 116 L295 116 L295 174 L240 174 Z" />
          <path d="M250 116 Q268 88 286 116 Z" />
        </g>
        {/* Warm Jharokha Palace Lantern Lights (Left) */}
        <g fill="#fbbf24" opacity="0.88">
          <path d="M108 134 A6 6 0 0 1 120 134 L120 146 L108 146 Z" />
          <path d="M148 130 A7 7 0 0 1 162 130 L162 146 L148 146 Z" />
          <path d="M190 134 A6 6 0 0 1 202 134 L202 146 L190 146 Z" />
          <circle cx="268" cy="136" r="3" fill="#fb923c" />
        </g>

        {/* Right Royal Palace & Minarets */}
        <g fill="#0c1229">
          <rect x="1155" y="98" width="195" height="76" />
          <path d="M1175 98 Q1205 54 1235 98 Z" />
          <path d="M1255 98 Q1285 48 1315 98 Z" />
          <rect x="1203" y="50" width="4" height="10" />
          <rect x="1283" y="44" width="4" height="10" />
          <path d="M1110 118 L1155 118 L1155 174 L1110 174 Z" />
          <path d="M1118 118 Q1132 92 1146 118 Z" />
        </g>
        {/* Warm Jharokha Palace Lantern Lights (Right) */}
        <g fill="#fbbf24" opacity="0.88">
          <path d="M1192 130 A6 6 0 0 1 1204 130 L1204 144 L1192 144 Z" />
          <path d="M1238 126 A7 7 0 0 1 1252 126 L1252 144 L1238 144 Z" />
          <path d="M1284 130 A6 6 0 0 1 1296 130 L1296 144 L1284 144 Z" />
          <circle cx="1132" cy="138" r="3" fill="#fb923c" />
        </g>

        {/* Foreground warm desert ridge */}
        <path
          d="M0 172 Q360 142 720 170 T1440 162 L1440 200 L0 200 Z"
          fill="#151e3f"
        />
      </svg>
    </div>
  );
}
