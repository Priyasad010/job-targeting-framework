import type { Metadata } from "next";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";

import { StatusWidget } from "@/components/status-widget";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"] });
const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="text-[1.0625rem] leading-relaxed">
        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
          {children}
          <footer className="border-rule mt-16 border-t pt-4">
            <StatusWidget />
          </footer>
        </div>
      </body>
    </html>
  );
}
