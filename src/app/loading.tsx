export default function Loading() {
  return (
    <div role="status" className="flex flex-col items-center justify-center py-20">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-blue-700" />
      <p className="mt-4 text-sm text-slate-500">Chargement...</p>
    </div>
  );
}
