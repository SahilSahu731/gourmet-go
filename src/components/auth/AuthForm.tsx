"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";
import { btn, field, link } from "@/lib/ui";

type Mode = "sign-in" | "sign-up";

/** Only allow same-site relative redirects after login. */
function safeNext(next: string | null, fallback: string) {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return fallback;
}

const label = "block px-1 type-subhead font-medium";

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";
  const next = params.get("next");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    const result = isSignUp
      ? await signUp.email({
          email,
          password,
          name: String(form.get("name") ?? "").trim() || email.split("@")[0],
        })
      : await signIn.email({ email, password });

    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Try again.");
      setPending(false);
      return;
    }
    router.push(safeNext(next, isSignUp ? "/onboarding" : "/today"));
    router.refresh();
  }

  const switchHref = `${isSignUp ? "/sign-in" : "/sign-up"}${
    next ? `?next=${encodeURIComponent(next)}` : ""
  }`;

  return (
    <div className="w-full">
      <h1 className="text-center type-title1">
        {isSignUp ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-2 text-center type-callout text-muted-foreground">
        {isSignUp
          ? "Get a personal food plan in about a minute."
          : "Sign in to see today's plan."}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {isSignUp && (
          <div className="space-y-1.5">
            <label htmlFor="name" className={label}>Name</label>
            <input id="name" name="name" autoComplete="name" placeholder="Alex" className={field} />
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="email" className={label}>Email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={field}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className={label}>Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder="At least 8 characters"
            className={field}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 px-4 py-3 type-subhead text-destructive"
          >
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${btn("primary", "lg")} mt-2 w-full`}>
          {pending && <Loader2 className="animate-spin" />}
          {isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center type-subhead text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New here? "}
        <Link
          href={switchHref}
          className={link}
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
