import { useEffect, useId, useState } from 'react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Point = readonly [number, number];

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const fmt = (p: Point): string => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const roundedDiamond = (cx: number, cy: number, hw: number, hh: number, round = 0.14): string => {
  const t: Point = [cx, cy - hh];
  const r: Point = [cx + hw, cy];
  const b: Point = [cx, cy + hh];
  const l: Point = [cx - hw, cy];

  const cT = {
    s: lerp(t, l, round),
    e: lerp(t, r, round),
  };
  const cR = {
    s: lerp(r, t, round),
    e: lerp(r, b, round),
  };
  const cB = {
    s: lerp(b, r, round),
    e: lerp(b, l, round),
  };
  const cL = {
    s: lerp(l, b, round),
    e: lerp(l, t, round),
  };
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
  const size = 11;
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      const u = (i / (size - 1)) * 2 - 1;
      const v = (j / (size - 1)) * 2 - 1;

      const x = cx + (u - v) * hw * 0.5 * 0.82;
      const y = cy + (u + v) * hh * 0.5 * 0.82;

      dots.push({
        x,
        y,
        opacity: (i * 3 + j * 5) % 4 === 0 ? 1 : 0.35,
      });
    }
  }
  return dots;
};

/* ------------------------------------------------------------------ */
/* Data & konstanta                                                    */
/* ------------------------------------------------------------------ */

interface StackStage {
  id: string;
  label: string;
  text: string;
  title: string;
  subtitle: string;
}

const STACK_STAGES: readonly [StackStage, ...StackStage[]] = [
  {
    id: 'fondasi',
    label: 'Fondasi',
    text: 'Pinyin, nada, dan kosakata dasar dibangun pelan tapi pasti.',
    title: 'Dasar kuat',
    subtitle: 'Pinyin & nada',
  },
  {
    id: 'praktik',
    label: 'Praktik',
    text: 'Latihan percakapan harian bareng Laoshi dengan umpan balik langsung.',
    title: 'Aktif bicara',
    subtitle: 'Bareng Laoshi',
  },
  {
    id: 'evaluasi',
    label: 'Evaluasi',
    text: 'Kuis dan penilaian rutin untuk memantau perkembangan tiap bulan.',
    title: 'Terukur',
    subtitle: 'Progres tiap bulan',
  },
  {
    id: 'hsk',
    label: 'Persiapan HSK',
    text: 'Simulasi soal dan target level supaya terbiasa dengan pola ujian.',
    title: 'Siap ujian HSK',
    subtitle: 'Naik level bertahap',
  },
  {
    id: 'nyata',
    label: 'Percakapan nyata',
    text: 'Mandarin yang siap dipakai untuk kuliah, kerja, dan bepergian.',
    title: 'Siap dipakai',
    subtitle: 'Di dunia nyata',
  },
];

const CHIP_LEFT = 'KELAS';
const CHIP_RIGHT = 'HSK';

const STAGE_INTERVAL_MS = 2800;

const CX = 280;
const HW = 190;
const HH = 58;
const THICKNESS = 14;

const LAYER_CY: readonly number[] = [125, 200, 275, 350, 425];

const LAYER_ORDER: readonly {
  cy: number;
  index: number;
}[] = LAYER_CY.map((cy, index) => ({
  cy,
  index,
})).reverse();

const DOTS = buildDots(CX, 0, HW, HH);

/* ------------------------------------------------------------------ */
/* Hook: hormati pengaturan "reduce motion" di OS/browser              */
/* ------------------------------------------------------------------ */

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
/* Komponen utama                                                      */
/* ------------------------------------------------------------------ */

interface GrayLayerProps {
  cy: number;
  visible: boolean;
  className: string;
}

function GrayLayer({ cy, visible, className }: GrayLayerProps) {
  return (
    <g
      transform={`translate(0 ${cy})`}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
      }}
    >
      <path d={roundedDiamond(CX, THICKNESS, HW, HH)} className="fill-muted stroke-border" strokeWidth="1.5" />

      <path d={roundedDiamond(CX, 0, HW, HH)} className="fill-card stroke-border" strokeWidth="1.5" />
    </g>
  );
}

