
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.baracracker.my.id"),

  title: {
    default: "BARA CRACKER | Official Website",
    template: "%s | BARA CRACKER",
  },

  description:
    "BARA CRACKER adalah platform digital dengan sistem berbasis web. Kunjungi website resmi BARA CRACKER.",

  applicationName: "BARA CRACKER",

  alternates: {
    canonical: "https://www.baracracker.my.id/",
  },

  openGraph: {
    title: "BARA CRACKER | Official Website",
    description:
      "Website resmi BARA CRACKER.",
    url: "https://www.baracracker.my.id/",
    siteName: "BARA CRACKER",
    locale: "id_ID",
    type: "website",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
