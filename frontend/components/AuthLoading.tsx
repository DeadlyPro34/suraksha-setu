export function AuthLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600"
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700 motion-reduce:animate-none"
      />
      <span>Signing you in...</span>
    </main>
  );
}
