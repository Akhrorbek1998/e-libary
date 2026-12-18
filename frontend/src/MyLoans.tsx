import { useEffect, useState } from "react";
import { BookMarked, CalendarClock } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";

type Loan = {
  id: number;
  dueAt: string;
  returnedAt: string | null;
  copy: { inventoryNumber: string; book: { title: string; author: string } };
};

const date = (value: string) => new Date(value).toLocaleDateString("ru-RU");

function status(loan: Loan) {
  if (loan.returnedAt) return ["Qaytarilgan", "bg-slate-100 text-slate-600"];
  const days = Math.ceil((new Date(loan.dueAt).getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return ["Muddati o'tgan", "bg-red-100 text-red-700"];
  return [`${days} kun qoldi`, "bg-emerald-100 text-emerald-700"];
}

export default function MyLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [error, setError] = useState("");
  const [reserved, setReserved] = useState<{ id: number; book: { title: string } }[]>([]);

  useEffect(() => {
    api
      .get("/my-reservations")
      .then((res) => setReserved(res.data))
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

  useEffect(() => {
    api
      .get<Loan[]>("/my-loans")
      .then((res) => setLoans(res.data))
      .catch(() => setError("Ma'lumot yuklanmadi"));
  }, []);

  const active = loans.filter((l) => !l.returnedAt);
  const history = loans.filter((l) => l.returnedAt);

  return (
    <Layout>
      <h1 className="mb-4 text-2xl font-bold">Mening kitoblarim</h1>
      {error && <p className="text-red-600">{error}</p>}
      {!error && active.length === 0 && <p className="text-slate-500">Hozir qo'lingizda kitob yo'q</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {active.map((l) => {
          const [text, color] = status(l);
          return (
            <div key={l.id} className="flex gap-4 rounded-xl bg-white p-5 shadow-sm">
              <BookMarked className="shrink-0 text-indigo-600" size={32} />
              <div className="space-y-1">
                <h2 className="font-semibold">{l.copy.book.title}</h2>
                <p className="text-sm text-slate-500">{l.copy.book.author} · {l.copy.inventoryNumber}</p>
                <p className="flex items-center gap-1 text-sm">
                  <CalendarClock size={14} /> Muddat: {date(l.dueAt)}
                </p>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{text}</span>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 mb-3 text-xl font-bold">Bronlarim</h2>
      {reserved.length === 0 && <p className="text-slate-500">Bron yo'q</p>}
      {reserved.map((r) => (
        <div key={r.id} className="mb-2 flex justify-between rounded-xl bg-white p-4 shadow-sm">
          <span>{r.book.title}</span>
          <button className="text-indigo-600" onClick={() => cancel(r.id)}>Bekor qilish</button>
        </div>
      ))}

      {history.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-xl font-bold">Tarix</h2>
          {history.map((l) => (
            <div key={l.id} className="mb-2 flex justify-between rounded-xl bg-white p-4 text-sm shadow-sm">
              <span>{l.copy.book.title}</span>
              <span className="text-slate-500">Qaytarilgan: {date(l.returnedAt!)}</span>
            </div>
          ))}
        </>
      )}
    </Layout>
  );
}
