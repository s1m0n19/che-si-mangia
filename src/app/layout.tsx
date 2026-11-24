import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { RegistraServiceWorker } from "@/components/registra-service-worker";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Che si mangia?",
  description: "Il ricettario di casa: cosa cucino con quello che ho.",
  applicationName: "Che si mangia?",
  appleWebApp: {
    capable: true,
    title: "Che si mangia?",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5ede1" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1713" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={`${fraunces.variable} ${sourceSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <RegistraServiceWorker />
      </body>
    </html>
  );
}
