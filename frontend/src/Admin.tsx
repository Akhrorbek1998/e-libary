import { useEffect, useState } from "react";
import { LogOut, ShieldCheck, UserPlus, UserX, Users } from "lucide-react";
import { API_URL, api } from "./api";
import Layout from "./Layout";
import AvatarViewer from "./AvatarViewer";
import StatCard from "./StatCard";

type User = { id: number; fullName: string; email: string; role: string; isActive: boolean; avatar: string | null };

const input = "w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none";

const roles: Record<string, { name: string; color: string }> = {
  ADMIN: { name: "Admin", color: "bg-rose-100 text-rose-700" },
  LIBRARIAN: { name: "Kutubxonachi", color: "bg-amber-100 text-amber-700" },
  STUDENT: { name: "Talaba", color: "bg-sky-100 text-sky-700" },
};

export default function Admin() {
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  async function load() {
    const { data } = await api.get<User[]>("/admin/users");
    setUsers(data);
  }

  useEffect(() => {
    load().catch(() => setMessage("Ma'lumot yuklanmadi"));
  }, []);

  async function run(request: () => Promise<unknown>) {
    try {
      await request();
      setMessage("Bajarildi");
      await load();
      return true;
    } catch (err: any) {
      setMessage(err.response?.data?.message ?? "Xato");
      return false;
    }
  }

  const stats = [
    { label: "Jami foydalanuvchilar", value: users.length, Icon: Users, color: "from-indigo-500 to-violet-500" },
    { label: "Faol", value: users.filter((u) => u.isActive).length, Icon: ShieldCheck, color: "from-emerald-500 to-teal-500" },
    { label: "Bloklangan", value: users.filter((u) => !u.isActive).length, Icon: UserX, color: "from-rose-500 to-orange-400" },
  ];

  return (
    <Layout>
      {viewing && <AvatarViewer src={`${API_URL}/avatars/${viewing}`} onClose={() => setViewing(null)} />}
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">Admin panel</h1>
          <p className="text-slate-500">Foydalanuvchilar va ruxsatlarni boshqarish</p>
        </div>

        {message && (
          <p className={`rounded-xl p-3 font-medium ${message === "Bajarildi" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            {message}
          </p>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, Icon, color }) => (
            <StatCard key={label} label={label} value={value} Icon={Icon} color={color} className="last:odd:col-span-2 sm:last:odd:col-span-1" />
          ))}
        </div>

        <form
          className="space-y-3 rounded-2xl bg-white p-5 shadow-md"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const ok = await run(() => api.post("/users", Object.fromEntries(new FormData(form))));
            if (ok) form.reset();
          }}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500 text-white shadow-lg">
              <UserPlus size={20} />
            </span>
            <h2 className="text-lg font-bold">Yangi foydalanuvchi</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <input className={input} name="fullName" placeholder="Ism familiya" minLength={3} required />
            <input className={input} name="email" type="email" placeholder="Email" required />
            <input className={input} name="password" placeholder="Parol (8+ belgi)" minLength={8} required />
            <select className={input} name="role">
              <option value="STUDENT">Talaba</option>
              <option value="LIBRARIAN">Kutubxonachi</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button className="rounded-xl bg-indigo-600 py-2.5 text-white md:col-span-2 xl:col-span-1">Qo'shish</button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-2xl bg-white p-5 shadow-md">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Foydalanuvchi</th><th>Rol</th><th>Holat</th><th className="text-right">Amallar</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-slate-100">
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      {u.avatar ? (
                        <img
                          src={`${API_URL}/avatars/${u.avatar}`}
                          alt=""
                          className="h-10 w-10 cursor-zoom-in rounded-full object-cover"
                          onClick={() => setViewing(u.avatar)}
                        />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 font-bold text-white">
                          {u.fullName[0]}
                        </span>
                      )}
                      <div>
                        <p className="font-semibold">{u.fullName}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roles[u.role]?.color}`}>
                      {roles[u.role]?.name ?? u.role}
                    </span>
                  </td>
                  <td>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                      {u.isActive ? "Faol" : "Bloklangan"}
                    </span>
                  </td>
                  <td className="text-right">
                    <button
                      className={`font-semibold ${u.isActive ? "text-rose-500" : "text-emerald-600"}`}
                      onClick={() => run(() => api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive }))}
                    >
                      {u.isActive ? "Bloklash" : "Ochish"}
                    </button>
                    <button
                      className="ml-4 inline-flex items-center gap-1 font-semibold text-indigo-600"
                      onClick={() => run(() => api.post(`/admin/users/${u.id}/logout`))}
                    >
                      <LogOut size={14} />Chiqarish
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
