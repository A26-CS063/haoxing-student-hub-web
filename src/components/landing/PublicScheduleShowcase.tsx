import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Clock, LayoutGrid, LayoutList, MapPin, Search, UserCheck } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toWaLink } from '@/lib/cms/links';
import { cn } from '@/lib/utils';
import type { PublicClassItem } from '@/types/public.types';

interface PublicScheduleShowcaseProps {
  classes: PublicClassItem[];
  isLoading: boolean;
  errorMessage: string | null;
  whatsappNumber?: string;
}

type AvailabilityFilter = 'all' | 'available' | 'full';
type ScheduleViewMode = 'agenda' | 'grid';

function buildInquiryLink(whatsappNumber: string | undefined, classItem: PublicClassItem): string | null {
  if (!whatsappNumber) return null;
  const inquiryText = `Halo, saya ingin bertanya atau mendaftar kelas ${classItem.program.programName} (${classItem.groupName}) jam ${classItem.startTime} - ${classItem.endTime} periode ${classItem.period.month}.`;
  return toWaLink(whatsappNumber, inquiryText);
}

export function PublicScheduleShowcase({
  classes,
  isLoading,
  errorMessage,
  whatsappNumber,
}: PublicScheduleShowcaseProps) {
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('agenda');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const periodOptions = useMemo(() => {
    const periods = new Set<string>();
    for (const classItem of classes) {
      if (classItem.period.month) {
        periods.add(classItem.period.month);
      }
    }
    return Array.from(periods);
  }, [classes]);

  const scheduleStats = useMemo(() => {
    let availableClasses = 0;
    let totalRemainingSeats = 0;

    for (const classItem of classes) {
      if (!classItem.isFull) {
        availableClasses += 1;
        totalRemainingSeats += Math.max(0, classItem.remainingQuota);
      }
    }

    return {
      totalClasses: classes.length,
      availableClasses,
      fullClasses: classes.length - availableClasses,
      totalRemainingSeats,
    };
  }, [classes]);

  const filteredClasses = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return classes
      .filter((classItem) => {
        if (selectedPeriod !== 'all' && classItem.period.month !== selectedPeriod) return false;
        if (availabilityFilter === 'available' && classItem.isFull) return false;
        if (availabilityFilter === 'full' && !classItem.isFull) return false;

        if (!keyword) return true;

        return (
          classItem.program.programName.toLowerCase().includes(keyword) ||
          classItem.program.levelCode.toLowerCase().includes(keyword) ||
          classItem.groupName.toLowerCase().includes(keyword) ||
          classItem.teacher.name.toLowerCase().includes(keyword) ||
          classItem.room.toLowerCase().includes(keyword) ||
          classItem.period.month.toLowerCase().includes(keyword)
        );
      })
      .sort((firstClass, secondClass) => firstClass.startTime.localeCompare(secondClass.startTime));
  }, [classes, selectedPeriod, availabilityFilter, searchQuery]);

  const hasActiveFilter = selectedPeriod !== 'all' || availabilityFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="mt-10 border">
      {errorMessage && (
        <div className="border-b p-4">
          <Alert variant="destructive" className="rounded-none">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="bg-muted/20 flex flex-col gap-3 border-b p-4 md:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={availabilityFilter === 'all' ? 'default' : 'outline'}
              onClick={() => setAvailabilityFilter('all')}
              className="rounded-none font-mono text-xs font-normal"
            >
              Semua ({scheduleStats.totalClasses})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={availabilityFilter === 'available' ? 'default' : 'outline'}
              onClick={() => setAvailabilityFilter('available')}
              className="rounded-none font-mono text-xs font-normal"
            >
              Tersedia ({scheduleStats.availableClasses})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={availabilityFilter === 'full' ? 'default' : 'outline'}
              onClick={() => setAvailabilityFilter('full')}
              className="rounded-none font-mono text-xs font-normal"
            >
              Penuh ({scheduleStats.fullClasses})
            </Button>
            <span className="text-muted-foreground hidden pl-2 font-mono text-xs sm:inline-block">
              Total kursi tersedia: <strong className="text-foreground">{scheduleStats.totalRemainingSeats}</strong>
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari program, laoshi, ruang..."
                className="bg-background h-9 rounded-none pl-9 text-xs"
                aria-label="Cari jadwal kelas"
              />
            </div>

            <div
              className="bg-background inline-flex shrink-0 border p-0.5"
              role="group"
              aria-label="Mode tampilan jadwal"
            >
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'agenda' ? 'default' : 'ghost'}
                onClick={() => setViewMode('agenda')}
                className="h-7 gap-1.5 rounded-none px-2.5 font-mono text-xs font-normal"
                aria-pressed={viewMode === 'agenda'}
              >
                <LayoutList className="size-3.5" />
                Agenda
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                onClick={() => setViewMode('grid')}
                className="h-7 gap-1.5 rounded-none px-2.5 font-mono text-xs font-normal"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="size-3.5" />
                Kartu
              </Button>
            </div>
          </div>
        </div>

        {periodOptions.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
            <span className="text-muted-foreground mr-1 font-mono text-[11px]">Periode:</span>
            <Button
              type="button"
              size="sm"
              variant={selectedPeriod === 'all' ? 'secondary' : 'ghost'}
              onClick={() => setSelectedPeriod('all')}
              className="h-7 rounded-none px-2.5 font-mono text-[11px] font-normal"
            >
              Semua bulan
            </Button>
            {periodOptions.map((periodMonth) => (
              <Button
                key={periodMonth}
                type="button"
                size="sm"
                variant={selectedPeriod === periodMonth ? 'secondary' : 'ghost'}
                onClick={() => setSelectedPeriod(periodMonth)}
                className="h-7 rounded-none px-2.5 font-mono text-[11px] font-normal"
              >
                {periodMonth}
              </Button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        viewMode === 'agenda' ? (
          <div className="divide-y">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={`agenda-skeleton-${index}`} className="grid gap-4 p-5 md:grid-cols-12 md:items-center md:px-6">
                <div className="space-y-1.5 md:col-span-3">
                  <Skeleton className="h-5 w-32 rounded-none" />
                  <Skeleton className="h-3.5 w-20 rounded-none" />
                </div>
                <div className="space-y-1.5 md:col-span-4">
                  <Skeleton className="h-5 w-48 rounded-none" />
                  <Skeleton className="h-3.5 w-36 rounded-none" />
                </div>
                <div className="space-y-1.5 md:col-span-3">
                  <Skeleton className="h-4 w-28 rounded-none" />
                  <Skeleton className="h-2 w-full rounded-none" />
                </div>
                <div className="md:col-span-2 md:flex md:justify-end">
                  <Skeleton className="h-8 w-full rounded-none md:w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-hidden">
            <div className="-mr-px -mb-px grid sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={`schedule-skeleton-${index}`} className="flex flex-col gap-4 border-r border-b p-6">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-24 rounded-none" />
                    <Skeleton className="h-5 w-20 rounded-none" />
                  </div>
                  <Skeleton className="h-7 w-4/5 rounded-none" />
                  <div className="space-y-2.5 pt-2">
                    <Skeleton className="h-4 w-2/3 rounded-none" />
                    <Skeleton className="h-4 w-1/2 rounded-none" />
                    <Skeleton className="h-4 w-3/4 rounded-none" />
                  </div>
                  <Skeleton className="mt-2 h-2 w-full rounded-none" />
                  <Skeleton className="mt-2 h-9 w-full rounded-none" />
                </div>
              ))}
            </div>
          </div>
        )
      ) : filteredClasses.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
          <p className="text-foreground text-sm font-medium">
            {classes.length === 0
              ? 'Belum ada jadwal kelas aktif untuk ditampilkan.'
              : 'Tidak ada jadwal kelas yang cocok dengan pencarian atau filter.'}
          </p>
          {hasActiveFilter && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-none"
              onClick={() => {
                setSelectedPeriod('all');
                setAvailabilityFilter('all');
                setSearchQuery('');
              }}
            >
              Reset filter jadwal
            </Button>
          )}
        </div>
      ) : viewMode === 'agenda' ? (
        <div className="divide-y">
          {filteredClasses.map((classItem) => {
            const quotaMax = Math.max(1, classItem.quotaMax);
            const occupancyPercent = Math.min(100, Math.round((classItem.enrolledCount / quotaMax) * 100));
            const registrationLink = buildInquiryLink(whatsappNumber, classItem);

            return (
              <div
                key={classItem.classId}
                className="hover:bg-muted/15 grid gap-4 p-5 transition-colors md:grid-cols-12 md:items-center md:px-6"
              >
                <div className="space-y-1 md:col-span-3">
                  <div className="flex items-center gap-2">
                    <Clock className="text-primary size-4 shrink-0" aria-hidden="true" />
                    <span className="text-foreground font-mono text-sm font-medium tabular-nums">
                      {classItem.startTime} – {classItem.endTime} WIB
                    </span>
                  </div>
                  <div className="text-muted-foreground flex items-center gap-2 pl-6 font-mono text-[11px]">
                    <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                    <span>{classItem.period.month}</span>
                  </div>
                </div>

                <div className="space-y-1.5 md:col-span-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="rounded-none font-mono text-[10px] font-normal">
                      {classItem.program.levelCode} · Kelompok {classItem.groupName}
                    </Badge>
                    <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                      <MapPin className="size-3 shrink-0" aria-hidden="true" />
                      {classItem.room}
                    </span>
                  </div>
                  <p className="font-heading text-foreground text-lg font-medium tracking-tight">
                    {classItem.program.programName}
                  </p>
                </div>

                <div className="space-y-2 md:col-span-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-foreground inline-flex items-center gap-1.5 text-xs font-medium">
                      <UserCheck className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
                      {classItem.teacher.name}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        'rounded-none font-mono text-[10px] font-normal',
                        classItem.isFull
                          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
                      )}
                    >
                      {classItem.isFull ? 'Penuh' : `Sisa ${classItem.remainingQuota}`}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="bg-muted h-1.5 flex-1 overflow-hidden">
                      <div
                        className={cn(
                          'h-full transition-all duration-300',
                          classItem.isFull ? 'bg-rose-500' : 'bg-primary',
                        )}
                        style={{ width: `${occupancyPercent}%` }}
                      />
                    </div>
                    <span className="text-muted-foreground font-mono text-[10px] tabular-nums">
                      {classItem.enrolledCount}/{classItem.quotaMax}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-2 md:flex md:justify-end">
                  {registrationLink && (
                    <Button
                      asChild
                      size="sm"
                      variant={classItem.isFull ? 'outline' : 'default'}
                      className="w-full justify-between rounded-none font-normal md:w-auto"
                    >
                      <a href={registrationLink} target="_blank" rel="noopener noreferrer">
                        <span>{classItem.isFull ? 'Tanya jadwal' : 'Daftar'}</span>
                        <ArrowRight className="size-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden">
          <div className="-mr-px -mb-px grid sm:grid-cols-2 lg:grid-cols-3">
            {filteredClasses.map((classItem) => {
              const quotaMax = Math.max(1, classItem.quotaMax);
              const occupancyPercent = Math.min(100, Math.round((classItem.enrolledCount / quotaMax) * 100));
              const registrationLink = buildInquiryLink(whatsappNumber, classItem);

              return (
                <Card
                  key={classItem.classId}
                  className="bg-background flex flex-col gap-0 rounded-none border-0 border-r border-b py-0 shadow-none"
                >
                  <CardHeader className="gap-3 p-6 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="rounded-none font-mono text-[11px] font-normal">
                        {classItem.program.levelCode} · Kelompok {classItem.groupName}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          'rounded-none font-mono text-[11px] font-normal',
                          classItem.isFull
                            ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
                        )}
                      >
                        {classItem.isFull ? 'Kuota penuh' : `Sisa ${classItem.remainingQuota} kursi`}
                      </Badge>
                    </div>

                    <CardTitle className="font-heading text-xl font-medium tracking-tight">
                      {classItem.program.programName}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col justify-between gap-5 px-6 pb-6">
                    <div className="text-muted-foreground space-y-2.5 text-sm">
                      <div className="flex items-center gap-2.5">
                        <Clock className="text-primary size-4 shrink-0" aria-hidden="true" />
                        <span className="text-foreground font-mono text-xs font-medium tabular-nums">
                          {classItem.startTime} – {classItem.endTime} WIB
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <CalendarDays className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        <span className="text-xs">{classItem.period.month}</span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <MapPin className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        <span className="text-xs">{classItem.room}</span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <UserCheck className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        <span className="text-foreground text-xs font-medium">{classItem.teacher.name}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-muted-foreground">Keterisian kuota</span>
                        <span className="text-foreground tabular-nums">
                          {classItem.enrolledCount}/{classItem.quotaMax} siswa
                        </span>
                      </div>
                      <div className="bg-muted h-1.5 w-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full transition-all duration-300',
                            classItem.isFull ? 'bg-rose-500' : 'bg-primary',
                          )}
                          style={{ width: `${occupancyPercent}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>

                  {registrationLink && (
                    <CardFooter className="mt-auto border-t p-6">
                      <Button
                        asChild
                        size="sm"
                        variant={classItem.isFull ? 'outline' : 'default'}
                        className="w-full justify-between rounded-none font-normal"
                      >
                        <a href={registrationLink} target="_blank" rel="noopener noreferrer">
                          <span>{classItem.isFull ? 'Tanya jadwal lain' : 'Daftar kelas ini'}</span>
                          <ArrowRight className="size-4" />
                        </a>
                      </Button>
                    </CardFooter>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
