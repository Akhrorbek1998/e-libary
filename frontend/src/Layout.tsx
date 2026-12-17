import type { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";

// Barcha sahifalar uchun umumiy tepa panel
export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 p-3">
          <span className="mr-4 text-lg font-bold text-indigo-700">📚 UniKutubxona</span>
          <NavLink className={link} to="/" end>Katalog</NavLink>
          {user.role !== "STUDENT" && <NavLink className={link} to="/staff">Panel</NavLink>}
          <span className="ml-auto text-sm text-slate-500">{user.fullName}</span>
          <button
            className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
            onClick={() => {
              localStorage.clear();
              navigate("/login");
            }}
          >
            Chiqish
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
