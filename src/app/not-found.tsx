import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";

// The root not-found boundary sits above the route group layouts, so it brings
// its own nav and footer.
export default function NotFound() {
  return (
    <AppShell>
      <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center gap-4 px-6 py-20 text-center desktop-layout:pt-32">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--color-text-muted)]">
          404
        </p>
        <h1 className="font-mono text-2xl font-bold text-[var(--color-text-primary)]">
          Page not found
        </h1>
        <Link
          href="/explore"
          className="font-mono text-xs text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-accent)]"
        >
          Explore the map →
        </Link>
      </main>
    </AppShell>
  );
}
