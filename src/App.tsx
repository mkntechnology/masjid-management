import { useState, createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import {
  LayoutDashboard, Users, Wallet, Moon, Tv, GraduationCap, Building2,
  Settings, Menu, X, Search, Bell, LogOut, ChevronDown, MoonStar,
  Zap, Plus, ClipboardList,
} from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { ToastProvider } from './components/Toast';
import Dashboard from './pages/Dashboard';
import Placeholder from './pages/Placeholder';
import type { UserRole } from './lib/types';

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

// Signed-in role for the demo; Supabase Auth replaces this in a later phase.
const RoleContext = createContext<UserRole>('Super Admin');
export const useRole = () => useContext(RoleContext);

const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/families', label: 'Families', icon: Users },
  { path: '/finance', label: 'Finance & Donations', icon: Wallet },
  { path: '/prayer', label: 'Prayer Times', icon: Moon },
  { path: '/tv-display', label: 'TV Display', icon: Tv },
  { path: '/staff', label: 'Staff & Payroll', icon: ClipboardList },
  { path: '/madrasah', label: 'Madrasah', icon: GraduationCap },
  { path: '/assets', label: 'Assets & Facilities', icon: Building2 },
  { path: '/settings', label: 'Settings & Audit', icon: Settings },
];

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();

  const page = (() => {
    switch (location) {
      case '/': return <Dashboard />;
      case '/families': return <Placeholder title="Family Registry" desc="Jamath family database, member profiles, and Pirivu dues tracking." icon="families" />;
      case '/finance': return <Placeholder title="Finance & Donations" desc="Fund-tagged donations, expenses, dues, and reports." icon="finance" />;
      case '/prayer': return <Placeholder title="Prayer Times" desc="Manage daily waqt timings, Ramadan and Eid schedules." icon="prayer" />;
      case '/tv-display': return <Placeholder title="TV Display" desc="Full-screen digital signage for the masjid smart TV." icon="tv" />;
      case '/staff': return <Placeholder title="Staff & Payroll" desc="Staff profiles, attendance, and salary payments." icon="staff" />;
      case '/madrasah': return <Placeholder title="Madrasah" desc="Student admissions, batches, attendance, and fees." icon="madrasah" />;
      case '/assets': return <Placeholder title="Assets & Facilities" desc="Hall bookings, maintenance logs, and Waqf rentals." icon="assets" />;
      case '/settings': return <Placeholder title="Settings & Audit Logs" desc="Masjid profile and the committee audit trail." icon="settings" />;
      default: return <Dashboard />;
    }
  })();

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-300
          lg:static lg:translate-x-0 ${collapsed ? 'lg:w-[72px]' : 'lg:w-64'} w-64
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white">
            <MoonStar className="h-5 w-5" />
          </div>
          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
            <p className="truncate font-bold text-slate-800">Masjid-e-Noor</p>
            <p className="text-xs text-slate-400">Management Suite</p>
          </div>
          <button className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map(({ path, label, icon: Icon }) => {
            const active = location === path || (path === '/' && location === '');
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setSidebarOpen(false)}
                title={collapsed ? label : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors
                  ${active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'}`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-slate-200 p-3 lg:block">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
          >
            <Menu className="h-4 w-4" />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{page}</main>
        <Footer />
      </div>
    </div>
  );
}

function Header({ onMenu }: { onMenu: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const role = useRole();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
      <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={onMenu}>
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative hidden max-w-md flex-1 sm:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder="Search families, donations, receipts..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/20"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="hidden items-center gap-2 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800 sm:inline-flex">
          <Zap className="h-4 w-4" /> Quick Actions
        </button>
        <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-600" />
        </button>

        <div className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              SA
            </div>
            <div className="hidden text-left md:block">
              <p className="text-sm font-semibold leading-tight text-slate-700">Committee Admin</p>
              <p className="text-xs leading-tight text-slate-400">{role}</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" />
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                <div className="border-b border-slate-100 px-4 py-2">
                  <p className="text-sm font-semibold text-slate-700">Committee Admin</p>
                  <p className="text-xs text-slate-400">admin@masjidenoor.org</p>
                </div>
                <button className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
                  <Plus className="h-4 w-4" /> Switch Role
                </button>
                <button className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-3 text-center no-print">
      <p className="text-xs text-slate-400">
        Powered by <span className="font-semibold text-slate-600">ZUBKAS TECHNOLOGY PRIVATE LIMITED</span>
      </p>
    </footer>
  );
}
