import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpen, ChevronDown, GraduationCap, Heart, Library, PackageCheck, Search, Tags } from "lucide-react";
import { API_URL, api } from "./api";
import Layout from "./Layout";

type Book = {
  id: number;
  title: string;
  author: string;
  fileUrl: string | null;
  cover: string | null;
  category: { name: string };
  copies: { status: string }[];
  _count: { reservations: number };
  reservations: { id: number }[];
  favorites: { id: number }[];
};

const covers = [
  "from-indigo-500 to-sky-400",
  "from-emerald-500 to-teal-400",
  "from-rose-500 to-orange-400",
  "from-violet-500 to-fuchsia-500",
  "from-amber-500 to-red-400",
  "from-cyan-500 to-blue-500",
];

export default function Catalog() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("new");
  const [onlyFav, setOnlyFav] = useState(false);
  const [page, setPage] = useState(0);

  // Kitoblar ro'yxatini serverdan oladi
  const loadBooks = useCallback(() => {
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

  useEffect(loadBooks, [loadBooks]);

  // Qidiruv, filtr yoki saralash o'zgarsa, birinchi sahifaga qaytadi
  useEffect(() => setPage(0), [q, category, type, sort, onlyFav]);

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

  async function toggleFavorite(id: number) {
    try {
      await api.post(`/books/${id}/favorite`);
      loadBooks();
    } catch {
      alert("Xato");
    }
  }

  async function reserve(id: number) {
    try {
      await api.post(`/books/${id}/reserve`);
      loadBooks();
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Xato");
    }
  }

  const categories = [...new Set(books.map((b) => b.category.name))];
  const filtered = books.filter(
    (b) =>
      (!category || b.category.name === category) &&
      (!onlyFav || b.favorites.length > 0) &&
      (type === "all" ||
        (type === "pdf" && Boolean(b.fileUrl)) ||
        (type === "print" && b.copies.length > 0 && !b.fileUrl))
  );

  // Saralash va sahifalash (12 tadan)
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title);
    if (sort === "title-desc") return b.title.localeCompare(a.title);
    if (sort === "author") return a.author.localeCompare(b.author);
    return b.id - a.id; // yangi qo'shilganlar birinchi
  });
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const shown = sorted.slice(current * pageSize, (current + 1) * pageSize);

  function goTo(i: number) {
    setPage(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const chip = (active: boolean) =>
    `cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium ${
      active ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white"
    }`;

  const stats = [
    { label: "Kitoblar", value: books.length, Icon: Library, color: "from-indigo-500 to-violet-500" },
    { label: "Kategoriyalar", value: categories.length, Icon: Tags, color: "from-fuchsia-500 to-rose-500" },
    {
      label: "Mavjud nusxalar",
      value: books.flatMap((b) => b.copies).filter((c) => c.status === "AVAILABLE").length,
      Icon: PackageCheck,
      color: "from-emerald-500 to-teal-500",
    },
  ];

  return (
    <Layout>
      <motion.section
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-fuchsia-600 to-orange-400 p-6 md:p-10 text-white shadow-2xl shadow-fuchsia-500/30"
      >
        {[BookOpen, GraduationCap, Library].map((Icon, i) => (
          <motion.span
            key={i}
            className="absolute hidden text-white/50 md:block"
            style={{ right: 60 + i * 110, top: 40 + (i % 2) * 70 }}
            animate={{ y: [0, -18, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 4 + i, repeat: Infinity }}
          >
            <Icon size={56} />
          </motion.span>
        ))}
        <h1 className="text-2xl font-extrabold md:text-3xl">Qaysi kitobni qidiryapsiz?</h1>
        <p className="mt-1 text-white/80">Universitet kutubxonasi katalogi</p>
        <div className="relative mt-5 max-w-xl">
          <Search className="absolute top-3.5 left-3 text-slate-400" size={20} />
          <input
            className="w-full rounded-xl bg-white p-3 pl-10 text-slate-800 outline-none"
            placeholder="Kitob nomi yoki muallif..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </motion.section>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.15 }}
            className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-md"
          >
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white ${color}`}>
              <Icon size={24} />
            </span>
            <div className="min-w-0">
              <p className="text-3xl font-extrabold">{value}</p>
              <p className="text-sm leading-tight break-words text-slate-500">{label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 space-y-3 rounded-2xl bg-white p-4 shadow-md">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-600">Kitob turi</p>
            <div className="flex gap-1 rounded-xl border border-slate-200 p-1">
              {[
                ["all", "Barchasi"],
                ["pdf", "Elektron (PDF)"],
                ["print", "Bosma"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={`tab-btn rounded-lg px-3 py-1.5 text-sm font-semibold ${type === value ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-indigo-500/10"}`}
                  onClick={() => setType(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-44 flex-1 sm:flex-none">
            <p className="mb-1.5 text-sm font-semibold text-slate-600">Kategoriya</p>
            <div className="relative">
              <select className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-11 pl-4 text-sm font-medium outline-none" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Barcha kategoriyalar</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
              <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div className="min-w-44 flex-1 sm:flex-none">
            <p className="mb-1.5 text-sm font-semibold text-slate-600">Saralash</p>
            <div className="relative">
              <select className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-11 pl-4 text-sm font-medium outline-none" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="new">Yangi qo'shilganlar</option>
              <option value="title">Nomi (A-Z)</option>
              <option value="title-desc">Nomi (Z-A)</option>
              <option value="author">Muallif (A-Z)</option>
            </select>
              <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <button
            className={`tab-btn flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${onlyFav ? "border-rose-400 text-rose-500" : "border-slate-200 text-slate-600"}`}
            onClick={() => setOnlyFav(!onlyFav)}
          >
            <Heart size={16} className={onlyFav ? "fill-rose-500" : ""} />Sevimlilar
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
          <span>{filtered.length} ta kitob topildi</span>
          {(q || category || type !== "all" || onlyFav) && (
            <button
              className="tab-btn font-semibold text-indigo-600"
              onClick={() => { setQ(""); setCategory(""); setType("all"); setOnlyFav(false); }}
            >
              Filtrlarni tozalash
            </button>
          )}
        </div>
      </div>

      {shown.length === 0 && <p className="py-10 text-center text-slate-500">Kitob topilmadi</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {shown.map((b) => {
          const free = b.copies.filter((c) => c.status === "AVAILABLE").length;
          const reservedCount = b._count.reservations;
          const available = Math.max(0, free - reservedCount); // bronlardan keyin qolgani
          const mine = b.reservations.length > 0;
          return (
            <motion.article
              key={b.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8, scale: 1.02 }}
              className="relative overflow-hidden rounded-2xl bg-white shadow-md hover:shadow-2xl"
            >
              <button
                aria-label="Sevimlilar"
                className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur"
                onClick={() => toggleFavorite(b.id)}
              >
                <Heart size={18} className={b.favorites.length > 0 ? "fill-rose-500 text-rose-500" : ""} />
              </button>
              <Link to={`/books/${b.id}`} className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-gradient-to-br p-3 text-center text-base font-bold text-white md:p-4 md:text-xl ${covers[b.id % covers.length]}`}>
                {b.cover && (
                  <img src={`${API_URL}/covers/${b.cover}`} alt="" className="absolute inset-0 h-full w-full object-cover" />
                )}
                <span className="absolute top-3 left-3 z-10 rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-medium backdrop-blur">
                  {b.category.name}
                </span>
                {!b.cover && (
                  <>
                    <BookOpen className="absolute -right-4 -bottom-4 opacity-20" size={110} />
                    <span className="relative">{b.title}</span>
                  </>
                )}
              </Link>
              <div className="space-y-2 p-4">
                <div>
                  <Link to={`/books/${b.id}`} className="block truncate font-semibold hover:text-fuchsia-500">{b.title}</Link>
                  <p className="text-sm text-slate-500">{b.author}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${available ? "bg-emerald-100 text-emerald-700" : free ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
                    {available ? `Mavjud: ${available}` : free ? "Hammasi bron qilingan" : "Hozir yo'q"}
                  </span>
                  {reservedCount > 0 && (
                    <span className="rounded-full bg-fuchsia-100 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-700">
                      Bron: {reservedCount}
                    </span>
                  )}
                </div>
                {b.copies.length > 0 && (
                  <button
                    className="w-full rounded-xl border-2 border-fuchsia-300 py-2 text-sm font-semibold text-fuchsia-600 hover:border-fuchsia-500 disabled:cursor-default disabled:opacity-60"
                    disabled={mine}
                    onClick={() => reserve(b.id)}
                  >
                    {mine ? "Bron qilingan" : "Bron qilish"}
                  </button>
                )}
                {b.fileUrl && (
                  <button
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2 text-sm text-white"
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

      {sorted.length > 0 && (
        <div className="mt-8 space-y-3">
          {pages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button className={`${chip(false)} disabled:opacity-40`} disabled={current === 0} onClick={() => goTo(current - 1)}>
                ‹ Oldingi
              </button>
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} className={`${chip(i === current)} min-w-10`} onClick={() => goTo(i)}>{i + 1}</button>
              ))}
              <button className={`${chip(false)} disabled:opacity-40`} disabled={current === pages - 1} onClick={() => goTo(current + 1)}>
                Keyingi ›
              </button>
            </div>
          )}
          <p className="text-center text-sm text-slate-500">
            {current * pageSize + 1}-{current * pageSize + shown.length} / {sorted.length} ta kitob
          </p>
        </div>
      )}
    </Layout>
  );
}
