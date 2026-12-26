import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BarChart3, BookMarked, BookOpen, ClipboardList, Library, LogOut, Menu, Moon, ShieldCheck, Sun, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import Scene from "./Scene";
import AvatarViewer from "./AvatarViewer";
import { API_URL } from "./api";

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
  const [open, setOpen] = useState(false); // telefondagi menyu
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

  const items = [
    { to: "/", label: "Katalog", Icon: BookOpen, end: true, show: true },
    { to: "/my", label: "Kitoblarim", Icon: BookMarked, end: false, show: true },
    { to: "/staff", label: "Panel", Icon: ClipboardList, end: false, show: user.role !== "STUDENT" },
    { to: "/dashboard", label: "Statistika", Icon: BarChart3, end: false, show: user.role === "ADMIN" },
    { to: "/admin", label: "Admin", Icon: ShieldCheck, end: false, show: user.role === "ADMIN" },
  ].filter((i) => i.show);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  // Faol sahifa gradient, qolganlari hover'da rangga kiradi (ko'tarilmaydi)
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30"
        : "text-slate-600 hover:bg-indigo-500/10 hover:text-indigo-600"
    }`;

  const iconButton =
    "flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm hover:bg-indigo-500/10";

  const avatar = user.avatar ? (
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
  );

  return (
    <div className="min-h-screen text-slate-800">
      <Scene />
      {viewer && user.avatar && <AvatarViewer src={`${API_URL}/avatars/${user.avatar}`} onClose={() => setViewer(false)} />}

      <header className="sticky top-0 z-20 border-b border-white/50 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl p-3">
          <div className="flex items-center gap-2">
            {/* Telefonda menyu tugmasi */}
            <button
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 hover:bg-indigo-500/10 lg:hidden"
              aria-label="Menyu"
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Logotip: bosh sahifaga olib boradi */}
            <Link to="/" className="mr-auto flex items-center gap-2.5 lg:mr-4" onClick={() => setOpen(false)}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30">
                <Library size={22} />
              </span>
              <span className="hidden bg-gradient-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-xl font-extrabold text-transparent min-[375px]:inline">
                UniKutubxona
              </span>
            </Link>

            {/* Kompyuterda menyu */}
            <nav className="hidden items-center gap-1 lg:flex">
              {items.map(({ to, label, Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={link} title={label}>
                  <Icon size={18} /><span className="hidden xl:inline">{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2 lg:ml-auto lg:gap-3">
              <NavLink to="/profile" className="flex items-center gap-2 rounded-xl p-1" title="Profil">
                {avatar}
                <div className="hidden leading-tight xl:block">
                  <p className="text-sm font-semibold">{user.fullName}</p>
                  <p className="text-xs text-slate-500">{roleNames[user.role] ?? ""}</p>
                </div>
              </NavLink>
              <button className={`hidden p-2 lg:flex ${iconButton}`} aria-label="Mavzuni almashtirish" onClick={() => setDark(!dark)}>
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button className={`hidden lg:flex ${iconButton}`} title="Chiqish" onClick={logout}>
                <LogOut size={16} /><span className="hidden xl:inline">Chiqish</span>
              </button>
            </div>
          </div>

          {/* Telefonda ochiladigan menyu */}
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 space-y-1 border-t border-slate-200/60 pt-3 lg:hidden"
            >
              <NavLink to="/profile" className="mb-2 flex items-center gap-3 rounded-xl p-2" onClick={() => setOpen(false)}>
                {avatar}
                <div className="leading-tight">
                  <p className="font-semibold">{user.fullName}</p>
                  <p className="text-xs text-slate-500">{roleNames[user.role] ?? ""}</p>
                </div>
              </NavLink>

              {items.map(({ to, label, Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={(s) => `${link(s)} w-full`} onClick={() => setOpen(false)}>
                  <Icon size={18} />{label}
                </NavLink>
              ))}

              <div className="flex gap-2 pt-2">
                <button className={`flex-1 justify-center ${iconButton}`} onClick={() => setDark(!dark)}>
                  {dark ? <Sun size={18} /> : <Moon size={18} />}
                  {dark ? "Yorug' rejim" : "Qorong'i rejim"}
                </button>
                <button className={`flex-1 justify-center ${iconButton}`} onClick={logout}>
                  <LogOut size={16} />Chiqish
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </div>
  );
}
