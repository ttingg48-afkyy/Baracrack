
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.baracracker.my.id"),

  title: {
    default: "BARA TERMINAL | Official Website",
    template: "%s | BARA TERMINAL",
  },

  description:
    "Official Website BARA TERMINAL. Panel unlimited storage by BARA CRACK. Web terminal dan digital control system.",

  applicationName: "BARA TERMINAL",

  alternates: {
    canonical: "https://www.baracracker.my.id/",
  },

  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },

  openGraph: {
    title: "BARA TERMINAL | Official Website",
    description:
      "Panel unlimited storage by BARA CRACK. Official Website BARA TERMINAL.",
    url: "https://www.baracracker.my.id/",
    siteName: "BARA TERMINAL",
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

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "BARA TERMINAL",
  alternateName: "BARA CRACK",
  url: "https://www.baracracker.my.id/",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema),
          }}
        />
        {children}
      </body>
    </html>
  );
}
