export interface HorizontalProgressItem {
  key: string;
  label: string;
  sublabel?: string;
  valueLabel: string;
  percent: number;
  color: string;
}

interface HorizontalProgressListProps {
  items: HorizontalProgressItem[];
}

export function HorizontalProgressList({ items }: HorizontalProgressListProps) {
  if (items.length === 0) {
    return (
      <div className="text-muted-foreground flex h-32 items-center justify-center text-xs">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((item) => {
        const clampedPercent = Math.max(0, Math.min(100, item.percent));
        return (
          <li key={item.key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="text-foreground truncate font-medium">{item.label}</p>
                {item.sublabel && <p className="text-muted-foreground truncate font-mono text-[11px]">{item.sublabel}</p>}
              </div>
              <span className="text-foreground shrink-0 font-mono text-[11px] font-medium">{item.valueLabel}</span>
            </div>
            <div className="bg-muted h-2 w-full overflow-hidden rounded-[2px]">
              <div
                className="h-full rounded-[2px] transition-all duration-300"
                style={{ width: `${clampedPercent}%`, backgroundColor: item.color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
