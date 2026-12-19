import { Tv, Users, Wallet, Moon, ClipboardList, GraduationCap, Building2, Settings, Hammer } from 'lucide-react';

const ICONS: Record<string, typeof Tv> = {
  families: Users,
  finance: Wallet,
  prayer: Moon,
  tv: Tv,
  staff: ClipboardList,
  madrasah: GraduationCap,
  assets: Building2,
  settings: Settings,
};

export default function Placeholder({ title, desc, icon }: { title: string; desc: string; icon: string }) {
  const Icon = ICONS[icon] ?? Hammer;
  return (
    <div className="card flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 rounded-2xl bg-brand-50 p-5 text-brand-700">
        <Icon className="h-10 w-10" />
      </div>
      <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{desc}</p>
      <span className="mt-4 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
        Coming in the next build step
      </span>
    </div>
  );
}
