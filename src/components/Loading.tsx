export function Loading() {
  return (
    <div className="space-y-3 pt-6" aria-busy="true" aria-label="Carregando">
      {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />)}
    </div>
  );
}
