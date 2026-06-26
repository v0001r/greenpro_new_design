export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="shrink-0 border-t border-border-subtle bg-surface px-5 py-3">
      <p className="text-right text-xs text-muted-foreground">
        © {currentYear}{' '}
        <span className="font-semibold text-foreground">GreenPro</span>. All rights reserved.
      </p>
    </footer>
  );
}
