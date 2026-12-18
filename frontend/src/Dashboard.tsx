import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlarmClock, BookOpenCheck, Library, Users, Zap } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "./api";
import Layout from "./Layout";

type Stats = {
  totals: { books: number; users: number; loans: number; active: number; overdue: number };
  perMonth: { month: string; count: number }[];
  topBooks: { title: string; count: number }[];
  categories: { name: string; value: number }[];
};

const colors = ["#6366f1", "#d946ef", "#06b6d4", "#f59e0b", "#10b981", "#f43f5e", "#8b5cf6"];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-md">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      <div className="h-72 text-slate-500">{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<Stats>("/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => setError("Ma'lumot yuklanmadi"));
  }, []);

  const cards = stats && [
    { label: "Kitoblar", value: stats.totals.books, Icon: Library, color: "from-indigo-500 to-violet-500" },
    { label: "Foydalanuvchilar", value: stats.totals.users, Icon: Users, color: "from-fuchsia-500 to-pink-500" },
    { label: "Jami qarzlar", value: stats.totals.loans, Icon: BookOpenCheck, color: "from-cyan-500 to-blue-500" },
    { label: "Hozir qo'lda", value: stats.totals.active, Icon: Zap, color: "from-emerald-500 to-teal-500" },
    { label: "Muddati o'tgan", value: stats.totals.overdue, Icon: AlarmClock, color: "from-rose-500 to-orange-400" },
  ];

  const axis = { fill: "currentColor", fontSize: 12 };
  const grid = "rgba(148,163,184,0.25)";

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">Statistika</h1>
          <p className="text-slate-500">Kutubxona faoliyati bo'yicha umumiy ko'rsatkichlar</p>
        </div>

        {error && <p className="rounded-xl bg-red-100 p-3 text-red-700">{error}</p>}
        {!stats && !error && <p className="text-slate-500">Yuklanmoqda...</p>}

        {stats && cards && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {cards.map(({ label, value, Icon, color }) => (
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

            <div className="grid gap-5 lg:grid-cols-2">
              <Panel title="Oylar bo'yicha berilgan kitoblar">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.perMonth}>
                    <defs>
                      <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#d946ef" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={grid} vertical={false} />
                    <XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "rgba(139,92,246,0.12)" }} />
                    <Bar dataKey="count" name="Berilgan" fill="url(#bar)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>

              <Panel title="Kategoriyalar ulushi">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.categories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={3} label>
                      {stats.categories.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Panel>
            </div>

            <Panel title="Eng ko'p olingan kitoblar">
              {stats.topBooks.length === 0 ? (
                <p>Hozircha ma'lumot yo'q</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.topBooks} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid stroke={grid} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="title" width={150} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "rgba(6,182,212,0.12)" }} />
                    <Bar dataKey="count" name="Marta olingan" radius={[0, 8, 8, 0]}>
                      {stats.topBooks.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Panel>
          </>
        )}
      </div>
    </Layout>
  );
}
