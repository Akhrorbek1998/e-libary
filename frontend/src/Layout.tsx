import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BookMarked, BookOpen, ClipboardList, Library, LogOut, ShieldCheck, Moon, Sun } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

// Saqlangan mavzuni sayt ochilishi bilan qo'llaydi
document.documentElement.classList.toggle("dark", localStorage.getItem("theme") === "dark");

// Barcha sahifalar uchun umumiy tepa panel
export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 p-3">
          <span className="mr-4 flex items-center gap-2 text-lg font-bold text-indigo-700"><Library size={22} />UniKutubxona</span>
          <NavLink className={link} to="/" end><BookOpen size={18} />Katalog</NavLink>
          <NavLink className={link} to="/my"><BookMarked size={18} />Kitoblarim</NavLink>
          {user.role !== "STUDENT" && <NavLink className={link} to="/staff"><ClipboardList size={18} />Panel</NavLink>}
          {user.role === "ADMIN" && <NavLink className={link} to="/admin"><ShieldCheck size={18} />Admin</NavLink>}
          <span className="ml-auto text-sm text-slate-500">{user.fullName}</span>
          <button
            className="rounded-lg border border-slate-300 p-2"
            aria-label="Mavzuni almashtirish"
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              navigate("/login");
            }}
          >
            <LogOut size={16} />Chiqish
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
