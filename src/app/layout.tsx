import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: 'Mock.er: turn flat jersey artwork into 3D', template: '%s | Mock.er' },
  description: 'See your jersey design on a real 3D garment and save it as an image. Your artwork never leaves your device.',
  // Links to the sharing image need the full address of the site. Set SITE_URL when building for release.
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  openGraph: { type: 'website', siteName: 'Mock.er' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#f7f7f5' };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
