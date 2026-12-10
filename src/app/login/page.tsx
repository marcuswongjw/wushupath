import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata = {
  title: "Log in or sign up — WushuPath",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-7 shadow-[var(--wp-shadow-md)]">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
          Account · 登录
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
          Log in or sign up
        </h1>
        <p className="mt-1.5 text-sm text-[var(--wp-color-slate)]">
          Claim your athlete profile, track Nandu &amp; routine progress, or
          access parent and coach workspaces.
        </p>

        <LoginForm nextPath={next || "/"} />

        <p className="mt-6 text-center text-xs text-[var(--wp-color-slate)]">
          Just browsing results?{" "}
          <Link
            href="/competitions"
            className="font-semibold text-[var(--wp-color-jade)] underline"
          >
            No account needed
          </Link>
        </p>
      </div>
    </div>
  );
}
