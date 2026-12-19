import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface HorizontalBarItem {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
  maxValue?: number;
  valueLabel: string;
  color: string;
}

interface HorizontalBarChartProps {
  items: HorizontalBarItem[];
  unitSuffix?: string;
  height?: number;
}

export function HorizontalBarChart({ items, unitSuffix = '', height = 220 }: HorizontalBarChartProps) {
  if (items.length === 0) {
    return (
      <div className="text-muted-foreground flex h-40 items-center justify-center text-xs">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={items} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            tickFormatter={(val) => `${val}${unitSuffix}`}
          />
          <YAxis
            type="category"
            dataKey="label"
            tickLine={false}
            axisLine={false}
            width={132}
            tick={{ fill: 'var(--foreground)', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const item = payload[0].payload as HorizontalBarItem;
              return (
                <div className="bg-popover text-popover-foreground rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{item.label}</p>
                  {item.sublabel && <p className="text-muted-foreground mt-0.5 text-[11px]">{item.sublabel}</p>}
                  <p className="mt-1 font-mono font-semibold">{item.valueLabel}</p>
                </div>
              );
            }}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22} background={{ fill: 'var(--muted)', radius: 6 }}>
            {items.map((item) => (
              <Cell key={item.key} fill={item.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
