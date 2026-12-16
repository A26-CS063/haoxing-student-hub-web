import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { financeService } from '@/services/finance/finance.service';
import type {
  CreateLedgerPayload,
  CreatePaymentPayload,
  CreateRefundPayload,
  FinanceReportQueryParams,
  LedgerQueryParams,
  PaymentQueryParams,
  RefundQueryParams,
  UpdateLedgerPayload,
  UpdateRefundPayload,
} from '@/types/finance.types';

export function useFinanceSummaryQuery(params: FinanceReportQueryParams) {
  return useQuery({
    queryKey: queryKeys.finance.summary(params),
    queryFn: () => financeService.getMonthlySummary(params),
  });
}

export function useFinanceLedgerQuery(params: LedgerQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.finance.ledger(params),
    queryFn: () => financeService.getLedger(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFinancePaymentsQuery(params: PaymentQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.finance.payments(params),
    queryFn: () => financeService.getPayments(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFinanceRefundsQuery(params: RefundQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.finance.refunds(params),
    queryFn: () => financeService.getRefunds(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFinancePaymentDetailQuery(id: string | null) {
  return useQuery({
    queryKey: queryKeys.finance.paymentDetail(id ?? ''),
    queryFn: () => financeService.getPaymentById(id!),
    enabled: Boolean(id),
  });
}

export function useFinanceMutations() {
  const queryClient = useQueryClient();

  const invalidateFinance = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.finance.all,
    });

  const createPayment = useMutation({
    mutationFn: (payload: CreatePaymentPayload) => financeService.createPayment(payload),
    onSuccess: () => {
      toast.success('Pembayaran siswa berhasil dicatat.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal mencatat pembayaran.')),
  });

  const deletePayment = useMutation({
    mutationFn: (id: string) => financeService.deletePayment(id),
    onSuccess: () => {
      toast.success('Pembayaran berhasil dihapus.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus pembayaran.')),
  });

  const createLedger = useMutation({
    mutationFn: (payload: CreateLedgerPayload) => financeService.createLedger(payload),
    onSuccess: () => {
      toast.success('Transaksi buku kas berhasil dicatat.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal mencatat transaksi kas.')),
  });

  const updateLedger = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateLedgerPayload }) =>
      financeService.updateLedger(id, payload),
    onSuccess: () => {
      toast.success('Transaksi buku kas berhasil diperbarui.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui transaksi kas.')),
  });

  const deleteLedger = useMutation({
    mutationFn: (id: string) => financeService.deleteLedger(id),
    onSuccess: () => {
      toast.success('Transaksi buku kas berhasil dihapus.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus transaksi kas.')),
  });

  const createRefund = useMutation({
    mutationFn: (payload: CreateRefundPayload) => financeService.createRefund(payload),
    onSuccess: () => {
      toast.success('Pengajuan refund berhasil dicatat.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal mencatat pengajuan refund.')),
  });

  const updateRefund = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRefundPayload }) =>
      financeService.updateRefund(id, payload),
    onSuccess: () => {
      toast.success('Status kelayakan refund diperbarui.');
      void invalidateFinance();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui refund.')),
  });

  return {
    createPayment,
    deletePayment,
    createLedger,
    updateLedger,
    deleteLedger,
    createRefund,
    updateRefund,
  };
}
