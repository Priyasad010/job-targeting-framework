import Link from "next/link";
import { Suspense } from "react";

import { CommandPalette } from "./command-palette";
import { MainNav } from "./main-nav";
import { StatusPill } from "./status-pill";
import { ThemeToggle } from "./theme-toggle";

/** The sticky bar at the top of every page. It needs no database, so it is part of the static shell. */
export function SiteHeader() {
  return (
    <header className="border-line bg-canvas/90 sticky top-0 z-20 border-b backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 sm:px-8">
        <Link href="/" className="font-display mr-2 text-lg font-bold tracking-tight">
          Proof of work
        </Link>
        <MainNav />
        <div className="ml-auto flex items-center gap-2">
          {/* Reads the current address, so it streams in after the static shell. */}
          <Suspense
            fallback={
              <span aria-hidden="true" className="inline-block h-9 w-9 sm:w-32" />
            }
          >
            <CommandPalette />
          </Suspense>
          <StatusPill />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
