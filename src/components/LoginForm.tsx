"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ nextPath = "/" }: { nextPath?: string }) {
  const router = useRouter();
  const safeNext = nextPath.startsWith("/") ? nextPath : "/";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        router.push(safeNext);
        router.refresh();
      } else {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() || undefined },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          },
        });
        if (err) throw err;
        setMessage(
          "Account created! Check your email for a confirmation link (or sign in directly if email confirmation is disabled)."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    setError(null);
    setMessage(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address above first, then click Forgot password.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/account`,
        }
      );
      if (err) throw err;
      setMessage(
        "Password reset link sent! Check your inbox to choose a new password."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send reset email"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (err) throw err;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      {/* Mode toggle */}
      <div className="grid grid-cols-2 rounded-lg bg-[var(--wp-color-canvas)] p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setMessage(null);
          }}
          className={`rounded-md py-2 transition-colors ${
            mode === "signin"
              ? "bg-white text-[var(--wp-color-ink)] shadow-sm"
              : "text-[var(--wp-color-slate)]"
          }`}
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setMessage(null);
          }}
          className={`rounded-md py-2 transition-colors ${
            mode === "signup"
              ? "bg-white text-[var(--wp-color-ink)] shadow-sm"
              : "text-[var(--wp-color-slate)]"
          }`}
        >
          Create account
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[var(--wp-color-error)]/30 bg-[var(--wp-color-vermilion-mist)]/60 p-3 text-xs text-[var(--wp-color-error)]"
        >
          {error}
        </div>
      ) : null}

      {message ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-lg border border-[var(--wp-color-jade)]/30 bg-[var(--wp-color-jade-mist)]/60 p-3 text-xs text-[var(--wp-color-jade-deep)]"
        >
          {message}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === "signup" ? (
          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-semibold text-[var(--wp-color-ink)]"
            >
              Full name
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Tan Wei Ming"
              required
              className="mt-1.5 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
            />
          </div>
        ) : null}

        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="athlete@example.sg"
            required
            className="mt-1.5 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[var(--wp-color-ink)]"
            >
              Password
            </label>
            {mode === "signin" ? (
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={loading}
                className="text-xs font-medium text-[var(--wp-color-jade)] hover:underline disabled:opacity-60"
              >
                Forgot password?
              </button>
            ) : null}
          </div>
          <input
            id="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            minLength={6}
            required
            className="mt-1.5 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-10 w-full rounded-lg bg-[var(--wp-color-vermilion)] text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
        >
          {loading
            ? "Please wait…"
            : mode === "signin"
              ? "Log in with Email"
              : "Create account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-[var(--wp-color-slate)]">
        <span className="h-px flex-1 bg-[var(--wp-color-veil)]" />
        <span>or</span>
        <span className="h-px flex-1 bg-[var(--wp-color-veil)]" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--wp-color-veil)] bg-white text-sm font-semibold text-[var(--wp-color-ink)] transition-colors hover:bg-[var(--wp-color-canvas)] disabled:opacity-60"
      >
        Continue with Google
      </button>
    </div>
  );
}
