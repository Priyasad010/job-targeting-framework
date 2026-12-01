"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="py-12">
      <h1 className="font-display text-4xl font-bold">This page could not load</h1>
      <p className="mt-3">The portfolio data is not available right now.</p>
      <button type="button" onClick={reset} className="text-link mt-4 cursor-pointer">
        Try again
      </button>
    </main>
  );
}
