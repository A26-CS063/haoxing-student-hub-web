import { useMemo, type ReactNode } from 'react';
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  skeletonWidthClass?: string;
  render: (row: T, index: number) => ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T, index: number) => string;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  skeletonRows?: number;
  emptyMessage?: string;
  footer?: ReactNode;
  toolbar?: ReactNode;
  className?: string;
}

export function TableSkeletonRows({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return (
    <>
      {Array.from({
        length: rows,
      }).map((_, rowIdx) => (
        <TableRow key={`skeleton-row-${rowIdx}`} className="hover:bg-transparent">
          {Array.from({
            length: columns,
          }).map((__, colIdx) => (
            <TableCell key={`skeleton-cell-${rowIdx}-${colIdx}`} className="py-3.5">
              <Skeleton
                className={cn(
                  'h-4',
                  colIdx === 0 ? 'w-24' : colIdx === columns - 1 ? 'ml-auto w-16' : 'w-full max-w-[140px]',
                )}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  isFetching = false,
  isError = false,
  errorMessage,
  onRetry,
  skeletonRows = 5,
  emptyMessage = 'Belum ada data untuk ditampilkan.',
  footer,
  toolbar,
  className,
}: DataTableProps<T>) {
  const columnDefs = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((col) => ({
        id: col.key,
        header: () => col.header,
        cell: ({ row }) => col.render(row.original, row.index),
        meta: {
          align: col.align,
          headerClassName: col.headerClassName,
          cellClassName: col.cellClassName,
        },
      })),
    [columns],
  );

  const table = useReactTable({
    data,
    columns: columnDefs,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row, index) => getRowKey(row, index),
  });

  const rows = table.getRowModel().rows;

  return (
    <Card className={cn('gap-0 overflow-hidden rounded-none py-0 shadow-none', className)}>
      {toolbar && <div className="border-b px-4 py-3">{toolbar}</div>}

      <div className="relative">
        {isFetching && !isLoading && (
          <div
            role="status"
            aria-label="Menyinkronkan data terbaru"
            className="bg-primary/15 pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden"
          >
            <div className="bg-primary h-full w-full animate-pulse" />
          </div>
        )}

        <Table>
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-muted/50">
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as
                    | {
                        align?: 'left' | 'right' | 'center';
                        headerClassName?: string;
                      }
                    | undefined;
                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        'text-muted-foreground h-10 px-4 font-mono text-xs font-normal',
                        meta?.align === 'right' && 'text-right',
                        meta?.align === 'center' && 'text-center',
                        meta?.headerClassName,
                      )}
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody className={cn(isFetching && !isLoading && 'opacity-65 transition-opacity')}>
            {isLoading ? (
              Array.from({
                length: skeletonRows,
              }).map((_, rowIdx) => (
                <TableRow key={`loading-row-${rowIdx}`} className="hover:bg-transparent">
                  {columns.map((col, colIdx) => (
                    <TableCell
                      key={`loading-cell-${col.key}-${rowIdx}`}
                      className={cn('px-4 py-3.5', col.cellClassName)}
                    >
                      <Skeleton
                        className={cn(
                          'h-4',
                          col.align === 'right' && 'ml-auto',
                          col.align === 'center' && 'mx-auto',
                          col.skeletonWidthClass ?? (colIdx === 0 ? 'w-24' : 'w-full max-w-[150px]'),
                        )}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : isError ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="px-4 py-10">
                  <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
                    <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-10 items-center justify-center rounded-full border">
                      <AlertCircle className="size-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-heading text-foreground text-sm font-medium">Gagal memuat data</p>
                      <p className="text-muted-foreground text-xs">
                        {errorMessage || 'Terjadi kesalahan saat mengambil data dari server.'}
                      </p>
                    </div>
                    {onRetry && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg px-3 text-xs"
                        onClick={onRetry}
                      >
                        <RefreshCw className="size-3.5" />
                        Coba lagi
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="px-4 py-12">
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-center">
                    <div className="bg-muted/40 text-muted-foreground flex size-10 items-center justify-center rounded-full border">
                      <Inbox className="size-5" aria-hidden="true" />
                    </div>
                    <p className="text-foreground text-sm font-medium">Data kosong</p>
                    <p className="text-muted-foreground text-xs">{emptyMessage}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-muted/30">
                  {row.getVisibleCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as
                      | {
                          align?: 'left' | 'right' | 'center';
                          cellClassName?: string;
                        }
                      | undefined;
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          'px-4 py-3 text-sm',
                          meta?.align === 'right' && 'text-right',
                          meta?.align === 'center' && 'text-center',
                          meta?.cellClassName,
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {footer}
    </Card>
  );
}
