"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export default function MatchRefresh({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const interval = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(interval);
  }, [router]);

  return <>{children}</>;
}
