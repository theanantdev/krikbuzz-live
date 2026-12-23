"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  IconUser,
  IconMail,
  IconLock,
  IconArrowRight,
  IconLoader2,
  IconAlertCircle,
} from "@tabler/icons-react";
import Image from "next/image";
import AuthInput from "./auth-input";
import { loginAction, registerAction } from "@/actions/auth";
import type { AuthState } from "@krikbuzz/shared";

interface AuthFormProps {
  mode: "login" | "register";
  redirectTo?: string;
}

const initialState: AuthState = {
  success: false,
  message: "",
};

export default function AuthForm({ mode, redirectTo }: AuthFormProps) {
  const isRegister = mode === "register";
  const authHref = (path: "/signin" | "/signup") =>
    redirectTo ? `${path}?next=${encodeURIComponent(redirectTo)}` : path;

  const [state, formAction, isPending] = useActionState(
    isRegister ? registerAction : loginAction,
    initialState,
  );

  return (
    <main className="min-h-dvh bg-white p-4 dark:bg-slate-950 lg:grid lg:grid-cols-2 lg:gap-4">
      <aside className="relative hidden overflow-hidden rounded-3xl bg-emerald-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 top-10 size-96 rounded-full bg-emerald-500/40 blur-[120px]" />
        <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-violet-600/40 blur-[100px]" />

        <div className="relative flex items-center gap-3 text-2xl font-bold">
          <Image src="/icon.svg" alt="Forma Logo" width={32} height={32} className="h-8 w-8" />
          Krikbuzz.
        </div>

        <div className="relative flex flex-1 items-center justify-center">
          <Image
            src="/delivery.svg"
            alt="Illustration"
            width={400}
            height={400}
            className="h-auto w-full max-w-sm"
          />
        </div>

        <h2 className="relative text-5xl leading-tight font-semibold tracking-tight">
          Your next live cricket experience <span className="text-emerald-400">starts here.</span>
        </h2>
      </aside>

      <section className="flex min-h-[calc(100dvh-32px)] flex-col">
        <header className="flex items-center justify-between p-4 lg:justify-end">
          <Link
            href={authHref("/signin")}
            className="flex items-center gap-2 text-xl font-bold lg:hidden"
          >
            <Image src="/icon.svg" alt="Forma Logo" width={32} height={32} className="h-8 w-8" />
            Krikbuzz.
          </Link>

          <Link
            href={authHref(isRegister ? "/signin" : "/signup")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </header>

        <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-10">
            <div className="mb-8">
              <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                <IconLock size={28} stroke={1.8} />
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {isRegister ? "Create your account" : "Welcome back."}
              </h1>

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isRegister
                  ? "Join Krikbuzz and never miss a moment."
                  : "Sign in to your Krikbuzz account."}
              </p>
            </div>

            {state.message && !state.success && (
              <div
                role="alert"
                className="mb-5 flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
              >
                <IconAlertCircle size={20} className="shrink-0" />
                {state.message}
              </div>
            )}

            <form action={formAction} className="space-y-5">
              <input type="hidden" name="next" value={redirectTo ?? ""} />
              {isRegister && (
                <AuthInput
                  name="name"
                  label="Full name"
                  placeholder="John Doe"
                  icon={IconUser}
                  autoComplete="name"
                  error={state.errors?.name}
                  disabled={isPending}
                />
              )}

              <AuthInput
                name="email"
                label="Email address"
                type="email"
                placeholder="you@example.com"
                icon={IconMail}
                autoComplete="email"
                error={state.errors?.email}
                disabled={isPending}
              />

              <AuthInput
                name="password"
                label="Password"
                type="password"
                placeholder="Enter your password"
                icon={IconLock}
                autoComplete={isRegister ? "new-password" : "current-password"}
                error={state.errors?.password}
                disabled={isPending}
              />

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending ? (
                  <>
                    <IconLoader2 size={20} className="animate-spin" />
                    {isRegister ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    {isRegister ? "Create account" : "Sign in"}
                    <IconArrowRight size={20} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
              <Link
                href={authHref(isRegister ? "/signin" : "/signup")}
                className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {isRegister ? "Sign in" : "Sign up"}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
