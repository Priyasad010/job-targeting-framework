import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"] });
const body = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const code = IBM_Plex_Mono({
  variable: "--font-code",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const title = "Portfolio and proof of work";
const description =
  "Projects, experience and certificates, with the evidence behind each skill.";

export const metadata: Metadata = {
  // Makes the share-preview image address absolute, which LinkedIn requires.
  metadataBase: new URL(siteUrl()),
  title: { default: title, template: "%s | Proof of work" },
  description,
  openGraph: { type: "website", siteName: title, title, description },
  twitter: { card: "summary_large_image", title, description },
};

// Runs before the first paint, so a saved light theme never flashes dark.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${heading.variable} ${body.variable} ${code.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="text-[1.0625rem] leading-relaxed">
        <a
          href="#main"
          className="bg-mark text-mark-ink sr-only z-30 rounded-md px-3 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          {children}
        </main>
        <footer className="border-line border-t print:hidden">
          <div className="text-muted mx-auto flex max-w-6xl flex-wrap gap-x-8 gap-y-2 px-5 py-6 text-base sm:px-8">
            <p>
              Built with Next.js, Prisma and pgvector. Every number comes from the
              database. Visits are counted without cookies.
            </p>
            <a
              href="https://github.com/Priyasad010/job-targeting-framework"
              className="text-link"
            >
              Source on GitHub
            </a>
            <Link href="/quality" className="text-link">
              Quality checks
            </Link>
            <a href="/api/health" className="text-link">
              Raw status
            </a>
          </div>
        </footer>
        {/* Only on Vercel: elsewhere the script would 404 and log a console error. */}
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
