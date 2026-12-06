"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  ChefHat,
  Compass,
  LogOut,
  Menu,
  Plus,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useSession } from "@/lib/auth-client";
import ShoppingListSheet from "./ShoppingListSheet";

const navLinks = [
  { name: "Today", href: "/today", icon: CalendarCheck },
  { name: "Recipes", href: "/recipes", icon: ChefHat },
  { name: "Explore", href: "/explore", icon: Compass },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-black/70 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex h-20 items-center justify-between px-4">
        <Link href="/" className="group flex items-center gap-2">
          <motion.div
            whileHover={{ rotate: 180 }}
            transition={{ duration: 0.5 }}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-orange-400 to-orange-600 text-white shadow-lg shadow-orange-500/20"
          >
            <UtensilsCrossed className="h-6 w-6" />
          </motion.div>
          <span className="text-xl font-bold tracking-tight text-white">
            Gourmet<span className="text-orange-500">Go</span>
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-8 md:flex">
          <div className="flex items-center gap-6">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className="group relative flex items-center gap-2 py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
                >
                  <link.icon
                    className={`h-4 w-4 transition-colors ${active ? "text-orange-500" : "group-hover:text-orange-400"}`}
                  />
                  <span className={active ? "text-white" : ""}>{link.name}</span>
                  {active && (
                    <motion.div
                      layoutId="navbar-indicator"
                      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-orange-500"
                    />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <ShoppingListSheet />
            {session ? (
              <>
                <Button
                  asChild
                  className="rounded-full bg-orange-500 font-semibold text-white hover:bg-orange-600"
                >
                  <Link href="/log">
                    <Plus className="mr-1 h-4 w-4" /> Log meal
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Account menu"
                      className="rounded-full border border-white/10 bg-white/5 text-white hover:bg-white/10"
                    >
                      <span className="text-sm font-bold uppercase">
                        {session.user.name?.[0] ?? <User className="h-4 w-4" />}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="truncate">
                      {session.user.email}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <User className="mr-2 h-4 w-4" /> Profile & goals
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              !isPending && (
                <>
                  <Link
                    href="/sign-in"
                    className="text-sm font-medium text-zinc-300 hover:text-white"
                  >
                    Sign in
                  </Link>
                  <Button
                    asChild
                    className="rounded-full bg-orange-500 font-semibold text-white hover:bg-orange-600"
                  >
                    <Link href="/sign-up">Get my plan</Link>
                  </Button>
                </>
              )
            )}
          </div>
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-2 md:hidden">
          <ShoppingListSheet />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white" aria-label="Open menu">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] border-l border-white/10 bg-zinc-950/95 backdrop-blur-xl"
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="mt-10 flex flex-col gap-6 px-6">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="flex items-center gap-4 text-lg font-medium text-zinc-300 hover:text-orange-500"
                  >
                    <link.icon className="h-5 w-5" />
                    {link.name}
                  </Link>
                ))}
                {session ? (
                  <>
                    <Link
                      href="/log"
                      className="flex items-center gap-4 text-lg font-medium text-orange-400"
                    >
                      <Plus className="h-5 w-5" /> Log meal
                    </Link>
                    <Link
                      href="/profile"
                      className="flex items-center gap-4 text-lg font-medium text-zinc-300 hover:text-orange-500"
                    >
                      <User className="h-5 w-5" /> Profile & goals
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="flex items-center gap-4 text-left text-lg font-medium text-zinc-500 hover:text-white"
                    >
                      <LogOut className="h-5 w-5" /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/sign-in" className="text-lg font-medium text-zinc-300">
                      Sign in
                    </Link>
                    <Link
                      href="/sign-up"
                      className="rounded-full bg-orange-500 px-5 py-3 text-center font-semibold text-white"
                    >
                      Get my plan
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
