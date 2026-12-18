import { useEffect, useState } from "react";
import { api } from "./api";
import Layout from "./Layout";

type User = { id: number; fullName: string; email: string };
type Category = { id: number; name: string };
type Book = { id: number; title: string; copies: { id: number; inventoryNumber: string; status: string }[] };
type Loan = { id: number; dueAt: string; user: { fullName: string }; copy: { inventoryNumber: string; book: { title: string } } };

const input = "w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-indigo-500";
const card = "space-y-3 rounded-xl bg-white p-5 shadow-sm";
const button = "cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700";

export default function Staff() {
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [message, setMessage] = useState("");
  const [reserved, setReserved] = useState<{ id: number; book: { title: string }; user: { fullName: string; email: string } }[]>([]);

  async function load() {
    const [u, c, b, l] = await Promise.all([
      api.get("/users"), api.get("/categories"), api.get("/books"), api.get("/loans"),
    ]);
    setUsers(u.data);
    setCategories(c.data);
    setBooks(b.data);
    setLoans(l.data);
    setReserved((await api.get("/reservations")).data);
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

  const free = books.flatMap((b) =>
    b.copies.filter((c) => c.status === "AVAILABLE").map((c) => ({ ...c, title: b.title }))
  );

  return (
    <Layout>
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Kutubxonachi paneli</h1>
      {message && <p className="rounded bg-gray-100 p-2 text-gray-800">{message}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <form className={card} onSubmit={submit("/categories")}>
          <h2 className="font-semibold">Yangi kategoriya</h2>
          <input className={input} name="name" placeholder="Nomi" required />
          <button className={button}>Qo'shish</button>
        </form>

        <form className={card} onSubmit={submit("/books")}>
          <h2 className="font-semibold">Yangi kitob</h2>
          <input className={input} name="title" placeholder="Kitob nomi" required />
          <input className={input} name="author" placeholder="Muallif" required />
          <select className={input} name="categoryId" required>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className={button}>Qo'shish</button>
        </form>

        <form className={card} onSubmit={submit("/copies")}>
          <h2 className="font-semibold">Yangi nusxa</h2>
          <select className={input} name="bookId" required>
            {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
          <input className={input} name="inventoryNumber" placeholder="INV-002" required />
          <button className={button}>Qo'shish</button>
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
          <h2 className="font-semibold">PDF yuklash</h2>
          <select className={input} name="bookId" required>
            {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
          <input className={input} name="file" type="file" accept="application/pdf" required />
          <button className={button}>Yuklash</button>
        </form>

        <form className={card} onSubmit={submit("/loans")}>
          <h2 className="font-semibold">Kitob berish</h2>
          <select className={input} name="userId" required>
            {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.email})</option>)}
          </select>
          <select className={input} name="copyId" required>
            {free.map((c) => <option key={c.id} value={c.id}>{c.title} — {c.inventoryNumber}</option>)}
          </select>
          <button className={button}>Berish</button>
        </form>
      </div>

      <div className={card}>
        <h2 className="mb-2 font-semibold">Berilgan kitoblar</h2>
        {loans.map((l) => (
          <div key={l.id} className="flex justify-between border-b border-gray-200 py-2">
            <span>
              {l.copy.book.title} ({l.copy.inventoryNumber}), {l.user.fullName}, muddat: {new Date(l.dueAt).toLocaleDateString("ru-RU")}
            </span>
            <button className="text-indigo-600" onClick={() => send(`/loans/${l.id}/return`)}>Qaytarildi</button>
          </div>
        ))}
      </div>

      <div className={card}>
        <h2 className="font-semibold">Bronlar (navbat tartibida)</h2>
        {reserved.map((r) => (
          <div key={r.id} className="flex justify-between border-b border-gray-200 py-2">
            <span>{r.book.title}: {r.user.fullName} ({r.user.email})</span>
            <button
              className="text-indigo-600"
              onClick={() => api.delete(`/reservations/${r.id}`).then(load).catch(() => setMessage("Xato"))}
            >
              Bekor qilish
            </button>
          </div>
        ))}
      </div>
    </div>
    </Layout>
  );
}
