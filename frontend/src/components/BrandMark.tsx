export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3" aria-label="SCHPAS — Smart Crop Health and Pest Alert System">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-field-700 text-white shadow-soft">
      <svg width="27" height="27" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M16 27.5V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 18.5c-7.2 0-11-4.2-10.4-10.8 6.6-.6 10.4 3.2 10.4 10.8Z" fill="#DCEBCE" />
        <path d="M16 13.7C16 7.1 19.9 3.6 26.2 4.1c.6 6.2-3.1 9.6-10.2 9.6Z" fill="#A8CD92" />
        <path d="M16 22.8c6.1 0 9.3-3.6 8.8-9.2-5.6-.5-8.8 2.8-8.8 9.2Z" fill="#E9F2E0" />
        <path d="M16 18.5 8.2 10.7M16 13.7l6.4-6.1M16 22.8l6.1-6.1" stroke="#547B43" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    </span>
    {!compact ? <span className="min-w-0"><span className="block text-[15px] font-extrabold tracking-[0.16em] text-ink">SCHPAS</span><span className="mt-0.5 block truncate text-[10px] font-medium text-muted">Cotton crop health</span></span> : null}
  </div>;
}
