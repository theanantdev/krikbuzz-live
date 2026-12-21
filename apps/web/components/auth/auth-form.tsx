"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  IconMail,
  IconLock,
  IconUser,
  IconEye,
  IconEyeOff,
  IconArrowRight,
  IconStack2,
} from "@tabler/icons-react";
import Image from "next/image";
type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";

  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Connect your authentication API here.
    setMessage("Authentication API not connected.");
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500";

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
          <Link href="/signin" className="flex items-center gap-2 text-xl font-bold lg:hidden">
            <Image src="/icon.svg" alt="Forma Logo" width={32} height={32} className="h-8 w-8" />
            Krikbuzz.
          </Link>

          <Link
            href={isRegister ? "/signin" : "/signup"}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center px-4 py-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                <IconLock size={28} stroke={1.8} />
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
                {isRegister ? "Create your account" : "Welcome back."}
              </h1>

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isRegister
                  ? "Enter your details to get started."
                  : "Enter your credentials to access your account."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {isRegister && (
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Full name
                  </label>

                  <div className="relative">
                    <IconUser
                      size={20}
                      stroke={1.8}
                      className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                    />

                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="John Doe"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Email address
                </label>

                <div className="relative">
                  <IconMail
                    size={20}
                    stroke={1.8}
                    className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>

                <div className="relative">
                  <IconLock
                    size={20}
                    stroke={1.8}
                    className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    placeholder="Enter your password"
                    required
                    minLength={isRegister ? 8 : undefined}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`${inputClass} pr-12!`}
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-slate-400 transition hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <IconEyeOff size={20} stroke={1.8} />
                    ) : (
                      <IconEye size={20} stroke={1.8} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-700 active:scale-[0.98] dark:bg-emerald-500 dark:hover:bg-emerald-400"
              >
                {isRegister ? "Create account" : "Sign in"}
                <IconArrowRight size={20} stroke={1.8} />
              </button>

              {message && (
                <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
                  {message}
                </p>
              )}
            </form>

            <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
              <Link
                href={isRegister ? "/signin" : "/signup"}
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
