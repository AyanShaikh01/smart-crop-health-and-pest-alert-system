import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Bell, Camera, ChevronRight, CircleUserRound, Clock3, LayoutDashboard, LogOut, Menu, Sprout, X } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { useAuth } from '../../context/AuthContext';
import { getAlerts } from '../../api/alerts';

const navigation = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Crops', to: '/crops', icon: Sprout },
  { label: 'Scan Leaf', to: '/scan', icon: Camera },
  { label: 'History', to: '/history', icon: Clock3 },
  { label: 'Alerts', to: '/alerts', icon: Bell },
];

function titleFor(path: string): string {
  if (path.startsWith('/crops/')) return 'Crop details';
  if (path.startsWith('/history/crop/')) return 'Crop history';
  if (path.startsWith('/detection/')) return 'Detection result';
  const exact: Record<string, string> = { '/dashboard': 'Dashboard', '/crops': 'My Crops', '/scan': 'Leaf Analysis', '/history': 'Detection History', '/alerts': 'Alerts', '/profile': 'Profile' };
  return exact[path] ?? 'Field overview';
}

function SidebarContent({ close }: { close?: () => void }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const activeTitle = titleFor(location.pathname);
  const displayName = user?.name ?? user?.email ?? 'Farmer account';
  return <div className="flex h-full flex-col bg-white">
    <div className="flex h-[88px] items-center border-b border-line px-6"><BrandMark /></div>
    <div className="px-4 pt-7"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Field workspace</p>
      <nav className="space-y-1" aria-label="Main navigation">
        {navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} onClick={close} className={({ isActive }) => `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-field-500 ${isActive || (to === '/crops' && location.pathname.startsWith('/crops/')) ? 'bg-field-50 text-field-800' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'}`} aria-current={activeTitle === label ? 'page' : undefined}><Icon size={18} strokeWidth={1.9} aria-hidden="true" /><span>{label}</span>{label === 'Alerts' ? <span className="ml-auto text-xs text-muted"><ChevronRight size={15} /></span> : null}</NavLink>)}
      </nav>
    </div>
    <div className="mt-auto border-t border-line p-4">
      <Link to="/profile" onClick={close} className={`mb-2 flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-slate-50 ${activeTitle === 'Profile' ? 'bg-field-50' : ''}`}><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-field-100 text-field-800"><CircleUserRound size={18} /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold text-ink">{displayName}</span><span className="block text-[10px] text-muted">Farmer account</span></span></Link>
      <button onClick={() => { close?.(); logout(); }} className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-field-500"><LogOut size={17} aria-hidden="true" />Sign out</button>
    </div>
  </div>;
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const drawerRef = useRef<HTMLElement>(null);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
  const openMenuRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const { user } = useAuth();
  const title = useMemo(() => titleFor(location.pathname), [location.pathname]);
  const displayName = user?.name ?? user?.email ?? 'Farmer';

  useEffect(() => {
    let active = true;
    void getAlerts().then((alerts) => { if (active) setUnread(alerts.filter((alert) => !alert.is_read).length); }).catch(() => undefined);
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ unread?: number }>).detail;
      if (typeof detail?.unread === 'number') setUnread(detail.unread);
      else void getAlerts().then((alerts) => setUnread(alerts.filter((alert) => !alert.is_read).length)).catch(() => undefined);
    };
    window.addEventListener('schpas:alerts-updated', onUpdate);
    return () => { active = false; window.removeEventListener('schpas:alerts-updated', onUpdate); };
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const drawer = drawerRef.current;
    closeMenuRef.current?.focus();
    const focusables = () => Array.from(drawer?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); setMenuOpen(false); return; }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) { event.preventDefault(); drawer?.focus(); return; }
      const first = items[0]; const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previousFocus?.focus(); };
  }, [menuOpen]);

  return <div className="min-h-screen bg-earth">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] border-r border-line xl:block"><SidebarContent /></aside>
    {menuOpen ? <div className="fixed inset-0 z-50 xl:hidden" role="presentation"><button className="absolute inset-0 bg-ink/40" aria-label="Close navigation" onClick={() => setMenuOpen(false)} /><aside ref={drawerRef} role="dialog" aria-modal="true" aria-label="Main navigation" tabIndex={-1} className="relative h-full w-[min(86vw,300px)] shadow-2xl focus:outline-none"><button ref={closeMenuRef} onClick={() => setMenuOpen(false)} className="absolute right-3 top-7 z-10 rounded-lg p-2 text-muted hover:bg-slate-100 xl:hidden" aria-label="Close menu"><X size={18} /></button><SidebarContent close={() => setMenuOpen(false)} /></aside></div> : null}
    <div className="min-h-screen xl:pl-[258px]">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur-sm">
        <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3"><button ref={openMenuRef} onClick={() => setMenuOpen(true)} className="rounded-xl p-2 text-ink hover:bg-field-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-field-500 xl:hidden" aria-label="Open navigation"><Menu size={20} /></button><div><h1 className="text-base font-bold text-ink sm:text-lg">{title}</h1><p className="hidden text-xs text-muted sm:block">A clear view of your cotton fields</p></div></div>
          <div className="flex items-center gap-2 sm:gap-4"><Link to="/alerts" aria-label={unread > 0 ? `${unread} unread alerts` : 'Alerts'} className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-field-50 hover:text-field-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-field-500"><Bell size={19} aria-hidden="true" />{unread > 0 ? <span className="absolute right-1 top-1 min-w-[17px] rounded-full bg-red-600 px-1 text-center text-[9px] font-bold leading-[17px] text-white">{unread > 9 ? '9+' : unread}<span className="sr-only">unread alerts</span></span> : null}</Link><span className="hidden h-8 w-px bg-line sm:block" /><span className="hidden max-w-[150px] truncate text-sm font-semibold text-ink sm:block">{displayName}</span><Link to="/profile" className="flex h-9 w-9 items-center justify-center rounded-xl bg-field-100 text-field-800" aria-label="View profile"><CircleUserRound size={18} /></Link></div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10"><Outlet /></main>
      <footer className="border-t border-line px-4 py-5 text-center text-xs text-muted sm:px-7 xl:ml-0">SCHPAS · AI-powered cotton crop health monitoring</footer>
    </div>
  </div>;
}
