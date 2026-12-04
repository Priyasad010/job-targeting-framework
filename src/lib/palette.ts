import { ROLES, withRole } from "./roles";

// Pure logic for the Ctrl+K quick-jump box: what it lists, and how typing narrows it.

export type PaletteAction =
  | { type: "navigate"; href: string }
  | { type: "external"; url: string }
  | { type: "theme" };

export type PaletteItem = {
  id: string;
  group: "Pages" | "Role" | "Projects" | "Links" | "Settings";
  label: string;
  /** Extra words that also match what you type, such as a project's technologies. */
  keywords: string;
  action: PaletteAction;
};

export type PaletteData = {
  projects: { slug: string; title: string }[];
  github: string | null;
  linkedin: string | null;
};

/** Pages where the chosen role changes what is shown. */
const ROLE_PAGES = new Set(["/", "/skills", "/cv"]);

export function buildItems(input: {
  data: PaletteData | null;
  pathname: string;
  currentRoleId: string | null;
}): PaletteItem[] {
  const { data, pathname, currentRoleId } = input;
  const role = ROLES.find((item) => item.id === currentRoleId) ?? null;

  const pages: PaletteItem[] = [
    {
      id: "page-work",
      label: "Work",
      href: withRole("/", role),
      keywords: "home projects",
    },
    {
      id: "page-skills",
      label: "Skills and evidence",
      href: withRole("/skills", role),
      keywords: "matrix technologies",
    },
    { id: "page-cv", label: "CV", href: withRole("/cv", role), keywords: "resume print" },
    {
      id: "page-ask",
      label: "Ask a question",
      href: "/ask",
      keywords: "chat answer records",
    },
    {
      id: "page-quality",
      label: "Quality checks",
      href: "/quality",
      keywords: "tests accuracy hallucination evaluation",
    },
    {
      id: "page-demo",
      label: "Matcher demo",
      href: "/demo",
      keywords: "job description ai",
    },
  ].map(({ id, label, href, keywords }) => ({
    id,
    group: "Pages",
    label,
    keywords,
    action: { type: "navigate", href },
  }));

  const target = ROLE_PAGES.has(pathname) ? pathname : "/";
  const roles: PaletteItem[] = [
    {
      id: "role-any",
      label: "Show work for any role",
      keywords: "all reset",
      href: target,
    },
    ...ROLES.map((item) => ({
      id: `role-${item.id}`,
      label: `Show work for ${item.label}`,
      keywords: item.id,
      href: withRole(target, item),
    })),
  ].map(({ id, label, keywords, href }) => ({
    id,
    group: "Role",
    label,
    keywords,
    action: { type: "navigate", href },
  }));

  const projects: PaletteItem[] = (data?.projects ?? []).map((project) => ({
    id: `project-${project.slug}`,
    group: "Projects",
    label: project.title,
    keywords: "project case study",
    action: { type: "navigate", href: withRole(`/projects/${project.slug}`, role) },
  }));

  const links: PaletteItem[] = [
    ...(data?.github
      ? [
          {
            id: "link-github",
            label: "GitHub",
            keywords: "code repositories",
            url: data.github,
          },
        ]
      : []),
    ...(data?.linkedin
      ? [
          {
            id: "link-linkedin",
            label: "LinkedIn",
            keywords: "profile contact",
            url: data.linkedin,
          },
        ]
      : []),
  ].map(({ id, label, keywords, url }) => ({
    id,
    group: "Links",
    label,
    keywords,
    action: { type: "external", url },
  }));

  const settings: PaletteItem[] = [
    {
      id: "setting-theme",
      group: "Settings",
      label: "Switch between dark and light theme",
      keywords: "appearance colour mode",
      action: { type: "theme" },
    },
  ];

  return [...pages, ...roles, ...projects, ...links, ...settings];
}

/** Keeps the items that contain every word you typed, in the label or the keywords. */
export function filterItems(items: PaletteItem[], query: string): PaletteItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return items;

  return items.filter((item) => {
    const text = `${item.label} ${item.keywords} ${item.group}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
