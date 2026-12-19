import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface TrendSeriesConfig<TItem> {
  key: string;
  label: string;
  colorClass?: string;
  strokeColor: string;
  getValue: (item: TItem) => number;
}

interface AreaTrendChartProps<TItem> {
  items: TItem[];
  getLabel: (item: TItem) => string;
  series: TrendSeriesConfig<TItem>[];
  formatValue?: (value: number) => string;
  height?: number;
}

export function AreaTrendChart<TItem>({
  items,
  getLabel,
  series,
  formatValue = (value) => String(value),
  height = 240,
}: AreaTrendChartProps<TItem>) {
  const baseGradientId = useId().replace(/:/g, '');

  if (items.length === 0 || series.length === 0) {
    return (
      <div className="text-muted-foreground flex h-48 items-center justify-center text-xs">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  const chartData = items.map((item) => {
    const row: Record<string, string | number> = { label: getLabel(item) };
    for (const serie of series) {
      row[serie.key] = serie.getValue(item);
    }
    return row;
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        {series.map((serie) => (
          <div key={serie.key} className="flex items-center gap-1.5 text-xs">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: serie.strokeColor }} />
            <span className="text-muted-foreground">{serie.label}</span>
          </div>
        ))}
      </div>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              {series.map((serie) => (
                <linearGradient key={serie.key} id={`${baseGradientId}-${serie.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={serie.strokeColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={serie.strokeColor} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border)', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="bg-popover text-popover-foreground rounded-lg border px-3 py-2 text-xs shadow-md">
                    <p className="mb-1.5 font-mono text-[11px] font-semibold">{String(label)}</p>
                    <div className="flex flex-col gap-1">
                      {payload.map((entry) => (
                        <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: String(entry.color ?? 'var(--primary)') }}
                            />
                            {entry.name}
                          </span>
                          <span className="font-mono font-semibold">{formatValue(Number(entry.value ?? 0))}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }}
            />
            {series.map((serie) => (
              <Area
                key={serie.key}
                type="monotone"
                dataKey={serie.key}
                name={serie.label}
                stroke={serie.strokeColor}
                strokeWidth={2.25}
                fill={`url(#${baseGradientId}-${serie.key})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--background)' }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
