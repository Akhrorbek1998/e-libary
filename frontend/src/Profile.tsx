import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { BookMarked, BookOpenCheck, Bookmark, Camera, Eye, EyeOff, Heart, KeyRound, LogOut, Trash2, UserRound } from "lucide-react";
import { API_URL, api } from "./api";
import Layout from "./Layout";
import AvatarViewer from "./AvatarViewer";

type Summary = { email: string; createdAt: string; total: number; active: number; favorites: number; reservations: number };

const roleNames: Record<string, string> = { ADMIN: "Admin", LIBRARIAN: "Kutubxonachi", STUDENT: "Talaba" };
const input = "w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none";
const strengthNames = ["Juda zaif", "Zaif", "O'rtacha", "Yaxshi", "Kuchli"];
const strengthColors = ["bg-slate-300", "bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-emerald-500"];

// Parol kuchi: uzunlik, harflar, raqam va belgi bo'yicha 0-4 ball
function strength(p: string) {
  let score = 0;
  if (p.length >= 8) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score;
}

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
  const readUser = () => JSON.parse(localStorage.getItem("user") ?? "{}");
  const [user, setUser] = useState(readUser);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [zoom, setZoom] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<Summary>("/me/summary").then((res) => setSummary(res.data)).catch(() => {});
  }, []);

  // localStorage va header'ni yangilaydi
  function updateUser(changes: object) {
    const next = { ...readUser(), ...changes };
    localStorage.setItem("user", JSON.stringify(next));
    setUser(next);
    window.dispatchEvent(new Event("user-updated"));
  }

  async function uploadAvatar(file: File) {
    setPreview(URL.createObjectURL(file)); // darhol ko'rsatadi
    const body = new FormData();
    body.append("avatar", file);
    try {
      const { data } = await api.post("/me/avatar", body);
      updateUser({ avatar: data.avatar });
      setMessage({ ok: true, text: "Profil rasmi yangilandi" });
    } catch {
      setMessage({ ok: false, text: "Rasm yuklanmadi. JPG, PNG yoki WebP, 2 MB dan oshmasin." });
    }
    setPreview(null);
  }

  async function removeAvatar() {
    try {
      await api.delete("/me/avatar");
      updateUser({ avatar: null });
      setMessage({ ok: true, text: "Profil rasmi o'chirildi" });
    } catch {
      setMessage({ ok: false, text: "Rasmni o'chirib bo'lmadi" });
    }
  }

  async function saveName(form: HTMLFormElement) {
    try {
      const { data } = await api.patch("/me", Object.fromEntries(new FormData(form)));
      updateUser({ fullName: data.fullName });
      setMessage({ ok: true, text: "Ism saqlandi" });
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
      setNewPassword("");
      setMessage({ ok: true, text: "Parol o'zgartirildi. Boshqa qurilmalardagi kirishlar tugatildi." });
    } catch (err: any) {
      setMessage({ ok: false, text: err.response?.data?.message ?? "Parolni o'zgartirib bo'lmadi (kamida 8 ta belgi)" });
    }
  }

  async function logoutAll() {
    try {
      const res = await api.post("/me/logout-all");
      localStorage.setItem("token", res.data.token);
      setMessage({ ok: true, text: "Boshqa barcha qurilmalardagi kirishlar tugatildi" });
    } catch {
      setMessage({ ok: false, text: "Xato yuz berdi" });
    }
  }

  const avatarSrc = preview ?? (user.avatar ? `${API_URL}/avatars/${user.avatar}` : null);
  const score = strength(newPassword);

  const stats = summary && [
    { label: "Jami olingan", value: summary.total, Icon: BookOpenCheck, color: "from-indigo-500 to-violet-500" },
    { label: "Hozir qo'lda", value: summary.active, Icon: BookMarked, color: "from-emerald-500 to-teal-500" },
    { label: "Bronlar", value: summary.reservations, Icon: Bookmark, color: "from-fuchsia-500 to-pink-500" },
    { label: "Sevimlilar", value: summary.favorites, Icon: Heart, color: "from-rose-500 to-orange-400" },
  ];

  return (
    <Layout>
      {zoom && avatarSrc && <AvatarViewer src={avatarSrc} onClose={() => setZoom(false)} />}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-4xl space-y-6">
        {/* Asosiy karta: muqova va avatar */}
        <div className="overflow-hidden rounded-3xl bg-white shadow-md">
          <div className="relative h-36 bg-gradient-to-r from-indigo-600 via-fuchsia-500 to-orange-400">
            <div className="absolute -top-10 right-10 h-40 w-40 rounded-full border-2 border-white/30" />
            <div className="absolute top-10 right-32 h-24 w-24 rounded-full border border-dashed border-white/40" />
            <div className="absolute -bottom-12 left-1/3 h-36 w-36 rotate-45 rounded-3xl border-2 border-white/25" />
          </div>

          <div className="flex flex-col items-center gap-4 px-6 pb-6 sm:flex-row sm:items-end">
            <div className="relative -mt-16 shrink-0">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt=""
                  className="h-32 w-32 cursor-zoom-in rounded-full border-4 border-white/90 object-cover shadow-xl"
                  onClick={() => setZoom(true)}
                />
              ) : (
                <span className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-white/90 bg-gradient-to-br from-amber-400 to-rose-500 text-5xl font-bold text-white shadow-xl">
                  {(user.fullName ?? "?")[0]}
                </span>
              )}
              <button
                aria-label="Rasmni almashtirish"
                className="absolute right-0 bottom-1 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg"
                onClick={() => fileInput.current?.click()}
              >
                <Camera size={18} />
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadAvatar(file);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="flex-1 text-center sm:pb-2 sm:text-left">
              <h1 className="text-2xl font-extrabold md:text-3xl">{user.fullName}</h1>
              <p className="text-slate-500">{summary?.email}</p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {roleNames[user.role] ?? user.role}
                </span>
                {summary && (
                  <span className="text-xs text-slate-500">
                    A'zo bo'lgan sana: {new Date(summary.createdAt).toLocaleDateString("ru-RU")}
                  </span>
                )}
              </div>
            </div>

            {user.avatar && (
              <button className="flex items-center gap-1.5 text-sm font-semibold text-rose-500 sm:pb-2" onClick={removeAvatar}>
                <Trash2 size={16} />Rasmni o'chirish
              </button>
            )}
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map(({ label, value, Icon, color }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-md">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white ${color}`}>
                  <Icon size={20} />
                </span>
                <div>
                  <p className="text-2xl font-extrabold">{value}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {message && (
          <p className={`rounded-xl p-3 font-medium ${message.ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            {message.text}
          </p>
        )}

        <div className="grid items-start gap-5 md:grid-cols-2">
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

          <div className="space-y-3 rounded-2xl bg-white p-5 shadow-md">
            <Head icon={LogOut} title="Qurilmalar" color="from-cyan-500 to-blue-500" />
            <p className="text-sm text-slate-500">
              Boshqa qurilma yoki brauzerlarda hisobingizga kirilgan bo'lsa, ularning hammasidan chiqarib yuborishingiz mumkin. Bu qurilmada tizimda qolasiz.
            </p>
            <button className="rounded-xl border-2 border-rose-300 px-5 py-2 font-semibold text-rose-500 hover:border-rose-500" onClick={logoutAll}>
              Barcha qurilmalardan chiqish
            </button>
          </div>
        </div>

        <form
          className="space-y-3 rounded-2xl bg-white p-5 shadow-md"
          onSubmit={(e) => {
            e.preventDefault();
            changePassword(e.currentTarget);
          }}
        >
          <div className="flex items-center justify-between">
            <Head icon={KeyRound} title="Parolni o'zgartirish" color="from-fuchsia-500 to-rose-500" />
            <button type="button" className="flex items-center gap-1.5 text-sm text-slate-500" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              {showPassword ? "Yashirish" : "Ko'rsatish"}
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <input className={input} name="current" type={showPassword ? "text" : "password"} placeholder="Joriy parol" autoComplete="current-password" required />
            <input
              className={input}
              name="newPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Yangi parol (8+ belgi)"
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <input className={input} name="repeat" type={showPassword ? "text" : "password"} placeholder="Yangi parolni takrorlang" minLength={8} autoComplete="new-password" required />
          </div>

          {newPassword && (
            <div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? strengthColors[score] : "bg-slate-300/60"}`} />
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">Parol kuchi: {strengthNames[score]}</p>
            </div>
          )}

          <button className="rounded-xl bg-indigo-600 px-5 py-2.5 text-white">Parolni yangilash</button>
        </form>
      </motion.div>
    </Layout>
  );
}
