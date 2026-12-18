import { useEffect, useState } from "react";
import { Bookmark, BookMarked, CalendarClock, History } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";

type Loan = {
  id: number;
  dueAt: string;
  returnedAt: string | null;
  copy: { inventoryNumber: string; book: { title: string; author: string } };
};
type Reservation = { id: number; book: { title: string } };

const date = (value: string) => new Date(value).toLocaleDateString("ru-RU");

function status(loan: Loan) {
  const days = Math.ceil((new Date(loan.dueAt).getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return ["Muddati o'tgan", "bg-red-100 text-red-700"];
  if (days <= 3) return [`${days} kun qoldi`, "bg-amber-100 text-amber-700"];
  return [`${days} kun qoldi`, "bg-emerald-100 text-emerald-700"];
}

export default function MyLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reserved, setReserved] = useState<Reservation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get<Loan[]>("/my-loans"), api.get<Reservation[]>("/my-reservations")])
      .then(([l, r]) => {
        setLoans(l.data);
        setReserved(r.data);
      })
      .catch(() => setError("Ma'lumot yuklanmadi"));
  }, []);

  async function cancel(id: number) {
    try {
      await api.delete(`/reservations/${id}`);
      setReserved((list) => list.filter((r) => r.id !== id));
    } catch {
      setError("Bekor qilib bo'lmadi");
    }
  }

  const active = loans.filter((l) => !l.returnedAt);
  const history = loans.filter((l) => l.returnedAt);
  const title = "mb-3 mt-8 flex items-center gap-2 text-xl font-bold";

  return (
    <Layout>
      <h1 className="text-2xl font-extrabold md:text-3xl">Mening kitoblarim</h1>
      <p className="text-slate-500">Qo'lingizdagi kitoblar, bronlar va tarix</p>
      {error && <p className="mt-3 rounded-xl bg-red-100 p-3 text-red-700">{error}</p>}

      <h2 className={title}><BookMarked className="text-indigo-600" />Qo'limdagi kitoblar</h2>
      {active.length === 0 && <p className="text-slate-500">Hozir qo'lingizda kitob yo'q</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {active.map((l) => {
          const [text, color] = status(l);
          return (
            <div key={l.id} className="flex gap-4 rounded-2xl bg-white p-5 shadow-md">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg">
                <BookMarked size={28} />
              </span>
              <div className="space-y-1">
                <h3 className="text-lg font-bold">{l.copy.book.title}</h3>
                <p className="text-sm text-slate-500">{l.copy.book.author} · {l.copy.inventoryNumber}</p>
                <p className="flex items-center gap-1 text-sm">
                  <CalendarClock size={14} /> Muddat: {date(l.dueAt)}
                </p>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>{text}</span>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className={title}><Bookmark className="text-fuchsia-500" />Bronlarim</h2>
      {reserved.length === 0 && <p className="text-slate-500">Bron yo'q</p>}
      {reserved.map((r) => (
        <div key={r.id} className="mb-2 flex items-center justify-between rounded-2xl bg-white p-4 shadow-md">
          <span className="font-medium">{r.book.title}</span>
          <button className="text-sm font-semibold text-rose-500" onClick={() => cancel(r.id)}>Bekor qilish</button>
        </div>
      ))}

      {history.length > 0 && (
        <>
          <h2 className={title}><History className="text-slate-500" />Tarix</h2>
          {history.map((l) => (
            <div key={l.id} className="mb-2 flex justify-between rounded-2xl bg-white p-4 text-sm shadow-md">
              <span>{l.copy.book.title}</span>
              <span className="text-slate-500">Qaytarilgan: {date(l.returnedAt!)}</span>
            </div>
          ))}
        </>
      )}
    </Layout>
  );
}
