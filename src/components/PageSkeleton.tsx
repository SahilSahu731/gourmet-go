import Navbar from "@/components/Navbar";
import { page } from "@/lib/ui";

const bar = "animate-pulse rounded-full bg-white/[0.06]";
const block = "animate-pulse rounded-[26px] bg-white/[0.04] ring-1 ring-inset ring-white/[0.05]";

/** Shown while a signed-in page loads its data. */
export default function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <main className="min-h-screen pb-24" aria-busy="true" aria-label="Loading">
      <Navbar />
      <div className={`${page.wide} pt-12 sm:pt-16`}>
        <div className={`${bar} h-3 w-28`} />
        <div className={`${bar} mt-5 h-12 w-full max-w-xl`} />
        <div className={`${bar} mt-4 h-4 w-full max-w-md`} />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`${block} h-28`} />
          ))}
        </div>
        <div className="mt-3 space-y-3">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className={`${block} h-48`} style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
      </div>
    </main>
  );
}
