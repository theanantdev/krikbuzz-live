import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";
import Image from "next/image";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-5 sm:px-6">
        <Link
          href="/"
          aria-label="Back to homepage"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 transition hover:bg-slate-100 dark:border-zinc-800 dark:hover:bg-zinc-800"
        >
          <IconArrowLeft size={20} stroke={1.8} />
        </Link>

        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">KrikBuzz</h1>

          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">International cricket</p>
        </div>

        <Image
          src="/icon.svg"
          alt="Cricket Ball"
          width={26}
          height={26}
          className="h-6 w-6 text-teal-600 dark:text-teal-400"
        />
      </div>
    </header>
  );
}
