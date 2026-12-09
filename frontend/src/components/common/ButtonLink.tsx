import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function ButtonLink({ to, children, variant = 'primary', className = '', ...props }: LinkProps & { children: ReactNode; variant?: Variant; className?: string }) {
  const variants: Record<Variant, string> = {
    primary: 'bg-field-700 text-white hover:bg-field-800 shadow-sm',
    secondary: 'bg-white text-field-800 border border-line hover:bg-field-50',
    ghost: 'text-ink hover:bg-field-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  return <Link to={to} {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-field-500 focus-visible:ring-offset-2 ${variants[variant]} ${className}`}>{children}</Link>;
}
