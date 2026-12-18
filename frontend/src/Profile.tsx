import { useState } from "react";
import { KeyRound, UserRound } from "lucide-react";
import { api } from "./api";
import Layout from "./Layout";

const roleNames: Record<string, string> = { ADMIN: "Admin", LIBRARIAN: "Kutubxonachi", STUDENT: "Talaba" };
const input = "w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none";

function Head({ icon: Icon, title, color }: { icon: typeof UserRound; title: string; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${color}`}>
        <Icon size={20} />
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
    </div>
  );
}

export default function Profile() {
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function saveName(form: HTMLFormElement) {
    try {
      const { data } = await api.patch("/me", Object.fromEntries(new FormData(form)));
      localStorage.setItem("user", JSON.stringify({ ...user, fullName: data.fullName }));
      window.location.reload(); // header yangi ismni ko'rsatishi uchun
    } catch {
      setMessage({ ok: false, text: "Ism kamida 3 ta belgidan iborat bo'lsin" });
    }
  }

  async function changePassword(form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (data.newPassword !== data.repeat) {
      return setMessage({ ok: false, text: "Yangi parollar bir xil emas" });
    }
    try {
      const res = await api.post("/me/password", { current: data.current, newPassword: data.newPassword });
      localStorage.setItem("token", res.data.token); // joriy qurilma tizimda qoladi
      form.reset();
      setMessage({ ok: true, text: "Parol o'zgartirildi. Boshqa qurilmalardagi kirishlar tugatildi." });
    } catch (err: any) {
      setMessage({ ok: false, text: err.response?.data?.message ?? "Parolni o'zgartirib bo'lmadi (kamida 8 ta belgi)" });
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4 rounded-2xl bg-white p-6 shadow-md">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-3xl font-bold text-white">
            {(user.fullName ?? "?")[0]}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold">{user.fullName}</h1>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              {roleNames[user.role] ?? user.role}
            </span>
          </div>
        </div>

        {message && (
          <p className={`rounded-xl p-3 font-medium ${message.ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            {message.text}
          </p>
        )}

        <form
          className="space-y-3 rounded-2xl bg-white p-5 shadow-md"
          onSubmit={(e) => {
            e.preventDefault();
            saveName(e.currentTarget);
          }}
        >
          <Head icon={UserRound} title="Ism familiya" color="from-indigo-500 to-violet-500" />
          <input className={input} name="fullName" defaultValue={user.fullName} minLength={3} required />
          <button className="rounded-xl bg-indigo-600 px-5 py-2.5 text-white">Saqlash</button>
        </form>

        <form
          className="space-y-3 rounded-2xl bg-white p-5 shadow-md"
          onSubmit={(e) => {
            e.preventDefault();
            changePassword(e.currentTarget);
          }}
        >
          <Head icon={KeyRound} title="Parolni o'zgartirish" color="from-fuchsia-500 to-rose-500" />
          <input className={input} name="current" type="password" placeholder="Joriy parol" autoComplete="current-password" required />
          <input className={input} name="newPassword" type="password" placeholder="Yangi parol (8+ belgi)" minLength={8} autoComplete="new-password" required />
          <input className={input} name="repeat" type="password" placeholder="Yangi parolni takrorlang" minLength={8} autoComplete="new-password" required />
          <button className="rounded-xl bg-indigo-600 px-5 py-2.5 text-white">Parolni yangilash</button>
        </form>
      </div>
    </Layout>
  );
}
