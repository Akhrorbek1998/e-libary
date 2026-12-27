import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Bookmark, BookMarked, CalendarClock, CalendarPlus, Check, History, X } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";

type Loan = {
  id: number;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  extended: boolean;
  copy: { inventoryNumber: string; book: { title: string; author: string } };
};
type Reservation = { id: number; holdUntil: string | null; position: number; queueSize: number; book: { title: string; author: string } };
type Tab = "active" | "reserved" | "history";

const date = (value: string) => new Date(value).toLocaleDateString("ru-RU");

// Muddat holati: matn, belgi rangi va chiziq rangi
function status(loan: Loan) {
  const days = Math.ceil((new Date(loan.dueAt).getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return { text: "Muddati o'tgan", badge: "bg-red-100 text-red-700", bar: "bg-red-500" };
  if (days <= 3) return { text: `${days} kun qoldi`, badge: "bg-amber-100 text-amber-700", bar: "bg-amber-400" };
  return { text: `${days} kun qoldi`, badge: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" };
}

// Olingan kundan qaytarish kunigacha necha foiz vaqt o'tgani
function progress(loan: Loan) {
  const total = new Date(loan.dueAt).getTime() - new Date(loan.borrowedAt).getTime();
  const passed = Date.now() - new Date(loan.borrowedAt).getTime();
  return Math.min(100, Math.max(4, (passed / total) * 100));
}

function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-10 text-center shadow-md">
      <span className="text-slate-400">{icon}</span>
      <p className="text-slate-500">{text}</p>
      <Link to="/" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white">Katalogga o'tish</Link>
    </div>
  );
}

export default function MyLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reserved, setReserved] = useState<Reservation[]>([]);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("active");

  useEffect(() => {
    Promise.all([api.get<Loan[]>("/my-loans"), api.get<Reservation[]>("/my-reservations")])
      .then(([l, r]) => {
        setLoans(l.data);
        setReserved(r.data);
      })
      .catch(() => setError("Ma'lumot yuklanmadi"));
  }, []);

  async function cancel(r: Reservation) {
    if (!confirm(`"${r.book.title}" broni bekor qilinsinmi?`)) return;
    try {
      await api.delete(`/reservations/${r.id}`);
      setReserved((list) => list.filter((x) => x.id !== r.id));
    } catch {
      setError("Bekor qilib bo'lmadi");
    }
  }

  async function extend(l: Loan) {
    if (!confirm(`"${l.copy.book.title}" muddati 7 kunga uzaytirilsinmi? Bu imkoniyat bir marta beriladi.`)) return;
    try {
      const { data } = await api.post(`/loans/${l.id}/extend`);
      setError("");
      setLoans((list) => list.map((x) => (x.id === l.id ? { ...x, dueAt: data.dueAt, extended: data.extended } : x)));
    } catch (err: any) {
      setError(err.response?.data?.message ?? "Uzaytirib bo'lmadi");
    }
  }

  const active = loans.filter((l) => !l.returnedAt);
  const history = loans.filter((l) => l.returnedAt);

  const tabs: { key: Tab; label: string; Icon: typeof Bookmark; count: number }[] = [
    { key: "active", label: "Qo'limda", Icon: BookMarked, count: active.length },
    { key: "reserved", label: "Bronlar", Icon: Bookmark, count: reserved.length },
    { key: "history", label: "Tarix", Icon: History, count: history.length },
  ];

  return (
    <Layout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">Mening kitoblarim</h1>
          <p className="text-slate-500">Qo'lingizdagi kitoblar, bronlar va tarix</p>
        </div>

        {error && <p className="rounded-xl bg-red-100 p-3 text-red-700">{error}</p>}

        <div className="flex gap-1.5 rounded-2xl bg-white p-1.5 shadow-md">
          {tabs.map(({ key, label, Icon, count }) => (
            <button
              key={key}
              className={`tab-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold ${
                tab === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-indigo-500/10"
              }`}
              onClick={() => setTab(key)}
            >
              <Icon size={18} className="hidden sm:block" />
              {label}
              <span className={`rounded-full px-2 text-xs ${tab === key ? "bg-white/25" : "bg-indigo-100 text-indigo-700"}`}>{count}</span>
            </button>
          ))}
        </div>

        {tab === "active" && (
          active.length === 0 ? (
            <Empty icon={<BookMarked size={40} />} text="Hozir qo'lingizda kitob yo'q" />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {active.map((l) => {
                const s = status(l);
                return (
                  <div key={l.id} className="space-y-3 rounded-2xl bg-white p-5 shadow-md">
                    <div className="flex gap-4">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg">
                        <BookMarked size={28} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-lg leading-tight font-bold">{l.copy.book.title}</h3>
                        <p className="text-sm text-slate-500">{l.copy.book.author} · {l.copy.inventoryNumber}</p>
                      </div>
                    </div>

                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-300/50">
                        <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${progress(l)}%` }} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <CalendarClock size={15} />Qaytarish: {date(l.dueAt)}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.badge}`}>{s.text}</span>
                      </div>
                    </div>

                    {l.extended ? (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Check size={14} />Muddat uzaytirilgan (bir marta beriladi)
                      </p>
                    ) : (
                      s.bar !== "bg-red-500" && (
                        <button
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-600 hover:border-indigo-500 hover:bg-indigo-500/10"
                          onClick={() => extend(l)}
                        >
                          <CalendarPlus size={16} />Muddatni 7 kunga uzaytirish
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === "reserved" && (
          reserved.length === 0 ? (
            <Empty icon={<Bookmark size={40} />} text="Hozircha bron qilingan kitob yo'q" />
          ) : (
            <div className="space-y-3">
              {reserved.map((r) => (
                <div key={r.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-md sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-500 text-white shadow-lg">
                      <Bookmark size={22} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="leading-tight font-bold">{r.book.title}</h3>
                      <p className="text-sm text-slate-500">{r.book.author}</p>
                      {r.holdUntil ? (
                        <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Kitob tayyor! {date(r.holdUntil)} gacha olib keting
                        </span>
                      ) : (
                        <span className="mt-1 inline-block rounded-full bg-fuchsia-100 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-700">
                          Navbatingiz: {r.position} / {r.queueSize}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-500 hover:border-rose-500 hover:bg-rose-500/10"
                    onClick={() => cancel(r)}
                  >
                    <X size={16} />Bekor qilish
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {tab === "history" && (
          history.length === 0 ? (
            <Empty icon={<History size={40} />} text="Qaytarilgan kitoblar tarixi hozircha bo'sh" />
          ) : (
            <div className="rounded-2xl bg-white px-5 py-2 shadow-md">
              {history.map((l) => (
                <div key={l.id} className="flex items-center gap-3 border-b border-slate-200/70 py-3 last:border-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <Check size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{l.copy.book.title}</p>
                    <p className="truncate text-xs text-slate-500">{l.copy.book.author}</p>
                  </div>
                  <span className="text-right text-xs text-slate-500">Qaytarilgan<br />{date(l.returnedAt!)}</span>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </Layout>
  );
}
