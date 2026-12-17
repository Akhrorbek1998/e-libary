import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "./api";

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);

  async function login(form: FormData) {
    try {
      const { data } = await api.post("/login", Object.fromEntries(form));
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch {
      setError("Kirib bo'lmadi. Email, parol va serverni tekshiring.");
    }
  }

  const input =
    "mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-900 via-indigo-700 to-sky-500 p-4">
      <form
        className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 text-slate-800 shadow-2xl"
        onSubmit={(e) => {
          e.preventDefault();
          login(new FormData(e.currentTarget));
        }}
      >
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-3xl">
            📚
          </div>
          <h1 className="text-2xl font-bold">Elektron kutubxona</h1>
          <p className="text-sm text-slate-500">Hisobingizga kiring</p>
        </div>

        <label className="block text-sm font-medium">
          Email
          <input className={input} name="email" type="email" placeholder="ism@uni.uz" required />
        </label>

        <label className="block text-sm font-medium">
          Parol
          <input className={input} name="password" type={show ? "text" : "password"} placeholder="••••••••" required />
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Parolni ko'rsatish
        </label>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button className="w-full cursor-pointer rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700">
          Kirish
        </button>
      </form>
    </div>
  );
}
