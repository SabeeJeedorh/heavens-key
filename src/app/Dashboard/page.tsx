"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearSession, readSession, refreshSession, type Session } from "@/lib/account";
import { ApiError } from "@/lib/api/client";
import {
  fetchApplications,
  fetchLeases,
  fetchNotifications,
  fetchOrders,
  fetchWallet,
  fetchWalletTransactions,
  fundWallet,
  markAllNotificationsRead,
  markNotificationRead,
  payOrder,
  payOrderInstalment,
  payRentCharge,
  provisionVirtualAccount,
} from "@/lib/api/portal";
import type {
  AppNotification,
  Lease,
  Order,
  RentalApplication,
  Wallet,
  WalletTransaction,
} from "@/lib/api/types";
import PageBackLink from "@/components/PageBackLink";

type Tab = "wallet" | "leases" | "orders" | "applications" | "notifications";

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(() => readSession());
  const [tab, setTab] = useState<Tab>("wallet");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [fundAmount, setFundAmount] = useState("50000");
  const [orderPayAmount, setOrderPayAmount] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [w, tx, ls, ord, app, notif] = await Promise.all([
        fetchWallet(),
        fetchWalletTransactions({ per_page: 20 }),
        fetchLeases(),
        fetchOrders(),
        fetchApplications(),
        fetchNotifications(1),
      ]);
      setWallet(w);
      setTransactions(tx.data);
      setLeases(ls);
      setOrders(ord);
      setApplications(app);
      setNotifications(notif.data);
      setUnreadCount(notif.meta.unread);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isUnauthenticated) {
        router.replace("/Auth/login");
        return;
      }
      setError(err instanceof ApiError ? err.message : "Could not load portal data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refreshSession().then((active) => {
      if (!active) {
        router.replace("/Auth/login");
        return;
      }
      setSession(active);
      loadAll();
    });
  }, [loadAll, router]);

  async function handleSignOut() {
    await clearSession();
    router.push("/");
  }

  async function handleProvisionAccount() {
    setBusyId("va");
    setNotice("");
    setError("");
    try {
      const res = await provisionVirtualAccount();
      setWallet(res.data);
      setNotice(res.message);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not generate virtual account.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleFundWallet(event: FormEvent) {
    event.preventDefault();
    setBusyId("fund");
    setNotice("");
    setError("");
    try {
      const res = await fundWallet(Number(fundAmount));
      setWallet(res.wallet);
      setNotice("Wallet funded successfully.");
      const tx = await fetchWalletTransactions({ per_page: 20 });
      setTransactions(tx.data);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not fund wallet.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePayRent(chargeId: number) {
    setBusyId(`rent-${chargeId}`);
    setNotice("");
    setError("");
    try {
      const res = await payRentCharge(chargeId);
      setNotice(res.message);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Payment failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePayOrder(orderId: number) {
    const amount = Number(orderPayAmount[orderId] ?? 0);
    if (!amount || amount <= 0) {
      setError("Enter a valid amount in Naira.");
      return;
    }
    setBusyId(`order-${orderId}`);
    setNotice("");
    setError("");
    try {
      const res = await payOrder(orderId, amount);
      setNotice(res.message);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Order payment failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePayInstalment(orderId: number, instalmentId: number) {
    setBusyId(`inst-${instalmentId}`);
    setNotice("");
    setError("");
    try {
      const res = await payOrderInstalment(orderId, instalmentId);
      setNotice(res.message);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Instalment payment failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkRead(id: string) {
    await markNotificationRead(id).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function handleMarkAllRead() {
    await markAllNotificationsRead().catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
    setUnreadCount(0);
  }

  const tabs: Array<{ key: Tab; label: string; count?: number }> = [
    { key: "wallet", label: "Wallet & Transactions" },
    { key: "leases", label: "Leases & Rent", count: leases.length },
    { key: "orders", label: "Purchase Orders", count: orders.length },
    { key: "applications", label: "Applications", count: applications.length },
    { key: "notifications", label: "Notifications", count: unreadCount },
  ];

  return (
    <main className="min-h-screen bg-[#FAF9F6] pb-24 text-[#353A3D]">
      <header className="border-b border-[#E7E6E2] bg-white px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <PageBackLink href="/" label="Back to Home" />
            <Link href="/" className="font-serif text-2xl tracking-wide text-[#353A3D]">
              JIDO
            </Link>
            <nav className="flex gap-5 text-xs uppercase tracking-[0.18em] text-[#858581]">
              <Link href="/" className="hover:text-[#353A3D]">Home</Link>
              <Link href="/Properties" className="hover:text-[#353A3D]">Properties</Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {session && (
              <span className="text-xs text-[#858581]">
                {session.name} ({session.email})
              </span>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="border border-[#E7E6E2] px-4 py-2 text-xs hover:border-[#353A3D]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 pt-12 md:px-12 lg:px-20">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#A58D70]">
          Client Portal
        </p>
        <h1 className="mt-2 font-serif text-4xl">
          Welcome{session?.name ? `, ${session.name.split(" ")[0]}` : ""}.
        </h1>

        {/* TABS */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E7E6E2] pb-4">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-4 py-2.5 text-xs uppercase tracking-[0.15em] transition ${
                tab === item.key
                  ? "bg-[#353A3D] text-white"
                  : "border border-[#E7E6E2] bg-white text-[#858581] hover:text-[#353A3D]"
              }`}
            >
              {item.label}
              {item.count !== undefined && item.count > 0 ? ` (${item.count})` : ""}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mt-6 border border-[#A58D70] bg-white px-5 py-3 text-xs text-[#6B5B45]">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-6 border border-red-300 bg-red-50 px-5 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="h-44 animate-pulse bg-[#E7E6E2]" />
            <div className="h-44 animate-pulse bg-[#E7E6E2]" />
          </div>
        ) : (
          <div className="mt-8">
            {/* WALLET TAB */}
            {tab === "wallet" && wallet && (
              <div className="space-y-8">
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="border border-[#E7E6E2] bg-white p-6">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70]">
                      Wallet Balance
                    </p>
                    <p className="mt-2 font-serif text-4xl">{wallet.balance_formatted}</p>
                    {wallet.is_frozen && (
                      <p className="mt-2 text-xs text-red-700">
                        Wallet frozen{wallet.frozen_reason ? `: ${wallet.frozen_reason}` : ""}
                      </p>
                    )}

                    <form onSubmit={handleFundWallet} className="mt-6 flex gap-3">
                      <input
                        type="number"
                        min={100}
                        value={fundAmount}
                        onChange={(e) => setFundAmount(e.target.value)}
                        placeholder="Amount (NGN)"
                        className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                      />
                      <button
                        type="submit"
                        disabled={busyId === "fund"}
                        className="shrink-0 bg-[#353A3D] px-5 py-2.5 text-xs uppercase tracking-wider text-white hover:bg-[#A58D70] disabled:opacity-50"
                      >
                        {busyId === "fund" ? "Funding..." : "Fund Wallet"}
                      </button>
                    </form>
                  </div>

                  <div className="border border-[#E7E6E2] bg-white p-6">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70]">
                      Dedicated Virtual Account
                    </p>
                    {wallet.virtual_account ? (
                      <div className="mt-3 space-y-1.5 text-sm">
                        <p className="font-serif text-2xl">{wallet.virtual_account.number}</p>
                        <p className="text-xs text-[#858581]">{wallet.virtual_account.bank}</p>
                        <p className="text-xs text-[#858581]">{wallet.virtual_account.name}</p>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-4">
                        <p className="text-xs text-[#858581]">
                          Generate a dedicated bank account number to fund your wallet via transfer.
                        </p>
                        <button
                          type="button"
                          disabled={busyId === "va"}
                          onClick={handleProvisionAccount}
                          className="bg-[#A58D70] px-5 py-2.5 text-xs uppercase tracking-wider text-white hover:bg-[#353A3D] disabled:opacity-50"
                        >
                          {busyId === "va" ? "Generating..." : "Generate Virtual Account"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border border-[#E7E6E2] bg-white p-6">
                  <h2 className="font-serif text-2xl">Recent Transactions</h2>
                  {transactions.length === 0 ? (
                    <p className="mt-4 text-xs text-[#858581]">No transactions yet.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-[#E7E6E2]">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs">
                          <div>
                            <p className="font-medium text-sm">{tx.description ?? tx.category_label}</p>
                            <p className="mt-0.5 text-[#858581]">
                              {tx.reference} · {new Date(tx.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-serif text-base ${tx.type === "credit" ? "text-emerald-700" : "text-[#353A3D]"}`}>
                              {tx.type === "credit" ? "+" : "-"}{tx.amount_formatted}
                            </p>
                            <p className="text-[#858581]">Bal: {tx.balance_after_formatted}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* LEASES TAB */}
            {tab === "leases" && (
              <div className="space-y-6">
                {leases.length === 0 ? (
                  <div className="border border-[#E7E6E2] bg-white p-10 text-center">
                    <p className="font-serif text-2xl">No leases yet.</p>
                    <Link href="/Properties" className="mt-4 inline-block text-xs text-[#A58D70] underline">
                      Browse rental properties →
                    </Link>
                  </div>
                ) : (
                  leases.map((lease) => (
                    <div key={lease.id} className="border border-[#E7E6E2] bg-white p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E6E2] pb-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A58D70]">
                            {lease.reference} · {lease.status_label}
                          </p>
                          <h2 className="mt-1 font-serif text-2xl">
                            {lease.property?.title ?? "Rental Lease"}
                          </h2>
                          {lease.unit && (
                            <p className="text-xs text-[#858581]">Unit: {lease.unit.name}</p>
                          )}
                        </div>
                        <div className="text-right text-xs">
                          <p className="font-serif text-xl">{lease.rent_amount_formatted}</p>
                          <p className="text-[#858581]">Next due: {lease.next_due_date}</p>
                        </div>
                      </div>

                      {lease.payments && lease.payments.length > 0 && (
                        <div className="mt-4 divide-y divide-[#E7E6E2]">
                          {lease.payments.map((charge) => (
                            <div key={charge.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                              <div>
                                <p className="font-medium">{charge.reference} ({charge.status_label})</p>
                                <p className="text-[#858581]">
                                  Due {charge.due_date} · Period {charge.period_start} to {charge.period_end}
                                </p>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-serif text-base">{charge.balance_formatted}</span>
                                {charge.status !== "paid" && charge.balance > 0 && (
                                  <button
                                    type="button"
                                    disabled={busyId === `rent-${charge.id}`}
                                    onClick={() => handlePayRent(charge.id)}
                                    className="bg-[#353A3D] px-4 py-2 text-[11px] uppercase tracking-wider text-white hover:bg-[#A58D70] disabled:opacity-50"
                                  >
                                    {busyId === `rent-${charge.id}` ? "Paying..." : "Pay from Wallet"}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ORDERS TAB */}
            {tab === "orders" && (
              <div className="space-y-6">
                {orders.length === 0 ? (
                  <div className="border border-[#E7E6E2] bg-white p-10 text-center">
                    <p className="font-serif text-2xl">No purchase orders yet.</p>
                    <Link href="/Properties" className="mt-4 inline-block text-xs text-[#A58D70] underline">
                      Browse properties for sale →
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="border border-[#E7E6E2] bg-white p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E6E2] pb-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A58D70]">
                            {order.reference} · {order.status}
                          </p>
                          <h2 className="mt-1 font-serif text-2xl">
                            {order.property?.title ?? "Property Order"}
                          </h2>
                          {order.whatsapp_url && (
                            <a
                              href={order.whatsapp_url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-block text-xs text-[#A58D70] underline"
                            >
                              Contact via WhatsApp ↗
                            </a>
                          )}
                        </div>
                        <div className="text-right text-xs">
                          <p className="font-serif text-xl">Balance: {order.balance_formatted}</p>
                          <p className="text-[#858581]">
                            Paid {order.amount_paid_formatted} of {order.total_due_formatted}
                          </p>
                        </div>
                      </div>

                      {order.balance > 0 && (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <input
                            type="number"
                            min={100}
                            value={orderPayAmount[order.id] ?? ""}
                            onChange={(e) =>
                              setOrderPayAmount((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="Amount in NGN"
                            className="border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2 text-xs outline-none focus:border-[#A58D70]"
                          />
                          <button
                            type="button"
                            disabled={busyId === `order-${order.id}`}
                            onClick={() => handlePayOrder(order.id)}
                            className="bg-[#353A3D] px-4 py-2 text-[11px] uppercase tracking-wider text-white hover:bg-[#A58D70] disabled:opacity-50"
                          >
                            {busyId === `order-${order.id}` ? "Paying..." : "Pay Towards Order"}
                          </button>
                        </div>
                      )}

                      {order.instalments && order.instalments.length > 0 && (
                        <div className="mt-4 divide-y divide-[#E7E6E2] border-t border-[#E7E6E2] pt-2">
                          {order.instalments.map((inst) => (
                            <div key={inst.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                              <div>
                                <p className="font-medium">Instalment #{inst.sequence} · {inst.reference}</p>
                                <p className="text-[#858581]">Due {inst.due_date} · Status: {inst.status}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-serif text-base">{inst.balance_formatted}</span>
                                {inst.status !== "paid" && inst.balance > 0 && (
                                  <button
                                    type="button"
                                    disabled={busyId === `inst-${inst.id}`}
                                    onClick={() => handlePayInstalment(order.id, inst.id)}
                                    className="bg-[#A58D70] px-4 py-2 text-[11px] uppercase tracking-wider text-white hover:bg-[#353A3D] disabled:opacity-50"
                                  >
                                    {busyId === `inst-${inst.id}` ? "Paying..." : "Pay Instalment"}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* APPLICATIONS TAB */}
            {tab === "applications" && (
              <div className="space-y-4">
                {applications.length === 0 ? (
                  <div className="border border-[#E7E6E2] bg-white p-10 text-center">
                    <p className="font-serif text-2xl">No rental applications yet.</p>
                    <Link href="/Properties" className="mt-4 inline-block text-xs text-[#A58D70] underline">
                      Browse rentals →
                    </Link>
                  </div>
                ) : (
                  applications.map((app) => (
                    <div key={app.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#E7E6E2] bg-white p-6 text-xs">
                      <div>
                        <p className="uppercase tracking-wider text-[#A58D70]">{app.status}</p>
                        <h3 className="mt-1 font-serif text-2xl">{app.property?.title ?? "Rental Application"}</h3>
                        {app.unit && <p className="text-[#858581]">Unit: {app.unit.name}</p>}
                        {app.desired_start_date && (
                          <p className="mt-1 text-[#858581]">Desired start: {app.desired_start_date}</p>
                        )}
                        {app.review_notes && (
                          <p className="mt-2 text-[#5E6265]">Review note: {app.review_notes}</p>
                        )}
                      </div>
                      {app.property?.slug && (
                        <Link
                          href={`/Properties/${app.property.slug}`}
                          className="border border-[#E7E6E2] px-4 py-2 hover:border-[#A58D70]"
                        >
                          View Property ↗
                        </Link>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* NOTIFICATIONS TAB */}
            {tab === "notifications" && (
              <div className="border border-[#E7E6E2] bg-white p-6">
                <div className="flex items-center justify-between border-b border-[#E7E6E2] pb-4">
                  <h2 className="font-serif text-2xl">Notifications</h2>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs text-[#A58D70] underline"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="mt-6 text-xs text-[#858581]">You have no notifications.</p>
                ) : (
                  <div className="divide-y divide-[#E7E6E2]">
                    {notifications.map((n) => (
                      <div key={n.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                        <div>
                          <p className={`text-sm ${n.read_at ? "text-[#858581]" : "font-semibold text-[#353A3D]"}`}>
                            {n.data.title ?? n.data.message ?? n.data.body ?? "Notification"}
                          </p>
                          {(n.data.message || n.data.body) && n.data.title && (
                            <p className="mt-1 text-[#858581]">{n.data.message ?? n.data.body}</p>
                          )}
                          <p className="mt-1 text-[11px] text-[#999]">
                            {new Date(n.created_at).toLocaleString()}
                          </p>
                        </div>
                        {!n.read_at && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n.id)}
                            className="border border-[#E7E6E2] px-3 py-1.5 hover:border-[#A58D70]"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
