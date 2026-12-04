"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { parseRole, withRole } from "@/lib/roles";

const ITEMS = [
  { href: "/", label: "Work", keepRole: true },
  { href: "/skills", label: "Skills", keepRole: true },
  { href: "/cv", label: "CV", keepRole: true },
  { href: "/ask", label: "Ask", keepRole: false },
  { href: "/demo", label: "Matcher demo", keepRole: false },
] as const;

const linkClass =
  "hover:text-signal rounded-md px-3 py-1.5 aria-[current=page]:bg-panel aria-[current=page]:font-semibold aria-[current=page]:text-ink text-muted";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/projects");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Items() {
  const pathname = usePathname();
  const role = parseRole(useSearchParams().get("role") ?? undefined);

  return (
    <>
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.keepRole ? withRole(item.href, role) : item.href}
          prefetch
          aria-current={isActive(pathname, item.href) ? "page" : undefined}
          className={linkClass}
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

/** The page links. They keep the chosen role while you move between pages. */
export function MainNav() {
  return (
    <nav
      aria-label="Pages"
      className="order-last flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto"
    >
      <Suspense
        fallback={ITEMS.map((item) => (
          <Link key={item.href} href={item.href} prefetch className={linkClass}>
            {item.label}
          </Link>
        ))}
      >
        <Items />
      </Suspense>
    </nav>
  );
}
