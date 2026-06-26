/** Cancels dashboard `main` padding so summit editor/preview are edge-to-edge. */
export default function SummitFullBleedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-3 -mb-3 -mt-3 flex min-h-0 min-w-0 flex-1 flex-col sm:-mx-6 sm:-mb-6 sm:-mt-6">
      {children}
    </div>
  );
}
