import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  FileText,
  Images,
  MessageSquareQuote,
  AppWindow,
  Mail,
  Megaphone,
  Gift,
  Layers,
  TicketPercent,
  BadgeDollarSign,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Lock,
  Loader2,
} from 'lucide-react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { cx } from './ui';
import OverviewPanel from './Overview';
import CatalogModule from './CatalogModule';
import BlogPanel from './BlogPanel';
import MediaLibrary from './MediaLibrary';
import PagesManager from './PagesManager';
import TestimonialsManager from './TestimonialsManager';
import PopupMaker from './PopupMaker';
import EmailBuilder from './EmailBuilder';
import MarketingModule from './MarketingModule';
import BogoManager from './BogoManager';
import ComboBuilder from './ComboBuilder';
import GiveawayManager from './GiveawayManager';
import AffiliatesManager from './AffiliatesManager';
import AnalyticsModule from './AnalyticsModule';
import SettingsModule from './SettingsModule';

interface AdminUser {
  email: string;
  label: string;
}

interface ModuleDef {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
  render: (navigate: (id: string) => void) => React.ReactNode;
}

const MODULES: ModuleDef[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Main', render: (navigate) => <OverviewPanel onNavigate={navigate} /> },
  { id: 'products', label: 'Products', icon: Package, group: 'Catalog', render: () => <CatalogModule view="products" /> },
  { id: 'orders', label: 'Orders', icon: ShoppingCart, group: 'Catalog', render: () => <CatalogModule view="orders" /> },
  { id: 'customers', label: 'Customers', icon: Users, group: 'Catalog', render: () => <CatalogModule view="customers" /> },
  { id: 'pages', label: 'Pages', icon: FileText, group: 'Content', render: () => <PagesManager /> },
  { id: 'blog', label: 'Blog', icon: FileText, group: 'Content', render: () => <BlogPanel /> },
  { id: 'media', label: 'Media Library', icon: Images, group: 'Content', render: () => <MediaLibrary /> },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, group: 'Content', render: () => <TestimonialsManager /> },
  { id: 'popups', label: 'Popup Maker', icon: AppWindow, group: 'Content', render: () => <PopupMaker /> },
  { id: 'emails', label: 'Email Builder', icon: Mail, group: 'Content', render: () => <EmailBuilder /> },
  { id: 'marketing', label: 'Marketing', icon: Megaphone, group: 'Marketing', render: () => <MarketingModule /> },
  { id: 'bogo', label: 'BOGO Offers', icon: TicketPercent, group: 'Marketing', render: () => <BogoManager /> },
  { id: 'combos', label: 'Combo Offers', icon: Layers, group: 'Marketing', render: () => <ComboBuilder /> },
  { id: 'giveaways', label: 'Giveaways', icon: Gift, group: 'Marketing', render: () => <GiveawayManager /> },
  { id: 'affiliates', label: 'Affiliates', icon: BadgeDollarSign, group: 'Growth', render: () => <AffiliatesManager /> },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Growth', render: () => <AnalyticsModule /> },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'System', render: () => <SettingsModule /> },
];

const GROUP_ORDER = ['Main', 'Catalog', 'Content', 'Marketing', 'Growth', 'System'];

export default function AdminApp({ onExit }: { onExit: () => void }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [activeId, setActiveId] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Restore an existing admin session on refresh.
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      try {
        const token = await user.getIdTokenResult();
        if (token.claims.admin === true) {
          setAdmin({ email: user.email || '', label: 'Administrator' });
        }
      } catch (error) {
        console.warn('Could not restore admin session', error);
      }
    });
  }, []);

  if (!admin) {
    return <AdminLogin onAuthed={setAdmin} onExit={onExit} />;
  }

  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0];

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      /* demo mode has no auth session */
    }
    setAdmin(null);
    onExit();
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-zinc-900 flex">
      {/* Sidebar */}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0A0A0A] text-white transition-transform lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <div>
            <div className="text-lg font-semibold tracking-tight text-[#D4AF37]">PROFUSE</div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">Content Studio</div>
          </div>
          <button className="lg:hidden text-zinc-400" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {GROUP_ORDER.map((group) => {
            const modules = MODULES.filter((m) => m.group === group);
            if (!modules.length) return null;
            return (
              <div key={group} className="mb-4">
                <div className="px-3 pb-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {modules.map((module) => {
                    const Icon = module.icon;
                    const isActive = module.id === activeId;
                    return (
                      <button
                        key={module.id}
                        onClick={() => {
                          setActiveId(module.id);
                          setSidebarOpen(false);
                        }}
                        className={cx(
                          'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
                          isActive
                            ? 'bg-[#D4AF37] text-black'
                            : 'text-zinc-400 hover:bg-white/5 hover:text-white',
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {module.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D4AF37]/15 text-xs font-bold text-[#D4AF37]">
              {admin.email.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold">{admin.label}</div>
              <div className="truncate text-[10px] text-zinc-500">{admin.email}</div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button className="lg:hidden text-zinc-600" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-400">Profuse Beauty · CMS</div>
              <h1 className="text-lg font-semibold leading-tight">{active.label}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-md border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:border-[#D4AF37] hover:text-[#8a6d0b] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View store
            </a>
            <a
              href="/admin"
              className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-semibold text-[#D4AF37]"
            >
              /admin
            </a>
          </div>
        </header>

        {admin.email === 'demo@localhost' && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-amber-800 sm:px-6">
            Demo workspace: the UI is live, but Firestore reads and writes need an admin Firebase account (or the
            emulators). Sign in with a real admin account to manage data.
          </div>
        )}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{active.render(setActiveId)}</main>
      </div>
    </div>
  );
}

function AdminLogin({
  onAuthed,
  onExit,
}: {
  onAuthed: (user: AdminUser) => void;
  onExit: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const token = await credential.user.getIdTokenResult();
      if (token.claims.admin !== true) {
        await signOut(auth);
        setError('This account is not an administrator. Ask an owner to grant the admin claim.');
        return;
      }
      onAuthed({ email: credential.user.email || email, label: 'Administrator' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not sign in.';
      setError(message.replace('Firebase: ', ''));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-2xl font-semibold tracking-tight text-[#D4AF37]">PROFUSE BEAUTY</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.3em] text-zinc-500">Content Studio</div>
        </div>
        <form onSubmit={submit} className="rounded-lg border border-white/10 bg-[#111111] p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-white">
            <Lock className="h-4 w-4 text-[#D4AF37]" /> Admin sign in
          </div>
          <label className="mb-3 block">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              placeholder="you@profusebeauty.co.za"
            />
          </label>
          <label className="mb-4 block">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              placeholder="••••••••"
            />
          </label>
          {error && <p className="mb-3 text-xs text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] py-2.5 text-sm font-bold text-black hover:bg-[#e2c45c] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
          </button>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => onAuthed({ email: 'demo@localhost', label: 'Demo admin' })}
              className="mt-3 w-full rounded-md border border-white/10 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Open demo workspace (dev only)
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="mt-3 w-full text-center text-xs text-zinc-500 hover:text-zinc-300"
          >
            Back to store
          </button>
        </form>
        <p className="mt-4 text-center text-[10px] leading-relaxed text-zinc-600">
          Admin access requires a Firebase account with the <code>admin</code> custom claim.
        </p>
      </div>
    </div>
  );
}
