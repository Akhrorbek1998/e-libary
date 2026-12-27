import { useState } from "react";
import { ChevronLeft, ChevronRight, FileText, Image as ImageIcon, Pencil, Search, Trash2, X } from "lucide-react";
import { API_URL, api } from "./api";

export type ManagedCategory = { id: number; name: string };
export type ManagedBook = {
  id: number;
  title: string;
  author: string;
  isbn: string | null;
  year: number | null;
  description: string | null;
  fileUrl: string | null;
  cover: string | null;
  categoryId: number;
  category: { name: string };
  copies: { id: number; inventoryNumber: string; status: string }[];
};

const input = "w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none";
const statusNames: Record<string, string> = { AVAILABLE: "Javonda", BORROWED: "Qarzda", LOST: "Yo'qolgan" };

// Yashirin fayl tanlash maydoni, tugma ko'rinishida
function FilePicker({ label, accept, onPick }: { label: string; accept: string; onPick: (file: File) => void }) {
  return (
    <label className="cursor-pointer rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:border-indigo-500 hover:bg-indigo-500/10">
      {label}
      <input
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}

// Kitoblar fondi: qidirish, tahrirlash, o'chirish va kategoriyalarni boshqarish
export default function BookManager({ books, categories, onChange, notify }: {
  books: ManagedBook[];
  categories: ManagedCategory[];
  onChange: () => unknown;
  notify: (text: string) => void;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const editing = books.find((b) => b.id === editingId);

  // So'rovni bajaradi, natijani xabar sifatida ko'rsatadi va ro'yxatni yangilaydi
  async function run(request: () => Promise<unknown>) {
    try {
      await request();
      notify("Bajarildi");
      await onChange();
      return true;
    } catch (err: any) {
      notify(err.response?.data?.message ?? "Xato");
      return false;
    }
  }

  async function upload(url: string, field: string, file: File) {
    const body = new FormData();
    body.append(field, file);
    await run(() => api.post(url, body));
  }

  const shown = books.filter((b) => `${b.title} ${b.author}`.toLowerCase().includes(q.toLowerCase()));

  // Jadval 8 tadan sahifalanadi
  const pageSize = 8;
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = shown.slice(current * pageSize, (current + 1) * pageSize);

  return (
    <>
      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            Kitoblar fondi
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-sm text-indigo-700">{books.length}</span>
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute top-3 left-3 text-slate-400" size={18} />
            <input className={`${input} pl-10`} placeholder="Qidirish..." value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Kitob</th><th>Kategoriya</th><th>Nusxalar</th><th>PDF</th><th className="text-right">Amallar</th></tr>
            </thead>
            <tbody>
              {visible.map((b) => (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="py-3">
                    <p className="font-semibold">{b.title}</p>
                    <p className="text-slate-500">{b.author}</p>
                  </td>
                  <td>{b.category.name}</td>
                  <td>{b.copies.length}</td>
                  <td>{b.fileUrl && <FileText size={18} className="text-cyan-500" />}</td>
                  <td className="text-right whitespace-nowrap">
                    <button className="mr-3 inline-flex items-center gap-1 font-semibold text-indigo-600" onClick={() => setEditingId(b.id)}>
                      <Pencil size={15} />Tahrirlash
                    </button>
                    <button
                      className="inline-flex items-center gap-1 font-semibold text-rose-500"
                      onClick={() => confirm(`"${b.title}" o'chirilsinmi?`) && run(() => api.delete(`/books/${b.id}`))}
                    >
                      <Trash2 size={15} />O'chirish
                    </button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-slate-500">Kitob topilmadi</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between pt-1">
            <button
              className="tab-btn flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft size={16} />Oldingi
            </button>
            <span className="text-sm text-slate-500">{current + 1} / {pages}</span>
            <button
              className="tab-btn flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
              disabled={current === pages - 1}
              onClick={() => setPage(current + 1)}
            >
              Keyingi<ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl bg-white p-5 shadow-md">
        <h2 className="text-lg font-bold">Kategoriyalar</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-2 rounded-full border border-slate-300 py-1.5 pr-2 pl-4 text-sm">
              {c.name}
              <span className="text-xs text-slate-500">({books.filter((b) => b.categoryId === c.id).length})</span>
              <button
                aria-label="Nomini o'zgartirish"
                className="text-indigo-600"
                onClick={() => {
                  const name = prompt("Kategoriyaning yangi nomi", c.name)?.trim();
                  if (name && name !== c.name) run(() => api.patch(`/categories/${c.id}`, { name }));
                }}
              >
                <Pencil size={15} />
              </button>
              <button
                aria-label="O'chirish"
                className="text-rose-500"
                onClick={() => confirm(`"${c.name}" kategoriyasi o'chirilsinmi?`) && run(() => api.delete(`/categories/${c.id}`))}
              >
                <Trash2 size={15} />
              </button>
            </span>
          ))}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" onClick={() => setEditingId(null)}>
          <div className="my-8 w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Kitobni tahrirlash</h2>
              <button aria-label="Yopish" onClick={() => setEditingId(null)}><X size={22} /></button>
            </div>

            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const body = {
                  title: String(f.get("title")),
                  author: String(f.get("author")),
                  categoryId: Number(f.get("categoryId")),
                  year: f.get("year") ? Number(f.get("year")) : null,
                  isbn: String(f.get("isbn") ?? "").trim() || null,
                  description: String(f.get("description") ?? ""),
                };
                if (await run(() => api.patch(`/books/${editing.id}`, body))) setEditingId(null);
              }}
            >
              <input className={input} name="title" defaultValue={editing.title} placeholder="Kitob nomi" required />
              <input className={input} name="author" defaultValue={editing.author} placeholder="Muallif" required />
              <select className={input} name="categoryId" defaultValue={editing.categoryId}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input className={input} name="year" type="number" defaultValue={editing.year ?? ""} placeholder="Yil" />
                <input className={input} name="isbn" defaultValue={editing.isbn ?? ""} placeholder="ISBN" />
              </div>
              <textarea className={input} name="description" rows={3} defaultValue={editing.description ?? ""} placeholder="Tavsif" />
              <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-white">Saqlash</button>
            </form>

            <div className="space-y-4 border-t border-slate-200 pt-4">
              <h3 className="font-semibold">Fayllar</h3>

              <div className="flex items-center gap-4">
                {editing.cover ? (
                  <img src={`${API_URL}/covers/${editing.cover}`} alt="" className="h-24 w-[4.5rem] rounded-lg object-cover shadow" />
                ) : (
                  <span className="flex h-24 w-[4.5rem] items-center justify-center rounded-lg bg-slate-300/40 text-slate-400">
                    <ImageIcon size={24} />
                  </span>
                )}
                <div className="space-y-2">
                  <p className="text-sm font-medium">Muqova rasmi</p>
                  <div className="flex flex-wrap gap-2">
                    <FilePicker
                      label={editing.cover ? "Almashtirish" : "Yuklash"}
                      accept="image/jpeg,image/png,image/webp"
                      onPick={(f) => upload(`/books/${editing.id}/cover`, "cover", f)}
                    />
                    {editing.cover && (
                      <button className="rounded-xl border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-500" onClick={() => run(() => api.delete(`/books/${editing.id}/cover`))}>
                        O'chirish
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${editing.fileUrl ? "bg-cyan-100 text-cyan-600" : "bg-slate-300/40 text-slate-400"}`}>
                  <FileText size={24} />
                </span>
                <div className="space-y-2">
                  <p className="text-sm font-medium">Elektron variant (PDF): {editing.fileUrl ? "yuklangan" : "yo'q"}</p>
                  <div className="flex flex-wrap gap-2">
                    <FilePicker
                      label={editing.fileUrl ? "Almashtirish" : "Yuklash"}
                      accept="application/pdf"
                      onPick={(f) => upload(`/books/${editing.id}/file`, "file", f)}
                    />
                    {editing.fileUrl && (
                      <button className="rounded-xl border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-500" onClick={() => confirm("PDF o'chirilsinmi? Kitob faqat bosma bo'lib qoladi.") && run(() => api.delete(`/books/${editing.id}/file`))}>
                        O'chirish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">Nusxalar ({editing.copies.length})</h3>
              {editing.copies.length === 0 && <p className="text-sm text-slate-500">Nusxa yo'q</p>}
              {editing.copies.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-t border-slate-200 py-2 text-sm">
                  <span>{c.inventoryNumber} <span className="text-slate-500">({statusNames[c.status] ?? c.status})</span></span>
                  <button
                    aria-label="Nusxani o'chirish"
                    className="text-rose-500"
                    onClick={() => confirm(`${c.inventoryNumber} nusxasi o'chirilsinmi?`) && run(() => api.delete(`/copies/${c.id}`))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
