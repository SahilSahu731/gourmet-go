import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(249,115,22,0.15),transparent_60%)]" />
      <Link href="/" className="relative mb-10 flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-orange-400 to-orange-600">
          <UtensilsCrossed className="h-6 w-6 text-white" />
        </span>
        <span className="text-xl font-bold text-white">
          Gourmet<span className="text-orange-500">Go</span>
        </span>
      </Link>
      <div className="relative w-full flex justify-center">{children}</div>
    </main>
  );
}
