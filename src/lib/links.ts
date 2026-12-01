/** Returns the URL only if it is a well-formed http(s) link. */
export function externalUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

/** Diagrams are served only from `public/diagrams/`. */
export function diagramPaths(values: string[]): string[] {
  return values.filter((value) => /^\/diagrams\/[a-z0-9-]+\.(svg|png|webp)$/.test(value));
}
