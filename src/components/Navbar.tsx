"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ArrowRight, CalendarCheck, CalendarRange, ChefHat, FlaskConical, LogOut, Plus, Refrigerator, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useSession } from "@/lib/auth-client";
import { btn } from "@/lib/ui";
import Logo from "./Logo";
import ShoppingListSheet from "./ShoppingListSheet";

const sections = [
  { name: "Today", short: "Today", href: "/today", icon: CalendarCheck, also: ["/log"] },
  { name: "Week", short: "Week", href: "/week", icon: CalendarRange, also: [] as string[] },
  { name: "Recipes", short: "Recipes", href: "/recipes", icon: ChefHat, also: [] as string[] },
  { name: "Fridge Raid", short: "Fridge", href: "/fridge", icon: Refrigerator, also: [] as string[] },
  { name: "Lab", short: "Lab", href: "/lab", icon: FlaskConical, also: [] as string[] },
  { name: "Progress", short: "Progress", href: "/progress", icon: Activity, also: [] as string[] },
];
/** Phones get five tabs; Progress and Profile live in the account menu and on Today. */
const tabs = sections.filter((s) => s.href !== "/progress");

export default function Navbar({ backdrop = true }: { backdrop?: boolean } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isActive = (s: { href: string; also: string[] }) => under(s.href) || s.also.some(under);
  const initial = session?.user.name?.trim()?.[0] ?? session?.user.email?.[0] ?? "";

  return (
    <>
      {backdrop && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden">
          <div className="absolute inset-0 bg-glow opacity-55" />
          <div className="absolute inset-0 bg-dots opacity-60" />
        </div>
      )}
      <header
        data-navbar
        className={`sticky top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
          scrolled ? "material-bar shadow-[0_1px_0_var(--border)]" : "bg-transparent"
        }`}
      >
        <nav className="mx-auto grid h-(--nav-h) max-w-[1200px] grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          <div>
            <Logo />
          </div>

          <ul className="hidden items-center gap-0.5 lg:flex">
            {sections.map((s) => {
              const active = isActive(s);
              return (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s.name}
                    {active && (
                      <span className="absolute inset-x-4 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-tint to-transparent" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-end gap-1.5">
            <ShoppingListSheet />
            {session ? (
              <>
                <Link href="/log" className={`${btn("inverse", "sm")} max-lg:hidden`}>
                  <Plus strokeWidth={2.5} /> Log meal
                </Link>
                <Link
                  href="/log"
                  aria-label="Log a meal"
                  className={`${btn("primary", "iconSm")} lg:hidden`}
                >
                  <Plus strokeWidth={2.5} />
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Account"
                    className="ml-1 inline-flex size-9 items-center justify-center rounded-full bg-elevated text-sm font-semibold uppercase text-foreground ring-1 ring-inset ring-border transition-colors hover:bg-[#1c1c1c]"
                  >
                    {initial || <UserRound className="size-4" />}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={10}
                    className="w-60 rounded-2xl border-border bg-elevated p-1.5"
                  >
                    <DropdownMenuLabel className="truncate font-normal">
                      <div className="type-subhead font-semibold">{session.user.name}</div>
                      <div className="truncate type-footnote text-muted-foreground">{session.user.email}</div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link href="/progress">
                        <Activity /> Progress
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="rounded-xl">
                      <Link href="/profile">
                        <UserRound /> Profile & goals
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={handleSignOut} className="rounded-xl">
                      <LogOut /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              !isPending && (
                <>
                  <Link
                    href="/sign-in"
                    className="whitespace-nowrap rounded-full px-3 py-2 text-[15px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Log in
                  </Link>
                  <Link href="/sign-up" className={`${btn("inverse", "sm")} max-sm:hidden`}>
                    Sign up <ArrowRight />
                  </Link>
                </>
              )
            )}
          </div>
        </nav>
      </header>

      {/* Tab bar (phones) */}
      <nav
        data-tabbar
        aria-label="Sections"
        className="material-bar fixed inset-x-0 bottom-0 z-50 shadow-[0_-1px_0_var(--border)] lg:hidden"
      >
        <ul className="mx-auto box-content grid h-(--tabbar-h) max-w-md grid-cols-5 pb-[env(safe-area-inset-bottom)]">
          {tabs.map((t) => {
            const active = isActive(t);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                    active ? "text-tint" : "text-muted-foreground"
                  }`}
                >
                  <t.icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.7} />
                  {t.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
