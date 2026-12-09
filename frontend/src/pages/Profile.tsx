import { useAuth } from '../context/AuthContext';
import { Button, Card, PageHeading } from '../components/common/ui';
import { BrandMark } from '../components/BrandMark';
import { formatDate, displayText } from '../utils/display';
import { LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';

export function Profile() {
  const { user, logout } = useAuth();
  const created = typeof user?.created_at === 'string' ? user.created_at : undefined;
  return <>
    <PageHeading eyebrow="Account information" title="Profile" description="Your account details are provided by the SCHPAS backend. Profile editing is not available here." />
    <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
      <Card className="flex flex-col items-start"><BrandMark /><p className="mt-6 max-w-sm text-sm leading-6 text-muted">AI-powered cotton crop health monitoring. Your session and crop information are managed by the connected backend.</p><div className="mt-6 flex items-center gap-2 rounded-xl bg-field-50 px-3 py-2 text-xs font-semibold text-field-800"><ShieldCheck size={15} />Authenticated workspace</div></Card>
      <Card><div className="mb-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">Account details</p><h2 className="mt-1 text-lg font-bold text-ink">Personal information</h2></div><dl className="divide-y divide-line"><div className="flex items-center gap-4 py-4 first:pt-0"><span className="grid h-10 w-10 place-items-center rounded-xl bg-field-50 text-field-700"><UserRound size={18} /></span><div><dt className="text-xs font-semibold text-muted">Name</dt><dd className="mt-1 text-sm font-bold text-ink">{displayText(user?.name)}</dd></div></div><div className="flex items-center gap-4 py-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-field-50 text-field-700"><Mail size={18} /></span><div><dt className="text-xs font-semibold text-muted">Email</dt><dd className="mt-1 break-all text-sm font-bold text-ink">{displayText(user?.email)}</dd></div></div>{created ? <div className="py-4"><dt className="text-xs font-semibold text-muted">Account since</dt><dd className="mt-1 text-sm font-bold text-ink">{formatDate(created, false)}</dd></div> : null}</dl><div className="mt-5 border-t border-line pt-5"><Button variant="secondary" onClick={logout}><LogOut size={16} />Sign out</Button></div></Card>
    </div>
  </>;
}