export function LayerStackIllustration() {
  const uid = useId().replace(/:/g, '');
  const glowId = `glow-${uid}`;
  const rimId = `rim-${uid}`;
  const sideId = `side-${uid}`;

  const reduced = usePrefersReducedMotion();

  const [active, setActive] = useState<number>(0);

  const [paused, setPaused] = useState<boolean>(false);

  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % STACK_STAGES.length);
    }, STAGE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [reduced, paused]);

  const stage = STACK_STAGES[active] ?? STACK_STAGES[0];
  const activeCy = LAYER_CY[active] ?? LAYER_CY[0] ?? 0;

  const slide = reduced ? '' : 'transition-transform duration-700 ease-in-out';

  const fadeBehind = reduced ? '' : 'transition-opacity duration-300 delay-300';
  const fadeFront = reduced ? '' : 'transition-opacity duration-500';

  return (
    <div
      className="mx-auto w-full max-w-md"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative aspect-[560/500] w-full">
        <svg viewBox="0 0 560 500" className="absolute inset-0 size-full" aria-hidden="true" fill="none">
          <defs>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 0.4,
                }}
              />
              <stop
                offset="100%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 0,
                }}
              />
            </radialGradient>

            <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
              <stop
                offset="0%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 1,
                }}
              />
              <stop
                offset="100%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 0.5,
                }}
              />
            </linearGradient>

            <linearGradient id={sideId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 0.9,
                }}
              />
              <stop
                offset="100%"
                style={{
                  stopColor: 'var(--color-primary)',
                  stopOpacity: 0.45,
                }}
              />
            </linearGradient>
          </defs>

          <line
            x1="44"
            y1="100"
            x2="44"
            y2="420"
            className="stroke-muted-foreground/40"
            strokeWidth="1.5"
            strokeDasharray="1 7"
            strokeLinecap="round"
          />
          <line
            x1="516"
            y1="100"
            x2="516"
            y2="420"
            className="stroke-muted-foreground/40"
            strokeWidth="1.5"
            strokeDasharray="1 7"
            strokeLinecap="round"
          />

          <g>
            {LAYER_ORDER.map(({ cy, index }) => (
              <GrayLayer key={cy} cy={cy} visible={index > active} className={fadeBehind} />
            ))}
          </g>

          <g
            className={slide}
            style={{
              transform: `translateY(${activeCy}px)`,
            }}
          >
            <ellipse cx={CX} cy={24} rx="250" ry="110" fill={`url(#${glowId})`} />
          </g>

          <g
            className={slide}
            style={{
              transform: `translateY(${activeCy}px)`,
            }}
          >
            <g>
              {!reduced && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 0; 0 -5; 0 0"
                  dur="4s"
                  repeatCount="indefinite"
                />
              )}

              <path d={roundedDiamond(CX, THICKNESS, HW, HH)} fill={`url(#${sideId})`} />

              <path
                d={roundedDiamond(CX, 0, HW, HH)}
                className="fill-card"
                stroke={`url(#${rimId})`}
                strokeWidth="2.5"
              />

              {DOTS.map((dot, i) => (
                <circle key={i} cx={dot.x} cy={dot.y} r="2" className="fill-primary" opacity={dot.opacity} />
              ))}

              <line x1="92" y1="30" x2="172" y2="25" className="stroke-muted-foreground/50" strokeWidth="1.5" />
              <line x1="468" y1="30" x2="388" y2="25" className="stroke-muted-foreground/50" strokeWidth="1.5" />

              <path d={roundedDiamond(62, 30, 30, 15, 0.2)} className="fill-card stroke-primary" strokeWidth="1.5" />
              <text
                x="62"
                y="30"
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-foreground font-mono"
                fontSize="8"
                letterSpacing="0.5"
              >
                {CHIP_LEFT}
              </text>

              <path d={roundedDiamond(498, 30, 30, 15, 0.2)} className="fill-card stroke-primary" strokeWidth="1.5" />
              <text
                x="498"
                y="30"
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-foreground font-mono"
                fontSize="8"
                letterSpacing="0.5"
              >
                {CHIP_RIGHT}
              </text>
            </g>
          </g>

          <g>
            {LAYER_ORDER.map(({ cy, index }) => (
              <GrayLayer key={cy} cy={cy} visible={index < active} className={fadeFront} />
            ))}
          </g>
        </svg>

        <Card className="bg-card/90 absolute bottom-[3%] left-0 w-[52%] gap-1.5 rounded-xl px-4 py-3 shadow-sm backdrop-blur">
          <div key={stage.id} className="animate-in fade-in slide-in-from-bottom-1 flex flex-col gap-1.5 duration-500">
            <div className="text-foreground flex items-center gap-2 text-xs font-medium">
              <span className="bg-primary size-2.5 rounded-full" aria-hidden="true" />
              {stage.label}
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">{stage.text}</p>
          </div>
        </Card>

        <Card className="bg-card/90 absolute right-0 bottom-0 w-[40%] gap-1 rounded-xl px-4 py-3 shadow-sm backdrop-blur">
          <div key={stage.id} className="animate-in fade-in slide-in-from-bottom-1 flex flex-col gap-1 duration-500">
            <p className="text-foreground text-xs font-medium">{stage.title}</p>
            <p className="text-muted-foreground text-xs">{stage.subtitle}</p>
          </div>
        </Card>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1" role="tablist" aria-label="Tahap belajar">
        {STACK_STAGES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={s.label}
            onClick={() => setActive(i)}

            className="group flex h-5 items-center"
          >
            <span
              className={cn(
                'h-1.5 rounded-full transition-all duration-500',
                i === active ? 'bg-primary w-8' : 'bg-border group-hover:bg-muted-foreground/40 w-4',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
