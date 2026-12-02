"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

import {
  buildItems,
  filterItems,
  type PaletteData,
  type PaletteItem,
} from "@/lib/palette";
import { toggleTheme } from "@/lib/theme";

/**
 * Ctrl+K (or "/") opens a box that jumps to any page, role or project. It works from the
 * keyboard alone. The project list is fetched the first time the box opens.
 */
export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const fetching = useRef(false);

  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [data, setData] = useState<PaletteData | null>(null);
  const [roleId, setRoleId] = useState<string | null>(null);
  // The server cannot know the platform, so it renders "Ctrl K" and a Mac browser switches to "⌘K".
  const mac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );

  // Open with Ctrl/Cmd+K, or "/" when you are not typing somewhere.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openPalette();
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        openPalette();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The dialog element itself is the source of truth for "open", so pressing a key right
  // after Escape can never meet a stale React state.
  function openPalette() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setRoleId(new URLSearchParams(window.location.search).get("role"));
    setQuery("");
    setActive(0);
    dialog.showModal();
    inputRef.current?.focus();
    if (!data && !fetching.current) {
      fetching.current = true;
      fetch("/api/palette")
        .then((response) => response.json())
        .then((body: PaletteData) => setData(body))
        .catch(() => setData({ projects: [], github: null, linkedin: null }))
        .finally(() => {
          fetching.current = false;
        });
    }
  }

  function closePalette() {
    dialogRef.current?.close();
  }

  const items = useMemo(
    () => filterItems(buildItems({ data, pathname, currentRoleId: roleId }), query),
    [data, pathname, roleId, query],
  );
  const current = Math.min(active, Math.max(items.length - 1, 0));

  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: "nearest" });
  }, [current, listId]);

  function run(item: PaletteItem | undefined) {
    if (!item) return;
    closePalette();
    if (item.action.type === "navigate") router.push(item.action.href);
    else if (item.action.type === "external") {
      window.open(item.action.url, "_blank", "noopener,noreferrer");
    } else toggleTheme();
  }

  function onInputKey(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current + 1) % Math.max(items.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current - 1 + items.length) % Math.max(items.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(items[current]);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-keyshortcuts="Control+K Meta+K"
        className="border-line hover:border-signal text-muted inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="border-line hidden rounded border px-1.5 font-mono text-xs sm:inline">
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Quick search"
        onClick={(event) => {
          if (event.target === dialogRef.current) closePalette();
        }}
        className="panel text-ink m-auto mt-[12vh] w-[min(36rem,92vw)] p-0 backdrop:bg-black/60"
      >
        <div className="border-line border-b p-3">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items.length > 0 ? `${listId}-${current}` : undefined}
            aria-label="Search pages, roles and projects"
            placeholder="Search pages, roles and projects"
            autoComplete="off"
            spellCheck={false}
            className="bg-panel w-full rounded-md px-2 py-2 text-lg outline-none"
          />
        </div>

        {items.length === 0 ? (
          <p role="status" className="text-muted p-5">
            Nothing matches. Try a project name, a role or a page.
          </p>
        ) : (
          <ul
            id={listId}
            role="listbox"
            aria-label="Results"
            className="max-h-80 overflow-y-auto p-2"
          >
            {items.map((item, index) => (
              <li key={item.id} role="presentation">
                {index === 0 || items[index - 1]?.group !== item.group ? (
                  <p
                    aria-hidden="true"
                    className="text-muted px-3 pt-3 pb-1 text-sm font-semibold"
                  >
                    {item.group}
                  </p>
                ) : null}
                <div
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === current}
                  onClick={() => run(item)}
                  onMouseMove={() => setActive(index)}
                  className="aria-selected:bg-mark aria-selected:text-mark-ink cursor-pointer rounded-md px-3 py-2"
                >
                  {item.label}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="text-muted border-line border-t px-4 py-2 text-sm">
          Arrow keys to move, Enter to open, Esc to close.
        </p>
      </dialog>
    </>
  );
}
