import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Церква ЄХБ села Недобоївці",
  description: "Офіційний сайт церкви ЄХБ села Недобоївці: розклад богослужінь, події, служіння, проповіді, молитва та пожертви.",
  metadataBase: new URL("https://nedoboivtsi-baptist.org"),
  alternates: { canonical: "/" },
  icons: {
    icon: "/assets/images/logo-refined.png",
    shortcut: "/assets/images/logo-refined.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
