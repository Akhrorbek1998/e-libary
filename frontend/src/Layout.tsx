import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BookMarked, BookOpen, ClipboardList, Library, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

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
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${
      isActive
        ? "bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30"
        : "text-slate-600"
    }`;

  return (
    <div className="min-h-screen text-slate-800">
      <header className="sticky top-0 z-20 border-b border-white/50 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 p-3">
          <span className="mr-4 flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30">
              <Library size={22} />
            </span>
            <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-xl font-extrabold text-transparent">
              UniKutubxona
            </span>
          </span>

          <NavLink className={link} to="/" end><BookOpen size={18} />Katalog</NavLink>
          <NavLink className={link} to="/my"><BookMarked size={18} />Kitoblarim</NavLink>
          {user.role !== "STUDENT" && <NavLink className={link} to="/staff"><ClipboardList size={18} />Panel</NavLink>}
          {user.role === "ADMIN" && <NavLink className={link} to="/admin"><ShieldCheck size={18} />Admin</NavLink>}

          <div className="ml-auto flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 font-bold text-white">
                {(user.fullName ?? "?")[0]}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">{user.fullName}</p>
                <p className="text-xs text-slate-500">{roleNames[user.role] ?? ""}</p>
              </div>
            </div>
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
              <LogOut size={16} />Chiqish
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
