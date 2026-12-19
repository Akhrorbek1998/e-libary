import { useEffect } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";

// Profil rasmini butun ekranda katta ko'rsatadi
export default function AvatarViewer({ src, onClose }: { src: string; onClose: () => void }) {
  // Esc tugmasi bilan yopiladi
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        aria-label="Yopish"
        className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"
        onClick={onClose}
      >
        <X size={22} />
      </button>
      <motion.img
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        src={src}
        alt="Profil rasmi"
        className="max-h-[85vh] max-w-[92vw] rounded-3xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </motion.div>
  );
}
