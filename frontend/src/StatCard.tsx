import type { LucideIcon } from "lucide-react";

// Statistika kartasi: ikon va raqam bir qatorda, yozuv pastda
export default function StatCard({ label, value, Icon, color, className = "" }: {
  label: string;
  value: number;
  Icon: LucideIcon;
  color: string; // masalan, "from-indigo-500 to-violet-500"
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white p-4 shadow-md ${className}`}>
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${color}`} />
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${color}`}>
          <Icon size={20} />
        </span>
        <p className={`bg-gradient-to-r bg-clip-text text-3xl font-extrabold text-transparent ${color}`}>{value}</p>
      </div>
      <p className="mt-3 text-xs leading-tight font-medium text-slate-500 sm:text-sm">{label}</p>
    </div>
  );
}
