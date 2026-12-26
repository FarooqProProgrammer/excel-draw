import type { ReactNode } from 'react';

export function Status({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[var(--color-neutral)]">
      <h1 className="text-lg font-semibold text-[var(--color-ink)]">{title}</h1>
      {children}
    </main>
  );
}
