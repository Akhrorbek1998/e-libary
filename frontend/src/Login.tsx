import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Library } from "lucide-react";
import { api } from "./api";

// Yozuvi input ichida turib, focus bo'lganda chegaradan tashqariga (tepaga) chiqadigan maydon
function Field({ id, label, type = "text", autoComplete, list }: {
  id: string; label: string; type?: string; autoComplete: string; list?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        list={list}
        placeholder=" "
        required
        className="login-input peer w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3.5 text-white outline-none"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute top-3.5 left-4 text-white/60 transition-all duration-300 ease-out
          peer-focus:-top-6 peer-focus:left-1 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-cyan-300
          peer-[:not(:placeholder-shown)]:-top-6 peer-[:not(:placeholder-shown)]:left-1 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-cyan-300
          peer-[:-webkit-autofill]:-top-6 peer-[:-webkit-autofill]:left-1 peer-[:-webkit-autofill]:text-xs peer-[:-webkit-autofill]:text-cyan-300"
      >
        {label}
      </label>
    </div>
  );
}

// Orqa fondagi suzuvchi chiziqli shakllar
function Shapes() {
  const loop = (duration: number) => ({ duration, repeat: Infinity, ease: "easeInOut" as const });
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
      <div className="absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />

      <motion.div className="absolute top-[10%] left-[8%] h-44 w-44 rounded-full border-2 border-cyan-400/40"
        animate={{ y: [0, -35, 0], x: [0, 15, 0] }} transition={loop(9)} />
      <motion.div className="absolute top-[14%] left-[11%] h-28 w-28 rounded-full border border-dashed border-indigo-300/40"
        animate={{ rotate: 360 }} transition={{ duration: 30, repeat: Infinity, ease: "linear" }} />
      <motion.div className="absolute top-[12%] right-[10%] h-32 w-32 rounded-3xl border-2 border-fuchsia-400/40"
        animate={{ rotate: [45, 225], y: [0, 25, 0] }} transition={loop(14)} />
      <motion.div className="absolute bottom-[12%] left-[14%] h-24 w-24 rounded-xl border-2 border-indigo-400/50"
        animate={{ rotate: [0, 180, 360], y: [0, -25, 0] }} transition={loop(12)} />
      <motion.div className="absolute right-[14%] bottom-[10%] h-52 w-52 rounded-full border border-cyan-300/30"
        animate={{ scale: [1, 1.15, 1] }} transition={loop(8)} />
      <motion.div className="absolute right-[18%] bottom-[16%] h-28 w-28 rounded-full border-2 border-indigo-400/40"
        animate={{ scale: [1.1, 0.9, 1.1] }} transition={loop(7)} />

      <motion.svg className="absolute bottom-[38%] left-[4%] h-24 w-24 fill-none stroke-cyan-300/50" viewBox="0 0 100 100"
        animate={{ rotate: [0, 360], y: [0, -20, 0] }} transition={{ duration: 22, repeat: Infinity, ease: "linear" }}>
        <polygon points="50,8 94,88 6,88" strokeWidth="2" />
      </motion.svg>
      <motion.svg className="absolute top-[40%] right-[5%] h-16 w-44 fill-none stroke-fuchsia-300/50" viewBox="0 0 200 60"
        animate={{ x: [0, -30, 0] }} transition={loop(10)}>
        <path d="M0 30 Q25 0 50 30 T100 30 T150 30 T200 30" strokeWidth="2" />
      </motion.svg>
      <motion.svg className="absolute top-[58%] left-[3%] h-14 w-40 fill-none stroke-indigo-300/50" viewBox="0 0 200 60"
        animate={{ x: [0, 30, 0] }} transition={loop(11)}>
        <path d="M0 30 Q25 0 50 30 T100 30 T150 30 T200 30" strokeWidth="2" />
      </motion.svg>
    </>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);

  // Avval kirilgan email'lar (parol saqlanmaydi)
  const emails: string[] = JSON.parse(localStorage.getItem("emails") ?? "[]");

  async function login(form: FormData) {
    try {
      const { data } = await api.post("/login", Object.fromEntries(form));
      localStorage.setItem("token", data.token);
      localStorage.setItem("emails", JSON.stringify([...new Set([String(form.get("email")), ...emails])].slice(0, 5)));
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch {
      setError("Kirib bo'lmadi. Email, parol va serverni tekshiring.");
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050816] p-4">
      <Shapes />

      <motion.form
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-md space-y-7 rounded-3xl border border-white/20 bg-white/10 p-8 text-white shadow-2xl shadow-black/50 backdrop-blur-xl"
        onSubmit={(e) => {
          e.preventDefault();
          login(new FormData(e.currentTarget));
        }}
      >
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-white shadow-lg shadow-cyan-500/40">
            <Library size={32} />
          </div>
          <h1 className="text-2xl font-bold">Elektron kutubxona</h1>
          <p className="text-sm text-white/70">Hisobingizga kiring</p>
        </div>

        <datalist id="emails">
          {emails.map((email) => <option key={email} value={email} />)}
        </datalist>

        <Field id="email" label="Email" type="email" autoComplete="username" list="emails" />
        <Field id="password" label="Parol" type={show ? "text" : "password"} autoComplete="current-password" />

        <label className="flex items-center gap-2 text-sm text-white/80">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Parolni ko'rsatish
        </label>

        {error && <p className="rounded-xl bg-red-500/25 p-3 text-sm text-red-100">{error}</p>}

        <button className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 py-3 font-semibold text-white shadow-lg shadow-indigo-500/40">
          Kirish
        </button>
      </motion.form>
    </div>
  );
}
