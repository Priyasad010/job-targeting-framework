/**
 * Group projects state the writer's own part after "My part:". The page shows that part on
 * its own, so a reader can see what was done by one person and what by the team.
 */
export function splitMyPart(summary: string): {
  overview: string;
  myPart: string | null;
} {
  const match = summary.match(/\s*My part:\s*/i);
  if (!match || match.index === undefined)
    return { overview: summary.trim(), myPart: null };

  const overview = summary.slice(0, match.index).trim();
  const myPart = summary.slice(match.index + match[0].length).trim();
  return { overview, myPart: myPart || null };
}
