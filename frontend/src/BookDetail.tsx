import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Bookmark, Heart } from "lucide-react";
import { API_URL, api } from "./api";
import Layout from "./Layout";

type Detail = {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  year: number | null;
  description: string | null;
  fileUrl: string | null;
  cover: string | null;
  category: { name: string };
  copies: { id: number; inventoryNumber: string; status: string; loans: { dueAt: string }[] }[];
  _count: { reservations: number };
  myPosition: number | null;
  isFavorite: boolean;
};

const covers = [
  "from-indigo-500 to-sky-400",
  "from-emerald-500 to-teal-400",
  "from-rose-500 to-orange-400",
  "from-violet-500 to-fuchsia-500",
  "from-amber-500 to-red-400",
  "from-cyan-500 to-blue-500",
];

const date = (value: string) => new Date(value).toLocaleDateString("ru-RU");

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    api
      .get<Detail>(`/books/${id}`)
      .then((res) => setBook(res.data))
      .catch(() => setError("Kitob topilmadi"));
  }, [id]);

  useEffect(load, [load]);

  async function reserve() {
    try {
      await api.post(`/books/${id}/reserve`);
      setMessage("");
      load();
    } catch (err: any) {
      setMessage(err.response?.data?.message ?? "Xato");
    }
  }

  async function toggleFavorite() {
    try {
      await api.post(`/books/${id}/favorite`);
      load();
    } catch {
      setMessage("Xato");
    }
  }

  // PDF token bilan yuklab olinib, yangi oynada ochiladi
  async function read() {
    const tab = window.open("", "_blank");
    try {
      const res = await api.get(`/books/${id}/file`, { responseType: "blob" });
      if (tab) tab.location.href = URL.createObjectURL(res.data);
    } catch {
      tab?.close();
      setMessage("Faylni ochib bo'lmadi");
    }
  }

  const back = (
    <Link to="/" className="mb-4 inline-flex items-center gap-2 font-semibold text-indigo-600">
      <ArrowLeft size={18} />Katalogga qaytish
    </Link>
  );

  if (error) return <Layout>{back}<p className="text-red-600">{error}</p></Layout>;
  if (!book) return <Layout>{back}<p className="text-slate-500">Yuklanmoqda...</p></Layout>;

  const free = book.copies.filter((c) => c.status === "AVAILABLE").length;
  const available = Math.max(0, free - book._count.reservations);

  const status = (c: Detail["copies"][number]) => {
    if (c.status === "AVAILABLE") return ["Javonda", "bg-emerald-100 text-emerald-700"];
    if (c.status === "LOST") return ["Yo'qolgan", "bg-red-100 text-red-700"];
    const due = c.loans[0]?.dueAt;
    return [due ? `Qarzda, qaytish: ${date(due)}` : "Qarzda", "bg-amber-100 text-amber-700"];
  };

  return (
    <Layout>
      {back}
      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        <div className={`relative flex h-72 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-center text-2xl font-extrabold text-white shadow-xl md:h-96 ${covers[book.id % covers.length]}`}>
          {book.cover ? (
            <img src={`${API_URL}/covers/${book.cover}`} alt={book.title} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <>
              <BookOpen className="absolute -right-6 -bottom-6 opacity-20" size={180} />
              <span className="relative">{book.title}</span>
            </>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-semibold text-fuchsia-700">{book.category.name}</span>
            <h1 className="mt-2 text-3xl font-extrabold">{book.title}</h1>
            <p className="text-lg text-slate-500">{book.author}</p>
          </div>

          <p className="leading-relaxed">{book.description || "Bu kitob uchun tavsif kiritilmagan."}</p>

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
            {book.year && <span>Yil: {book.year}</span>}
            {book.isbn && <span>ISBN: {book.isbn}</span>}
            <span>Nusxalar: {book.copies.length}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${available ? "bg-emerald-100 text-emerald-700" : free ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
              {available ? `Mavjud: ${available}` : free ? "Hammasi bron qilingan" : "Hozir yo'q"}
            </span>
            {book._count.reservations > 0 && (
              <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-sm font-semibold text-fuchsia-700">
                Bron navbati: {book._count.reservations}
              </span>
            )}
          </div>

          {message && <p className="rounded-xl bg-red-100 p-3 text-red-700">{message}</p>}

          <div className="flex flex-wrap gap-3">
            {book.fileUrl && (
              <button className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-white" onClick={read}>
                <BookOpen size={18} />Onlayn o'qish
              </button>
            )}
            <button
              className="flex items-center gap-2 rounded-xl border-2 border-rose-300 px-5 py-2 font-semibold text-rose-500 hover:border-rose-500"
              onClick={toggleFavorite}
            >
              <Heart size={18} className={book.isFavorite ? "fill-rose-500" : ""} />
              {book.isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
            </button>
            {book.copies.length > 0 && (
              <button
                className="flex items-center gap-2 rounded-xl border-2 border-fuchsia-300 px-5 py-2 font-semibold text-fuchsia-600 hover:border-fuchsia-500 disabled:cursor-default disabled:opacity-70"
                disabled={book.myPosition !== null}
                onClick={reserve}
              >
                <Bookmark size={18} />
                {book.myPosition !== null ? `Bron qilingan, navbatingiz: ${book.myPosition}` : "Bron qilish"}
              </button>
            )}
          </div>
        </div>
      </div>

      {book.copies.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-2xl bg-white p-5 shadow-md">
          <h2 className="mb-3 text-lg font-bold">Bosma nusxalar</h2>
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Inventar raqami</th><th>Holati</th></tr>
            </thead>
            <tbody>
              {book.copies.map((c) => {
                const [text, color] = status(c);
                return (
                  <tr key={c.id} className="border-t border-slate-100">
                    <td className="py-3 font-medium">{c.inventoryNumber}</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{text}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
