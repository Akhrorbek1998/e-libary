import { useEffect, useState } from "react";
import { api } from "./api";
import Layout from "./Layout";

type User = { id: number; fullName: string; email: string; role: string; isActive: boolean };

const input = "rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-indigo-500";

export default function Admin() {
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState("");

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

  return (
    <Layout>
      <div className="space-y-5">
        <h1 className="text-2xl font-bold">Admin panel</h1>
        {message && <p className="rounded-lg bg-indigo-50 p-3">{message}</p>}

        <form
          className="grid gap-3 rounded-xl bg-white p-5 shadow-sm md:grid-cols-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const ok = await run(() => api.post("/users", Object.fromEntries(new FormData(form))));
            if (ok) form.reset();
          }}
        >
          <input className={input} name="fullName" placeholder="Ism familiya" minLength={3} required />
          <input className={input} name="email" type="email" placeholder="Email" required />
          <input className={input} name="password" placeholder="Parol (8+ belgi)" minLength={8} required />
          <select className={input} name="role">
            <option value="STUDENT">Talaba</option>
            <option value="LIBRARIAN">Kutubxonachi</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button className="cursor-pointer rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">Qo'shish</button>
        </form>

        <div className="overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Ism</th><th>Email</th><th>Rol</th><th>Holat</th><th></th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-slate-100">
                  <td className="py-3">{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td className={u.isActive ? "text-emerald-600" : "text-red-600"}>{u.isActive ? "Faol" : "Bloklangan"}</td>
                  <td>
                    <button
                      className="cursor-pointer text-indigo-600"
                      onClick={() => run(() => api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive }))}
                    >
                      {u.isActive ? "Bloklash" : "Ochish"}
                    </button>
                    <button
                      className="ml-4 cursor-pointer text-indigo-600"
                      onClick={() => run(() => api.post(`/admin/users/${u.id}/logout`))}
                    >
                      Chiqarish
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
