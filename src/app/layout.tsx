import type { Metadata, Viewport } from "next";
import { Roboto_Condensed } from "next/font/google";
import "./globals.css";

// DESIGN.md §3: Roboto Condensed untuk seluruh aplikasi. Di-self-host oleh next/font saat build.
const appFont = Roboto_Condensed({
  variable: "--font-app",
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Indonesia Fishing Watch",
    template: "%s · Indonesia Fishing Watch",
  },
  description:
    "Pilot internal pemantauan aktivitas maritim teramati di Indonesia berbasis data Global Fishing Watch.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${appFont.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
