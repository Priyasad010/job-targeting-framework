export const ROLES = [
  { id: "devops", label: "Cloud and DevOps" },
  { id: "backend", label: "Backend" },
  { id: "full-stack", label: "Full-stack" },
] as const;

export type Role = (typeof ROLES)[number];
export type RoleId = Role["id"];

/** Reads the `?role=` query value. Unknown or repeated values mean "no role". */
export function parseRole(value: string | string[] | undefined): Role | null {
  if (typeof value !== "string") return null;
  return ROLES.find((role) => role.id === value.toLowerCase()) ?? null;
}

export function matchesRole(record: { roleTags: string[] }, role: Role): boolean {
  return record.roleTags.includes(role.id);
}

/**
 * Splits records into those tagged for the role and the rest, keeping their order.
 * Nothing is dropped. Without a role every record is in `others`.
 */
export function splitByRole<T extends { roleTags: string[] }>(
  records: T[],
  role: Role | null,
): { matched: T[]; others: T[] } {
  if (!role) return { matched: [], others: records };

  return {
    matched: records.filter((record) => matchesRole(record, role)),
    others: records.filter((record) => !matchesRole(record, role)),
  };
}

/** Keeps the selected role while navigating. */
export function withRole(path: string, role: Role | null): string {
  return role ? `${path}?role=${role.id}` : path;
}
