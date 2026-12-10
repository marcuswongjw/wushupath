import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-5xl font-extrabold text-[var(--wp-color-vermilion)]">404</p>
      <h1 className="mt-3 text-xl font-bold text-[var(--wp-color-ink)]">This page isn&apos;t in the prototype yet</h1>
      <p className="mt-2 text-sm text-[var(--wp-color-slate)]">Calendar, scoring guide, login and workspaces come next.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-[var(--wp-color-vermilion)] px-5 py-2.5 text-sm font-semibold text-white">Back to home</Link>
    </div>
  );
}
