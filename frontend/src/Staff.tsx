import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlarmClock, BookOpenCheck, BookPlus, Bookmark, Check, Copy, FileUp, Library, PlusCircle, Tags, X } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";
import StatCard from "./StatCard";
import BookManager from "./BookManager";
import type { ManagedBook as Book, ManagedCategory as Category } from "./BookManager";

type User = { id: number; fullName: string; email: string };
type Loan = { id: number; dueAt: string; user: { fullName: string }; copy: { inventoryNumber: string; book: { title: string } } };
type Reservation = { id: number; holdUntil: string | null; book: { title: string }; user: { fullName: string; email: string } };
type Tab = "circulation" | "fund" | "add";

const input = "w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none";
const file =
  "w-full rounded-xl border border-slate-300 bg-white p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700";
const card = "space-y-3 rounded-2xl bg-white p-5 shadow-md";
const date = (value: string) => new Date(value).toLocaleDateString("ru-RU");

// Karta sarlavhasi: rangli ikon va nom
function Head({ icon: Icon, title, color }: { icon: typeof Tags; title: string; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${color}`}>
        <Icon size={20} />
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
    </div>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-md">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
        {title}
        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-sm text-indigo-700">{count}</span>
      </h2>
      {children}
    </div>
  );
}

export default function Staff() {
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reserved, setReserved] = useState<Reservation[]>([]);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<Tab>(() => {
    const saved = sessionStorage.getItem("staff-tab");
    return saved === "fund" || saved === "add" ? saved : "circulation";
  });

  function changeTab(next: Tab) {
    setTab(next);
    setMessage("");
    sessionStorage.setItem("staff-tab", next);
  }

  async function load() {
    const [u, c, b, l, r] = await Promise.all([
      api.get("/users"), api.get("/categories"), api.get("/books"), api.get("/loans"), api.get("/reservations"),
    ]);
    setUsers(u.data);
    setCategories(c.data);
    setBooks(b.data);
    setLoans(l.data);
    setReserved(r.data);
  }

  useEffect(() => {
    load().catch(() => setMessage("Ma'lumot yuklanmadi"));
  }, []);

  // So'rov yuboradi, natijani ko'rsatadi va ro'yxatni yangilaydi
  async function send(url: string, body?: object) {
    try {
      await api.post(url, body);
      setMessage("Bajarildi");
      await load();
    } catch (err: any) {
      setMessage(err.response?.data?.message ?? "Xato");
    }
  }

  function submit(url: string) {
    return (e: { preventDefault(): void; currentTarget: HTMLFormElement }) => {
      e.preventDefault();
      const data: Record<string, unknown> = Object.fromEntries(new FormData(e.currentTarget));
      for (const key of ["categoryId", "bookId", "userId", "copyId"]) {
        if (key in data) data[key] = Number(data[key]);
      }
      send(url, data);
      e.currentTarget.reset();
    };
  }

  // Yangi kitobni yaratadi, muqova tanlangan bo'lsa uni ham yuklaydi
  async function addBook(form: HTMLFormElement) {
    const f = new FormData(form);
    try {
      const { data } = await api.post("/books", {
        title: f.get("title"),
        author: f.get("author"),
        description: f.get("description"),
        categoryId: Number(f.get("categoryId")),
      });
      const cover = f.get("cover");
      if (cover instanceof File && cover.size > 0) {
        const body = new FormData();
        body.append("cover", cover);
        await api.post(`/books/${data.id}/cover`, body);
      }
      form.reset();
      setMessage("Bajarildi");
      await load();
    } catch (err: any) {
      setMessage(err.response?.data?.message ?? "Xato");
    }
  }

  const free = books.flatMap((b) =>
    b.copies.filter((c) => c.status === "AVAILABLE").map((c) => ({ ...c, title: b.title }))
  );
  const overdue = loans.filter((l) => new Date(l.dueAt) < new Date());

  // Bronlar kitob bo'yicha guruhlanadi (navbat tartibi saqlanadi)
  const grouped = new Map<string, Reservation[]>();
  for (const r of reserved) grouped.set(r.book.title, [...(grouped.get(r.book.title) ?? []), r]);

  const stats = [
    { label: "Berilgan kitoblar", value: loans.length, Icon: BookOpenCheck, color: "from-indigo-500 to-violet-500" },
    { label: "Muddati o'tgan", value: overdue.length, Icon: AlarmClock, color: "from-rose-500 to-orange-400" },
    { label: "Bronlar", value: reserved.length, Icon: Bookmark, color: "from-fuchsia-500 to-pink-500" },
    { label: "Bo'sh nusxalar", value: free.length, Icon: Library, color: "from-emerald-500 to-teal-500" },
  ];

  const tabs: { key: Tab; label: string; Icon: typeof Tags }[] = [
    { key: "circulation", label: "Berish va qaytarish", Icon: BookOpenCheck },
    { key: "fund", label: "Kitoblar fondi", Icon: Library },
    { key: "add", label: "Yangi qo'shish", Icon: PlusCircle },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">Kutubxonachi paneli</h1>
          <p className="text-slate-500">Kitob fondi, berish va qaytarish</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(({ label, value, Icon, color }) => (
            <StatCard key={label} label={label} value={value} Icon={Icon} color={color} />
          ))}
        </div>

        {/* Bo'limlar */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-white p-1.5 shadow-md">
          {tabs.map(({ key, label, Icon }) => (
            <button
              key={key}
              className={`tab-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                tab === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-indigo-500/10"
              }`}
              onClick={() => changeTab(key)}
            >
              <Icon size={18} />{label}
            </button>
          ))}
        </div>

        {message && (
          <p className={`rounded-xl p-3 font-medium ${message === "Bajarildi" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            {message}
          </p>
        )}

        {tab === "circulation" && (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <form className={card} onSubmit={submit("/loans")}>
              <Head icon={BookOpenCheck} title="Kitob berish" color="from-indigo-500 to-violet-500" />
              <select className={input} name="userId" required>
                {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.email})</option>)}
              </select>
              <select className={input} name="copyId" required>
                {free.map((c) => <option key={c.id} value={c.id}>{c.title}: {c.inventoryNumber}</option>)}
              </select>
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Berish</button>
            </form>

            <div className="space-y-5">
              <Section title="Berilgan kitoblar" count={loans.length}>
                {loans.length === 0 && <p className="text-slate-500">Hozircha berilgan kitob yo'q</p>}
                {loans.map((l) => {
                  const late = new Date(l.dueAt) < new Date();
                  return (
                    <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-3">
                      <div>
                        <p className="font-semibold">{l.copy.book.title}</p>
                        <p className="text-sm text-slate-500">{l.user.fullName} · {l.copy.inventoryNumber}</p>
                        <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${late ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                          {late ? "Muddati o'tgan" : "Muddat"}: {date(l.dueAt)}
                        </span>
                      </div>
                      <button
                        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm text-white"
                        onClick={() => send(`/loans/${l.id}/return`)}
                      >
                        <Check size={16} />Qaytarildi
                      </button>
                    </div>
                  );
                })}
              </Section>

              <Section title="Bronlar" count={reserved.length}>
                {reserved.length === 0 && <p className="text-slate-500">Bron yo'q</p>}
                {[...grouped].map(([title, list]) => (
                  <div key={title} className="border-t border-slate-200 py-3">
                    <p className="font-semibold">{title}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {list.map((r, i) => (
                        <span
                          key={r.id}
                          className={`inline-flex items-center gap-2 rounded-full py-1 pr-2 pl-1 text-xs font-medium ${r.holdUntil ? "bg-emerald-100 text-emerald-700" : "bg-fuchsia-100 text-fuchsia-700"}`}
                          title={r.holdUntil ? `${r.user.email}: ${date(r.holdUntil)} gacha olib ketishi kerak` : r.user.email}
                        >
                          <span className={`flex h-5 w-5 items-center justify-center rounded-full text-white ${r.holdUntil ? "bg-emerald-500" : "bg-fuchsia-500"}`}>{i + 1}</span>
                          {r.user.fullName}
                          <button
                            aria-label="Bronni bekor qilish"
                            className="hover:text-rose-600"
                            onClick={() => api.delete(`/reservations/${r.id}`).then(load).catch(() => setMessage("Xato"))}
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </Section>
            </div>
          </div>
        )}

        {tab === "fund" && (
          <div className="space-y-6">
            <BookManager books={books} categories={categories} onChange={load} notify={setMessage} />
          </div>
        )}

        {tab === "add" && (
          <div className="grid items-start gap-5 md:grid-cols-2">
            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                addBook(e.currentTarget);
              }}
            >
              <Head icon={BookPlus} title="Yangi kitob" color="from-fuchsia-500 to-rose-500" />
              <input className={input} name="title" placeholder="Kitob nomi" required />
              <input className={input} name="author" placeholder="Muallif" required />
              <input className={input} name="description" placeholder="Qisqa tavsif (ixtiyoriy)" />
              <div>
                <p className="mb-1 text-sm text-slate-500">Muqova rasmi (ixtiyoriy)</p>
                <input className={file} name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
              </div>
              <select className={input} name="categoryId" required>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Qo'shish</button>
            </form>

            <form className={card} onSubmit={submit("/copies")}>
              <Head icon={Copy} title="Yangi nusxa" color="from-amber-500 to-orange-500" />
              <select className={input} name="bookId" required>
                {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
              <input className={input} name="inventoryNumber" placeholder="Inventar raqami (INV-002)" required />
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Qo'shish</button>
            </form>

            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                send(`/books/${form.get("bookId")}/file`, form);
                e.currentTarget.reset();
              }}
            >
              <Head icon={FileUp} title="PDF yuklash" color="from-cyan-500 to-blue-500" />
              <select className={input} name="bookId" required>
                {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
              <input className={file} name="file" type="file" accept="application/pdf" required />
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Yuklash</button>
            </form>

            <form className={card} onSubmit={submit("/categories")}>
              <Head icon={Tags} title="Yangi kategoriya" color="from-emerald-500 to-teal-500" />
              <input className={input} name="name" placeholder="Nomi (masalan, Fizika)" required />
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Qo'shish</button>
            </form>
          </div>
        )}
      </div>
    </Layout>
  );
}
