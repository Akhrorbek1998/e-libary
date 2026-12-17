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

  useEffect(() => {
    api
      .get<Loan[]>("/my-loans")
      .then((res) => setLoans(res.data))
      .catch(() => setError("Ma'lumot yuklanmadi"));
  }, []);

  return (
    <Layout>
      <h1 className="mb-4 text-2xl font-bold">Mening kitoblarim</h1>
      {error && <p className="text-red-600">{error}</p>}
      {!error && loans.length === 0 && <p className="text-slate-500">Hozircha kitob olmagansiz</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {loans.map((l) => {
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
    </Layout>
  );
}
