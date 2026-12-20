export function Close({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
export function TruckOpen({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
      <path d="M1 15h20M1 9h20M3 9v6M11 9v6M19 9v6M21 15h3l2-5h-5v5M26 10l3 1v4h-3" />
      <circle cx="6" cy="17" r="1.6" /><circle cx="17" cy="17" r="1.6" /><circle cx="26.5" cy="17" r="1.6" />
    </svg>
  );
}
export function TruckBox({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
      <path d="M1 3h20v12H1zM21 15h3l2-5h-5M26 10l3 1v4h-3" />
      <circle cx="6" cy="17" r="1.6" /><circle cx="17" cy="17" r="1.6" /><circle cx="26.5" cy="17" r="1.6" />
    </svg>
  );
}
