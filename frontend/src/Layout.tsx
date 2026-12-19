import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BarChart3, BookMarked, BookOpen, ClipboardList, Library, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import Scene from "./Scene";
import { API_URL } from "./api";
import AvatarViewer from "./AvatarViewer";

// Saqlangan mavzuni sayt ochilishi bilan qo'llaydi
document.documentElement.classList.toggle("dark", localStorage.getItem("theme") === "dark");

const roleNames: Record<string, string> = {
  ADMIN: "Admin",
  LIBRARIAN: "Kutubxonachi",
  STUDENT: "Talaba",
};

// Barcha sahifalar uchun umumiy tepa panel
export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const readUser = () => JSON.parse(localStorage.getItem("user") ?? "{}");
  const [user, setUser] = useState(readUser);
  const [viewer, setViewer] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  // Profil o'zgarganda (ism, rasm) header yangilanadi
  useEffect(() => {
    const update = () => setUser(readUser());
    window.addEventListener("user-updated", update);
    return () => window.removeEventListener("user-updated", update);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold ${
      isActive
        ? "bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30"
        : "text-slate-600"
    }`;

  return (
    <div className="min-h-screen text-slate-800">
      <Scene />
      {viewer && user.avatar && <AvatarViewer src={`${API_URL}/avatars/${user.avatar}`} onClose={() => setViewer(false)} />}
      <header className="sticky top-0 z-20 border-b border-white/50 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 p-3">
          <span className="mr-auto flex items-center gap-2.5 md:mr-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30">
              <Library size={22} />
            </span>
            <span className="hidden bg-gradient-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-xl font-extrabold text-transparent min-[375px]:inline">
              UniKutubxona
            </span>
          </span>

          <nav className="nav-scroll order-last flex w-full gap-1 overflow-x-auto pb-1 md:order-none md:w-auto md:pb-0">
          <NavLink className={link} to="/" end><BookOpen size={18} />Katalog</NavLink>
          <NavLink className={link} to="/my"><BookMarked size={18} />Kitoblarim</NavLink>
          {user.role !== "STUDENT" && <NavLink className={link} to="/staff"><ClipboardList size={18} />Panel</NavLink>}
          {user.role === "ADMIN" && <NavLink className={link} to="/dashboard"><BarChart3 size={18} />Statistika</NavLink>}
          {user.role === "ADMIN" && <NavLink className={link} to="/admin"><ShieldCheck size={18} />Admin</NavLink>}
          </nav>

          <div className="flex items-center gap-2 md:ml-auto md:gap-3">
            <NavLink to="/profile" className="flex items-center gap-2 rounded-xl p-1" title="Profil">
              {user.avatar ? (
                <img
                  src={`${API_URL}/avatars/${user.avatar}`}
                  alt=""
                  className="h-9 w-9 cursor-zoom-in rounded-full object-cover"
                  onClick={(e) => {
                    e.preventDefault(); // profil sahifasiga o'tmaydi, rasm kattalashadi
                    setViewer(true);
                  }}
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 font-bold text-white">
                  {(user.fullName ?? "?")[0]}
                </span>
              )}
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">{user.fullName}</p>
                <p className="text-xs text-slate-500">{roleNames[user.role] ?? ""}</p>
              </div>
            </NavLink>
            <button
              className="rounded-xl border border-slate-300 p-2"
              aria-label="Mavzuni almashtirish"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              onClick={() => {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
              }}
            >
              <LogOut size={16} /><span className="hidden sm:inline">Chiqish</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
