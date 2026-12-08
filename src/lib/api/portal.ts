import { api } from "./client";
import type {
  AppNotification,
  Lease,
  Order,
  Paginated,
  RentCharge,
  RentalApplication,
  Wallet,
  WalletTransaction,
} from "./types";

/* ---------------------------- Rental Applications --------------------------- */

export async function fetchApplications(signal?: AbortSignal): Promise<RentalApplication[]> {
  const res = await api<{ data: RentalApplication[] }>("/applications", { signal });
  return res.data;
}

export function applyForRental(
  slug: string,
  input: {
    unit_id?: number;
    desired_start_date: string;
    occupation?: string;
    message?: string;
  },
) {
  return api<{ data: RentalApplication; message: string }>(
    `/listings/${encodeURIComponent(slug)}/apply`,
    { method: "POST", body: input },
  );
}

/* ------------------------------- Sales Orders ------------------------------- */

export async function fetchOrders(signal?: AbortSignal): Promise<Order[]> {
  const res = await api<{ data: Order[] }>("/orders", { signal });
  return res.data;
}

export function placeOrder(slug: string) {
  return api<{ data: Order; whatsapp_url?: string; message: string }>(
    `/listings/${encodeURIComponent(slug)}/orders`,
    { method: "POST" },
  );
}

export function payOrder(orderId: number, amountNaira: number) {
  return api<{ message: string; order: Order }>(`/orders/${orderId}/pay`, {
    method: "POST",
    body: { amount: amountNaira },
  });
}

export function payOrderInstalment(orderId: number, instalmentId: number) {
  return api<{ message: string; order: Order }>(
    `/orders/${orderId}/instalments/${instalmentId}/pay`,
    { method: "POST" },
  );
}

/* ---------------------------------- Leases ---------------------------------- */

export async function fetchLeases(signal?: AbortSignal): Promise<Lease[]> {
  const res = await api<{ data: Lease[] }>("/leases", { signal });
  return res.data;
}

export async function fetchCurrentLease(signal?: AbortSignal): Promise<Lease | null> {
  const res = await api<{ data: Lease | null }>("/lease", { signal });
  return res.data;
}

export function payRentCharge(rentChargeId: number) {
  return api<{ message: string }>(`/payments/${rentChargeId}/pay`, {
    method: "POST",
  });
}

/* ---------------------------------- Wallet ---------------------------------- */

export async function fetchWallet(signal?: AbortSignal): Promise<Wallet> {
  const res = await api<{ data: Wallet }>("/wallet", { signal });
  return res.data;
}

export function fetchWalletTransactions(
  params: { type?: string; q?: string; per_page?: number; page?: number } = {},
  signal?: AbortSignal,
) {
  return api<Paginated<WalletTransaction>>("/wallet/transactions", {
    query: params,
    signal,
  });
}

export function provisionVirtualAccount() {
  return api<{ message: string; data: Wallet }>("/wallet/virtual-account", {
    method: "POST",
  });
}

export function fundWallet(amountNaira: number) {
  return api<{ data: WalletTransaction | null; wallet: Wallet }>(
    "/wallet/fund",
    { method: "POST", body: { amount: amountNaira } },
  );
}

export function fetchRentCharges(perPage = 20, signal?: AbortSignal) {
  return api<Paginated<RentCharge>>("/payments", {
    query: { per_page: perPage },
    signal,
  });
}

/* ------------------------------- Notifications ------------------------------ */

export function fetchNotifications(page = 1, signal?: AbortSignal) {
  return api<{
    data: AppNotification[];
    meta: { current_page: number; last_page: number; total: number; unread: number };
  }>("/notifications", { query: { page }, signal });
}

export function markNotificationRead(id: string) {
  return api<{ message: string }>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "POST",
  });
}

export function markAllNotificationsRead() {
  return api<{ message: string }>("/notifications/read-all", {
    method: "POST",
  });
}
