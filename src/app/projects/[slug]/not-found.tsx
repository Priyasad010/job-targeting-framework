import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <main className="py-12">
      <h1 className="font-display text-4xl font-bold">Project not found</h1>
      <p className="mt-3">No project has this address.</p>
      <Link href="/" className="text-link mt-4 inline-block">
        See all work
      </Link>
    </main>
  );
}
