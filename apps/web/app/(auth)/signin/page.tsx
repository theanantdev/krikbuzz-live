// app/login/page.tsx

import { Suspense } from "react";
import AuthForm from "@/components/auth/auth-form";

type AuthPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function SignInForm({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return <AuthForm mode="login" redirectTo={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white dark:bg-slate-950" />}>
      <SignInForm searchParams={props.searchParams} />
    </Suspense>
  );
}
