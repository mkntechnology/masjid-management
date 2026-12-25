import { useState } from 'react';
import {
  LayoutDashboard, Users, Wallet, Moon, Tv, GraduationCap, Building2,
  Settings, Menu, X, Search, Bell, LogOut, ChevronDown, MoonStar,
  Zap, Plus, ClipboardList, UserPlus,
} from 'lucide-react';
import { Link, useLocation, Redirect } from 'wouter';
import { ToastProvider } from './components/Toast';
import { AuthProvider, useAuth } from './lib/auth';
import { MODULES, type ModuleKey } from './lib/userStore';
import { Ban } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Families from './pages/Families';
import Finance from './pages/Finance';
import PrayerTimes from './pages/PrayerTimes';
import TvDisplay from './pages/TvDisplay';
import StaffPage from './pages/StaffPage';
import Madrasah from './pages/Madrasah';
import AssetsPage from './pages/AssetsPage';
import SettingsPage from './pages/SettingsPage';
import Login from './pages/Login';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router />
      </AuthProvider>
    </ToastProvider>
  );
}

const ADMIN_PATHS = [
  '/dashboard', '/families', '/finance', '/finance/expenses', '/finance/donations',
  '/prayer', '/prayer-times', '/staff', '/madrasah', '/assets', '/settings',
];

function Router() {
  const auth = useAuth();
  const [location] = useLocation();

  if (auth.loading) {
    return <div className="flex h-screen items-center justify-center bg-ivory-50" />;
  }

  if (location === '/tv-display') {
    return auth.canAccess('tv') ? <TvDisplay /> : <AppShell />;
  }

  if (location === '/login') {
    return auth.user || auth.demo ? <Redirect to={auth.homePath()} /> : <Login />;
  }

  const moduleForPath = (path: string) =>
    MODULES.find((m) =>
      m.key === 'finance'
        ? path === '/finance' || path.startsWith('/finance/')
        : m.path === path || (m.key === 'prayer' && path === '/prayer'),
    );

  if (ADMIN_PATHS.includes(location)) {
    if (!auth.user && !auth.demo) return <Redirect to="/login" />;
    const mod = moduleForPath(location);
    if (mod && !auth.canAccess(mod.key)) return <AppShell><AccessDenied /></AppShell>;
    return <AppShell />;
  }

  // '/' and any other path: public prayer display
  return <TvDisplay />;
}

function AccessDenied() {
  const auth = useAuth();
  const [, navigate] = useLocation();
  return (
    <div className="card mx-auto max-w-md p-10 text-center">
      <Ban className="mx-auto mb-3 h-10 w-10 text-red-500" />
      <p className="font-display text-xl font-bold text-slate-800">Access Denied</p>
      <p className="mt-2 text-sm text-slate-500">You do not have permission to view this page.</p>
      <button className="btn-primary mt-6 justify-center" onClick={() => navigate(auth.homePath())}>
        Back to My Home Page
      </button>
    </div>
  );
}

const NAV: { path: string; label: string; icon: typeof LayoutDashboard; key: ModuleKey }[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { path: '/families', label: 'Families', icon: Users, key: 'families' },
  { path: '/finance', label: 'Finance & Donations', icon: Wallet, key: 'finance' },
  { path: '/prayer', label: 'Prayer Times', icon: Moon, key: 'prayer' },
  { path: '/', label: 'TV Display', icon: Tv, key: 'tv' },
  { path: '/staff', label: 'Staff & Payroll', icon: ClipboardList, key: 'staff' },
  { path: '/madrasah', label: 'Madrasah', icon: GraduationCap, key: 'madrasah' },
  { path: '/assets', label: 'Assets & Facilities', icon: Building2, key: 'assets' },
  { path: '/settings', label: 'Settings & Audit', icon: Settings, key: 'settings' },
];

