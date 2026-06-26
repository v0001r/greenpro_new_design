/**
 * Shared decorative layer for green gradient page banners.
 */
export const BANNER_GOLD = '#e8b84a';
export const BANNER_GOLD_DARK = '#d4a843';
export const BANNER_GOLD_TEXT = '#1a1408';

export function BannerDecorations() {
  const gold = BANNER_GOLD;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg" aria-hidden>
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/[0.06]" />
      <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-white/[0.03]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,oklch(1_0_0/7%),transparent_55%)]" />
      <div
        className="absolute right-[6%] top-[-14%] h-[138%] w-32 -skew-x-12 lg:right-[4%]"
        style={{
          background: `linear-gradient(180deg, ${gold}48 0%, ${gold}32 38%, ${gold}18 68%, ${gold}08 88%, transparent 100%)`,
        }}
      />
      <div
        className="absolute -right-8 top-[-10%] h-[126%] w-20 -skew-x-12"
        style={{
          background: `linear-gradient(180deg, ${gold}34 0%, ${gold}20 55%, transparent 100%)`,
        }}
      />
    </div>
  );
}

export function BannerStatDiagonalAccent() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg" aria-hidden>
      <div
        className="absolute -right-1 top-[-12%] h-[128%] w-9 -skew-x-12"
        style={{
          background:
            'linear-gradient(180deg, oklch(1 0 0 / 14%) 0%, oklch(1 0 0 / 6%) 45%, transparent 100%)',
        }}
      />
    </div>
  );
}
