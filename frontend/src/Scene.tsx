import { useEffect, useMemo } from "react";
import { motion } from "motion/react";

// Barcha sahifalar uchun jonli orqa fon (yorug' va qorong'i rejimda)
export default function Scene() {
  // Sichqoncha izidan yuruvchi yorug'lik
  useEffect(() => {
    const root = document.documentElement;
    const move = (e: PointerEvent) => {
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // Pastdan tepaga ko'tariluvchi zarrachalar
  const dots = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({
      left: (i * 37 + 11) % 100,
      size: 3 + (i % 3) * 2,
      duration: 16 + (i % 5) * 4,
      delay: (i % 8) * 1.7,
    })),
    []
  );

  const loop = (duration: number) => ({ duration, repeat: Infinity, ease: "easeInOut" as const });
  const spin = (duration: number) => ({ duration, repeat: Infinity, ease: "linear" as const });

  return (
    <div aria-hidden className="scene pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="scene-base absolute inset-0" />
      <div className="scene-grid absolute inset-0" />

      {/* Rangli suzuvchi dog'lar (aurora) */}
      <motion.div className="scene-blob absolute -top-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/30 blur-3xl"
        animate={{ x: [0, 90, 0], y: [0, 60, 0] }} transition={loop(18)} />
      <motion.div className="scene-blob absolute top-1/3 -right-40 h-[26rem] w-[26rem] rounded-full bg-fuchsia-500/25 blur-3xl"
        animate={{ x: [0, -80, 0], y: [0, 70, 0] }} transition={loop(22)} />
      <motion.div className="scene-blob absolute -bottom-40 left-1/4 h-[28rem] w-[28rem] rounded-full bg-cyan-400/25 blur-3xl"
        animate={{ x: [0, 70, 0], y: [0, -60, 0] }} transition={loop(20)} />

      <div className="scene-spot absolute inset-0" />

      {/* Chiziqli shakllar */}
      <motion.div className="absolute top-[14%] left-[3%] h-40 w-40 rounded-full border-2 border-current"
        animate={{ y: [0, -30, 0], x: [0, 14, 0] }} transition={loop(10)} />
      <motion.div className="absolute top-[18%] left-[6%] h-24 w-24 rounded-full border border-dashed border-current"
        animate={{ rotate: 360 }} transition={spin(30)} />
      <motion.div className="scene-alt absolute top-[10%] right-[3%] h-28 w-28 rounded-3xl border-2 border-current"
        animate={{ rotate: [45, 225], y: [0, 22, 0] }} transition={loop(15)} />
      <motion.div className="absolute bottom-[10%] left-[2%] h-24 w-24 rounded-xl border-2 border-current"
        animate={{ rotate: [0, 180, 360], y: [0, -24, 0] }} transition={loop(13)} />
      <motion.div className="scene-alt absolute right-[3%] bottom-[8%] h-48 w-48 rounded-full border border-current"
        animate={{ scale: [1, 1.15, 1] }} transition={loop(9)} />
      <motion.div className="absolute right-[7%] bottom-[14%] h-24 w-24 rounded-full border-2 border-current"
        animate={{ scale: [1.1, 0.9, 1.1] }} transition={loop(7)} />

      <motion.svg className="absolute top-[52%] left-[1%] h-20 w-20 fill-none stroke-current" viewBox="0 0 100 100"
        animate={{ rotate: 360, y: [0, -20, 0] }} transition={spin(24)}>
        <polygon points="50,8 94,88 6,88" strokeWidth="2" />
      </motion.svg>
      <motion.svg className="scene-alt absolute top-[40%] right-[1%] h-14 w-40 fill-none stroke-current" viewBox="0 0 200 60"
        animate={{ x: [0, -28, 0] }} transition={loop(11)}>
        <path d="M0 30 Q25 0 50 30 T100 30 T150 30 T200 30" strokeWidth="2" />
      </motion.svg>
      <motion.svg className="absolute top-[72%] left-[1%] h-12 w-36 fill-none stroke-current" viewBox="0 0 200 60"
        animate={{ x: [0, 28, 0] }} transition={loop(12)}>
        <path d="M0 30 Q25 0 50 30 T100 30 T150 30 T200 30" strokeWidth="2" />
      </motion.svg>

      {/* Zarrachalar */}
      {dots.map((d, i) => (
        <motion.span
          key={i}
          className="absolute -bottom-3 rounded-full bg-current"
          style={{ left: `${d.left}%`, width: d.size, height: d.size }}
          animate={{ y: ["0vh", "-110vh"], opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: d.duration, delay: d.delay, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  );
}
