/**
 * What shows while a page's records load. The blocks have the page's rough shape, so the page
 * does not jump when the content arrives. Colours come from the tokens.
 */

function Block({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-line rounded-md motion-safe:animate-pulse ${className}`}
    />
  );
}

/** A heading, a short paragraph and a few cards. `label` is read out by screen readers. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-8 py-10">
      <span className="sr-only">{label}</span>
      <div className="flex flex-col gap-3">
        <Block className="h-10 w-2/3 max-w-md sm:h-12" />
        <Block className="h-5 w-full max-w-xl" />
        <Block className="h-5 w-4/5 max-w-lg" />
      </div>
      <Block className="h-32 w-full" />
      <div className="grid gap-5 md:grid-cols-2">
        <Block className="h-48" />
        <Block className="h-48" />
      </div>
    </div>
  );
}

/** The home page: the name, the photo window and a row of numbers. */
export function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-12 py-10">
      <span className="sr-only">Loading portfolio</span>
      <div className="grid gap-10 lg:grid-cols-[1fr_26rem]">
        <div className="flex flex-col gap-4">
          <Block className="h-16 w-4/5 sm:h-24" />
          <Block className="h-8 w-3/5" />
          <Block className="h-5 w-full max-w-xl" />
          <Block className="h-5 w-11/12 max-w-xl" />
          <Block className="h-5 w-2/3 max-w-md" />
        </div>
        <Block className="aspect-square w-full max-w-[26rem]" />
      </div>
      <Block className="h-24 w-full" />
      <Block className="h-64 w-full" />
    </div>
  );
}
