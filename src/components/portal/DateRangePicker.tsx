import { format } from 'date-fns';
import { id as indonesianLocale } from 'date-fns/locale';
import { CalendarIcon, X } from 'lucide-react';
import type { DateRange } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DateRangePickerProps {
  value: DateRange | undefined;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
  className?: string;
  align?: 'start' | 'center' | 'end';
}

export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Pilih rentang tanggal',
  className,
  align = 'start',
}: DateRangePickerProps) {
  const hasSelection = Boolean(value?.from);

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-full flex-1 justify-start rounded-none px-3 text-left font-normal"
          >
            <CalendarIcon className="size-4 shrink-0" />
            {value?.from ? (
              value.to ? (
                <span className="truncate">
                  {format(value.from, 'dd MMM yyyy', { locale: indonesianLocale })} -{' '}
                  {format(value.to, 'dd MMM yyyy', { locale: indonesianLocale })}
                </span>
              ) : (
                <span className="truncate">{format(value.from, 'dd MMM yyyy', { locale: indonesianLocale })}</span>
              )
            ) : (
              <span className="text-muted-foreground truncate">{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto rounded-none p-0" align={align}>
          <Calendar mode="range" defaultMonth={value?.from} selected={value} onSelect={onChange} numberOfMonths={2} />
        </PopoverContent>
      </Popover>

      {hasSelection && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0 rounded-none"
          aria-label="Hapus rentang tanggal"
          title="Hapus rentang tanggal"
          onClick={() => onChange(undefined)}
        >
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}
