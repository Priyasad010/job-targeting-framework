import type { Metadata } from "next";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"] });
const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Portfolio and proof of work", template: "%s | Proof of work" },
  description:
    "Projects, experience and certificates, with the evidence behind each skill.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="text-[1.0625rem] leading-relaxed">
        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">{children}</div>
      </body>
    </html>
  );
}
