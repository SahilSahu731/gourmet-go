"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { btn } from "@/lib/ui";

export default function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut();
          router.push("/");
          router.refresh();
        })
      }
      className={`${btn("secondary", "md")} text-destructive ${className}`}
    >
      {pending ? <Loader2 className="animate-spin" /> : <LogOut />} Sign out
    </button>
  );
}
