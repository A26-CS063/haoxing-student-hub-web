import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

export interface DonutSliceItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  slices: DonutSliceItem[];
  centerLabel: string;
  centerValue: string | number;
  formatValue?: (value: number) => string;
}

export function DonutChart({
  slices,
  centerLabel,
  centerValue,
  formatValue = (value) => String(value),
}: DonutChartProps) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  if (slices.length === 0 || total === 0) {
    return (
      <div className="text-muted-foreground flex h-44 items-center justify-center text-xs">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={74}
              paddingAngle={3}
              cornerRadius={4}
              stroke="none"
            >
              {slices.map((slice) => (
                <Cell key={slice.key} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as DonutSliceItem;
                const percent = Math.round((item.value / total) * 100);
                return (
                  <div className="bg-popover text-popover-foreground rounded-lg border px-3 py-2 text-xs shadow-md">
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <p className="mt-1 font-mono font-semibold">
                      {formatValue(item.value)} ({percent}%)
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-heading text-foreground text-2xl font-medium tracking-tight">{centerValue}</span>
          <span className="text-muted-foreground font-mono text-[10px] uppercase">{centerLabel}</span>
        </div>
      </div>

      <ul className="flex w-full min-w-0 flex-1 flex-col gap-2">
        {slices.map((slice) => {
          const percent = Math.round((slice.value / total) * 100);
          return (
            <li key={slice.key} className="hover:bg-muted/40 flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                <span className="text-foreground truncate">{slice.label}</span>
              </span>
              <span className="text-muted-foreground shrink-0 font-mono text-[11px]">
                <strong className="text-foreground">{formatValue(slice.value)}</strong> ({percent}%)
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
