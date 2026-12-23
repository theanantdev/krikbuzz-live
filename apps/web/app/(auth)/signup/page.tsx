import { Suspense } from "react";
import AuthForm from "@/components/auth/auth-form";

type AuthPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function SignUpForm({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return <AuthForm mode="register" redirectTo={typeof next === "string" ? next : undefined} />;
}

export default function RegisterPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white dark:bg-slate-950" />}>
      <SignUpForm searchParams={props.searchParams} />
    </Suspense>
  );
}
