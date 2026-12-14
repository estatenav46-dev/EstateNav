// The EstateNav wordmark exactly as drawn in the brand artwork (three-bar E, arrow N), from
// public/brand/estatenav-wordmark.png. The artwork is used as a mask, so it takes the text colour
// around it: brand green on light backgrounds, white on dark ones. "EstateNav" stays as text for
// screen readers and search engines.
export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-block ${className}`}>
      <span aria-hidden="true" className="brand-wordmark block h-full w-full" />
      <span className="sr-only">EstateNav</span>
    </span>
  );
}
