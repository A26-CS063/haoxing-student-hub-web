import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface BarSeriesConfig<TItem> {
  key: string;
  label: string;
  color: string;
  getValue: (item: TItem) => number;
}

interface GroupedBarChartProps<TItem> {
  items: TItem[];
  getLabel: (item: TItem) => string;
  series: BarSeriesConfig<TItem>[];
  formatValue?: (value: number) => string;
  formatYAxis?: (value: number) => string;
  height?: number;
}

export function GroupedBarChart<TItem>({
  items,
  getLabel,
  series,
  formatValue = (value) => String(value),
  formatYAxis,
  height = 240,
}: GroupedBarChartProps<TItem>) {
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
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: serie.color }} />
            <span className="text-muted-foreground">{serie.label}</span>
          </div>
        ))}
      </div>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: formatYAxis ? 0 : -18, bottom: 0 }} barGap={4}>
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
              width={formatYAxis ? 56 : 36}
              tickFormatter={formatYAxis}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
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
                              className="size-2 rounded-[2px]"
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
              <Bar
                key={serie.key}
                dataKey={serie.key}
                name={serie.label}
                fill={serie.color}
                radius={[5, 5, 0, 0]}
                maxBarSize={36}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
