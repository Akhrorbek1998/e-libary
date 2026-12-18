import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpen, GraduationCap, Library } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";

type Book = {
  id: number;
  title: string;
  author: string;
  fileUrl: string | null;
  category: { name: string };
  copies: { status: string }[];
};

const covers = [
  "from-indigo-500 to-sky-400",
  "from-emerald-500 to-teal-400",
  "from-rose-500 to-orange-400",
  "from-violet-500 to-fuchsia-400",
];

export default function Catalog() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("all");

  useEffect(() => {
    api
      .get<Book[]>("/books", { params: { q } })
      .then((res) => setBooks(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        }
      });
  }, [q, navigate]);

  // PDF token bilan yuklab olinib, yangi oynada ochiladi
  async function read(id: number) {
    const tab = window.open("", "_blank");
    try {
      const res = await api.get(`/books/${id}/file`, { responseType: "blob" });
      if (tab) tab.location.href = URL.createObjectURL(res.data);
    } catch {
      tab?.close();
      alert("Faylni ochib bo'lmadi");
    }
  }

  async function reserve(id: number) {
    try {
      const res = await api.post(`/books/${id}/reserve`);
      alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Xato");
    }
  }

  const categories = [...new Set(books.map((b) => b.category.name))];
  const shown = books.filter(
    (b) =>
      (!category || b.category.name === category) &&
      (type === "all" || (type === "pdf" ? Boolean(b.fileUrl) : b.copies.length > 0))
  );
  const chip = (active: boolean) =>
    `cursor-pointer rounded-full px-4 py-1.5 text-sm ${active ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white"}`;

  return (
    <Layout>
      <motion.section
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-violet-700 to-sky-500 p-10 text-white shadow-xl"
      >
        {[BookOpen, GraduationCap, Library].map((Icon, i) => (
          <motion.span
            key={i}
            className="absolute hidden text-white/60 md:block"
            style={{ right: 60 + i * 110, top: 40 + (i % 2) * 70 }}
            animate={{ y: [0, -18, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 4 + i, repeat: Infinity }}
          >
            <Icon size={56} />
          </motion.span>
        ))}
        <h1 className="text-3xl font-bold">Qaysi kitobni qidiryapsiz?</h1>
        <p className="mt-1 text-indigo-100">Universitet kutubxonasi katalogi</p>
        <input
          className="mt-5 w-full max-w-xl rounded-xl bg-white p-3 text-slate-800 outline-none"
          placeholder="Kitob nomi yoki muallif..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </motion.section>

      <div className="mt-5 grid grid-cols-3 gap-4">
        {[
          ["Kitoblar", books.length],
          ["Kategoriyalar", categories.length],
          ["Mavjud nusxalar", books.flatMap((b) => b.copies).filter((c) => c.status === "AVAILABLE").length],
        ].map(([label, value], i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.15 }}
            className="rounded-2xl bg-white p-4 text-center shadow-sm"
          >
            <p className="text-3xl font-bold text-indigo-600">{value}</p>
            <p className="text-sm text-slate-500">{label}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {[
          ["all", "Barchasi"],
          ["pdf", "Elektron (PDF)"],
          ["print", "Bosma"],
        ].map(([value, label]) => (
          <button key={value} className={chip(type === value)} onClick={() => setType(value)}>{label}</button>
        ))}
      </div>

      <div className="my-5 flex flex-wrap gap-2">
        <button className={chip(!category)} onClick={() => setCategory("")}>Barchasi</button>
        {categories.map((c) => (
          <button key={c} className={chip(category === c)} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>

      {shown.length === 0 && <p className="py-10 text-center text-slate-500">Kitob topilmadi</p>}

      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((b) => {
          const free = b.copies.filter((c) => c.status === "AVAILABLE").length;
          return (
            <motion.article
              key={b.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8, scale: 1.02 }}
              className="overflow-hidden rounded-2xl bg-white shadow-md hover:shadow-2xl"
            >
              <div className={`flex h-44 items-center justify-center bg-gradient-to-br p-4 text-center text-xl font-bold text-white ${covers[b.id % covers.length]}`}>
                {b.title}
              </div>
              <div className="space-y-1 p-4">
                <h2 className="truncate font-semibold">{b.title}</h2>
                <p className="text-sm text-slate-500">{b.author}</p>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${free ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                  {free ? `Mavjud: ${free}` : "Hozir yo'q"}
                </span>
                {b.copies.length > 0 && (
                  <button
                    className="mt-2 w-full rounded-lg border border-slate-300 py-2 text-sm"
                    onClick={() => reserve(b.id)}
                  >
                    Bron qilish
                  </button>
                )}
                {b.fileUrl && (
                  <button
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2 text-sm text-white"
                    onClick={() => read(b.id)}
                  >
                    <BookOpen size={16} /> O'qish
                  </button>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>
    </Layout>
  );
}
