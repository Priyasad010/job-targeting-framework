import Link from "next/link";
import type { CSSProperties } from "react";

import { ROLES, withRole, type Role } from "@/lib/roles";

/**
 * The role command line. Choosing a role re-orders everything that follows: work that fits
 * the role comes first and is marked, nothing is hidden. It is plain links, so it works
 * without JavaScript and every choice has its own address.
 */
export function RoleConsole({ path, role }: { path: string; role: Role | null }) {
  const options: { id: string; target: Role | null }[] = [
    { id: "any", target: null },
    ...ROLES.map((item) => ({ id: item.id, target: item })),
  ];
  const current = role?.id ?? "any";

  return (
    <section aria-labelledby="role-console-heading" className="panel p-5 sm:p-6">
      <h2 id="role-console-heading" className="text-muted text-base font-semibold">
        Show the work that fits a role
      </h2>

      <p aria-hidden="true" className="mt-3 font-mono text-2xl sm:text-3xl">
        <span className="text-muted">role =</span>{" "}
        <span className="caret">
          <span
            key={current}
            className="typed"
            style={{ "--chars": current.length } as CSSProperties}
          >
            {current}
          </span>
        </span>
      </p>

      <nav aria-label="Target role" className="mt-4 overflow-x-auto">
        <ul className="flex min-w-max gap-2">
          {options.map((option) => {
            const active = option.id === current;
            return (
              <li key={option.id}>
                <Link
                  href={withRole(path, option.target)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className="border-line hover:border-signal aria-[current=true]:border-mark aria-[current=true]:bg-mark aria-[current=true]:text-mark-ink inline-block rounded-md border px-4 py-2 font-mono text-base aria-[current=true]:font-semibold"
                >
                  {option.id}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="text-muted mt-4 max-w-[68ch] text-base">
        {role
          ? `Showing work for ${role.label}. Matching work is marked in amber and listed first. Nothing is hidden.`
          : "Choose a role and the matching work is marked in amber and listed first. Nothing is hidden."}
      </p>
    </section>
  );
}
