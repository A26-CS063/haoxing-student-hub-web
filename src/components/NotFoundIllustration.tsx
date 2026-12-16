import { useEffect, useId, useRef, useState } from 'react';

type Point = readonly [number, number];

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const fmt = (p: Point): string => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const roundedDiamond = (cx: number, cy: number, hw: number, hh: number, round = 0.14): string => {
  // Empat sudut: atas, kanan, bawah, kiri
  const t: Point = [cx, cy - hh];
  const r: Point = [cx + hw, cy];
  const b: Point = [cx, cy + hh];
  const l: Point = [cx - hw, cy];
  // Tiap sudut dipotong sedikit di kedua sisinya, lalu disambung kurva Q
  const cT = { s: lerp(t, l, round), e: lerp(t, r, round) };
  const cR = { s: lerp(r, t, round), e: lerp(r, b, round) };
  const cB = { s: lerp(b, r, round), e: lerp(b, l, round) };
  const cL = { s: lerp(l, b, round), e: lerp(l, t, round) };
  return [
    `M ${fmt(cT.s)} Q ${fmt(t)} ${fmt(cT.e)}`,
    `L ${fmt(cR.s)} Q ${fmt(r)} ${fmt(cR.e)}`,
    `L ${fmt(cB.s)} Q ${fmt(b)} ${fmt(cB.e)}`,
    `L ${fmt(cL.s)} Q ${fmt(l)} ${fmt(cL.e)} Z`,
  ].join(' ');
};

interface Dot {
  x: number;
  y: number;
  opacity: number;
}

const buildDots = (cx: number, cy: number, hw: number, hh: number): Dot[] => {
  const dots: Dot[] = [];
  const size = 9;
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      const u = (i / (size - 1)) * 2 - 1;
      const v = (j / (size - 1)) * 2 - 1;
      const x = cx + (u - v) * hw * 0.5 * 0.82;
      const y = cy + (u + v) * hh * 0.5 * 0.82;
      dots.push({ x, y, opacity: (i * 3 + j * 5) % 4 === 0 ? 1 : 0.35 });
    }
  }
  return dots;
};

const usePrefersReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState<boolean>(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (e: MediaQueryListEvent): void => setReduced(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
};

/* ------------------------------------------------------------------ */
/* Konstanta                                                           */
/* ------------------------------------------------------------------ */

const HW = 170; // setengah lebar diamond
const HH = 52; // setengah tinggi diamond
const THICKNESS = 12; // tebal sisi layer
const STACK_CX = 280; // titik tengah horizontal tumpukan
const SLOT_CY = 225; // posisi slot kosong (tempat layer seharusnya berada)
const DIM_LAYER_CY: readonly number[] = [365, 295]; // layer redup di bawah slot (bawah dulu)
const FLOAT_DOTS = buildDots(0, 0, HW, HH); // pola titik layer melayang (digambar di titik 0,0)

const SPARKLES: readonly { x: number; y: number; delay: number }[] = [
  { x: 90, y: 120, delay: 0 },
  { x: 150, y: 58, delay: 0.8 },
  { x: 480, y: 250, delay: 1.4 },
  { x: 505, y: 170, delay: 0.4 },
  { x: 110, y: 330, delay: 1.1 },
  { x: 455, y: 385, delay: 1.9 },
];

/* ------------------------------------------------------------------ */
/* Komponen                                                            */
/* ------------------------------------------------------------------ */

export function NotFoundIllustration() {
  const uid = useId().replace(/:/g, '');
  const glowId = `nf-glow-${uid}`;
  const rimId = `nf-rim-${uid}`;
  const sideId = `nf-side-${uid}`;

  // Ref ke elemen <svg> untuk mengontrol animasi SMIL
  const svgRef = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (reduced) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [reduced]);

  return (
    <svg ref={svgRef} viewBox="0 0 560 440" className="mx-auto w-full max-w-md" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.4 }} />
          <stop offset="100%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.5 }} />
        </linearGradient>
        <linearGradient id={sideId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.9 }} />
          <stop offset="100%" style={{ stopColor: 'var(--color-primary)', stopOpacity: 0.45 }} />
        </linearGradient>
      </defs>

      <line
        x1="44"
        y1="90"
        x2="44"
        y2="400"
        className="stroke-muted-foreground/40"
        strokeWidth="1.5"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <line
        x1="516"
        y1="90"
        x2="516"
        y2="400"
        className="stroke-muted-foreground/40"
        strokeWidth="1.5"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />

      {SPARKLES.map((s) => (
        <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r="2.2" className="fill-primary" opacity="0.2">
          <animate
            attributeName="opacity"
            values="0.15;1;0.15"
            dur="2.6s"
            begin={`${s.delay}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}

      <g transform="translate(398 118)">
        <ellipse cx="0" cy="12" rx="190" ry="95" fill={`url(#${glowId})`}>
          <animate attributeName="opacity" values="0.6;1;0.6" dur="3.6s" repeatCount="indefinite" />
        </ellipse>
      </g>

      {DIM_LAYER_CY.map((cy) => (
        <g key={cy} transform={`translate(${STACK_CX} ${cy})`}>
          <path d={roundedDiamond(0, THICKNESS, HW, HH)} className="fill-muted stroke-border" strokeWidth="1.5" />
          <path d={roundedDiamond(0, 0, HW, HH)} className="fill-card stroke-border" strokeWidth="1.5" />
        </g>
      ))}

      <g transform={`translate(${STACK_CX} ${SLOT_CY})`}>
        <path
          d={roundedDiamond(0, 0, HW, HH)}
          className="stroke-primary"
          strokeWidth="1.8"
          strokeDasharray="7 7"
          strokeLinecap="round"
        >
          <animate attributeName="opacity" values="0.35;1;0.35" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="stroke-dashoffset" from="0" to="-28" dur="2.2s" repeatCount="indefinite" />
        </path>
        <text
          x="0"
          y="2"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-primary font-heading"
          fontSize="34"
          fontWeight="500"
        >
          ?
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -6; 0 0"
            dur="1.8s"
            repeatCount="indefinite"
          />
        </text>
      </g>

      <path
        d="M 352 150 Q 346 186 322 206"
        className="stroke-primary/70"
        strokeWidth="2"
        strokeDasharray="2 8"
        strokeLinecap="round"
      >
        <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="1.2s" repeatCount="indefinite" />
      </path>

      <g transform="translate(398 108) scale(0.72)">
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 8 -14; 0 0; -8 -6; 0 0"
            dur="6s"
            repeatCount="indefinite"
          />
          <path d={roundedDiamond(0, THICKNESS, HW, HH)} fill={`url(#${sideId})`} />
          <path d={roundedDiamond(0, 0, HW, HH)} className="fill-card" stroke={`url(#${rimId})`} strokeWidth="3" />
          {FLOAT_DOTS.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r="2.4" className="fill-primary" opacity={dot.opacity} />
          ))}
        </g>
      </g>
    </svg>
  );
}
