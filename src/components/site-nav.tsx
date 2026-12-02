import Link from "next/link";

import { ROLES, withRole, type Role } from "@/lib/roles";

/** Page links plus the role switcher. Both are plain links; no client state. */
export function SiteNav({ path, role }: { path: string; role: Role | null }) {
  const pages = [
    { href: "/", label: "Work" },
    { href: "/skills", label: "Skills and evidence" },
    { href: "/demo", label: "Job matcher demo" },
  ];
  const options = [null, ...ROLES];

  return (
    <header className="border-rule flex flex-col gap-4 border-b pb-5">
      <nav aria-label="Pages" className="flex gap-6">
        {pages.map((page) => (
          <Link
            key={page.href}
            href={withRole(page.href, role)}
            aria-current={page.href === path ? "page" : undefined}
            className="hover:text-link aria-[current=page]:font-bold"
          >
            {page.label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Target role" className="flex flex-wrap items-center gap-2">
        <span className="text-muted mr-1">Show work for</span>
        {options.map((option) => {
          const active = option?.id === role?.id;
          return (
            <Link
              key={option?.id ?? "all"}
              href={withRole(path, option)}
              aria-current={active ? "true" : undefined}
              className="border-rule bg-surface hover:border-link aria-[current=true]:border-mark aria-[current=true]:bg-mark aria-[current=true]:text-mark-ink rounded-md border px-3 py-1 aria-[current=true]:font-bold"
            >
              {option?.label ?? "Any role"}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
