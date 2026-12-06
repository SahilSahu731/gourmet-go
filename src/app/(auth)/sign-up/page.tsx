import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth/AuthForm";
import { getSession } from "@/lib/session";

export const metadata = { title: "Create account · GourmetGo" };

export default async function Page() {
  if (await getSession()) redirect("/today");
  return (
    <Suspense>
      <AuthForm mode="sign-up" />
    </Suspense>
  );
}