function AppShell({ children }: { children?: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const auth = useAuth();

  const page = (() => {
    switch (location) {
      case '/dashboard': return <Dashboard />;
      case '/families': return <Families />;
      case '/finance': return <Finance />;
      case '/finance/expenses': return <Finance initialTab="expenses" />;
      case '/finance/donations': return <Finance initialTab="donations" />;
      case '/prayer': case '/prayer-times': return <PrayerTimes />;
      case '/staff': return <StaffPage />;
      case '/madrasah': return <Madrasah />;
      case '/assets': return <AssetsPage />;
      case '/settings': return <SettingsPage />;
      default: return <Dashboard />;
    }
  })();

  return (
    <div className="flex h-screen overflow-x-hidden overflow-y-hidden bg-ivory-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-ivory-200 bg-white transition-all duration-300
          lg:static lg:translate-x-0 ${collapsed ? 'lg:w-[72px]' : 'lg:w-64'} w-64
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="relative flex h-16 items-center gap-3 border-b border-ivory-200 bg-white px-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <MoonStar className="h-5 w-5" />
          </div>
          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
            <p className="truncate font-display text-lg font-bold leading-tight text-slate-800">Masjid-e-Noor</p>
            <p className="text-[11px] tracking-wide text-slate-400">Management Suite</p>
          </div>
          <button className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-ivory-100 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.filter(({ key }) => auth.canAccess(key)).map(({ path, label, icon: Icon }) => {
            const active = location === path || (path === '/dashboard' && location === '');
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setSidebarOpen(false)}
                title={collapsed ? label : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors
                  ${active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-ivory-100 hover:text-brand-800'}`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-ivory-200 p-3 lg:block">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-ivory-100"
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
        <main className="mx-auto w-full max-w-[1600px] flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">{children ?? page}</main>
        <Footer />
      </div>
    </div>
  );
}

interface NotificationItem {
  id: number;
  text: string;
  time: string;
  read: boolean;
}

const NOTIFICATIONS: NotificationItem[] = [
  { id: 1, text: 'Monthly Chanda pending for 14 families — December dues still unpaid.', time: 'Today, 9:15 AM', read: false },
  { id: 2, text: 'Zakat donation of ₹12,000 received from Alhaj M. Abdul Rahman.', time: 'Yesterday, 6:40 PM', read: false },
  { id: 3, text: 'Jumu\'ah jamath today at 1:00 PM — khutbah starts 12:50 PM.', time: 'Today, 7:00 AM', read: false },
  { id: 4, text: 'Maintenance due: "Water Motor 1HP" marked Needs Repair.', time: '2 days ago', read: false },
  { id: 5, text: 'Hall booking confirmed: Walima Reception - Sait Family on 21 Dec.', time: '3 days ago', read: true },
  { id: 6, text: 'Construction fund donation of ₹26,000 received from U. Sulaiman Sait.', time: '1 week ago', read: true },
];

const QUICK_ACTIONS = [
  { label: 'Add Donation', icon: Plus, path: '/finance/donations' },
  { label: 'Register Family', icon: UserPlus, path: '/families' },
  { label: 'Record Expense', icon: Wallet, path: '/finance/expenses' },
  { label: 'Open TV Display', icon: Tv, path: '/tv-display' },
];

function Header({ onMenu }: { onMenu: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const auth = useAuth();
  const displayName = auth.sessionUser?.name ?? 'Committee Admin';
  const displayRole = auth.sessionUser?.roleLabel ?? auth.role;
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const [, navigate] = useLocation();

  async function handleSignOut() {
    try {
      await auth.signOut();
    } finally {
      navigate('/');
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  function go(path: string) {
    setQuickOpen(false);
    setBellOpen(false);
    navigate(path);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-ivory-200 bg-white/90 px-3 backdrop-blur sm:gap-3 sm:px-6 no-print">
      <button className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-ivory-100 lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder="Search families, donations, receipts..."
          className="w-full rounded-lg border border-ivory-200 bg-ivory-50 py-2 pl-9 pr-3 text-sm focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/20"
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Quick Actions */}
        <div className="relative hidden md:block">
          <button
            onClick={() => setQuickOpen((o) => !o)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              quickOpen ? 'bg-brand-800 text-white' : 'bg-brand-700 text-white hover:bg-brand-800'
            }`}
          >
            <Zap className="h-4 w-4" /> Quick Actions
          </button>
          {quickOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setQuickOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-ivory-200 bg-white py-1.5 shadow-lg">
                {QUICK_ACTIONS.map(({ label, icon: Icon, path }) => (
                  <button
                    key={label}
                    onClick={() => go(path)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-600 transition-colors hover:bg-ivory-100 hover:text-brand-800"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Notification bell */}
        <div className="relative">
          <button
            onClick={() => setBellOpen((o) => !o)}
            className={`relative rounded-lg p-2 transition-colors ${bellOpen ? 'bg-ivory-100' : 'hover:bg-ivory-100'}`}
            aria-label="Notifications"
          >
            <Bell className={`h-5 w-5 ${bellOpen ? 'text-brand-700' : 'text-slate-500'}`} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>
          {bellOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-xl border border-ivory-200 bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                  <p className="text-sm font-semibold text-slate-700">
                    Notifications
                    {unreadCount > 0 && (
                      <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                        {unreadCount} new
                      </span>
                    )}
                  </p>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => setNotifications((list) => list.map((n) => ({ ...n, read: true })))}
                      className="text-xs font-medium text-brand-700 hover:text-brand-800"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`flex gap-3 px-4 py-3 ${n.read ? '' : 'bg-brand-50/50'}`}
                    >
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-slate-200' : 'bg-brand-600'}`} />
                      <div className="min-w-0">
                        <p className={`text-sm leading-snug ${n.read ? 'text-slate-500' : 'font-medium text-slate-800'}`}>
                          {n.text}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">{n.time}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-ivory-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {initials || 'SA'}
            </div>
            <div className="hidden text-left md:block">
              <p className="text-sm font-semibold leading-tight text-slate-700">{displayName}</p>
              <p className="text-xs leading-tight text-slate-400">{displayRole}</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" />
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-ivory-200 bg-white py-1.5 shadow-lg">
                <div className="border-b border-slate-100 px-4 py-2">
                  <p className="text-sm font-semibold text-slate-700">{displayName}</p>
                  <p className="text-xs text-slate-400">{auth.sessionUser?.email ?? 'admin@masjidenoor.org'}</p>
                </div>
                {auth.isSuperAdmin && (
                  <button className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-ivory-100">
                    <Plus className="h-4 w-4" /> Switch Role
                  </button>
                )}
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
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
    <footer className="border-t border-ivory-200 bg-white px-4 py-3 text-center no-print">
      <p className="text-xs leading-relaxed text-slate-400">
        Powered by <span className="whitespace-nowrap font-semibold text-slate-600">ZUBKAS TECHNOLOGY PRIVATE LIMITED</span>
      </p>
    </footer>
  );
}
