import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./theme.css";
import { SiteHeader } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "オークション",
    template: "%s | オークション",
  },
  description: "出品も入札もできるオークションサイト",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-muted text-[#333]">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <footer className="mt-10 border-t bg-card py-6 text-center text-xs text-muted-foreground">
          © オークション(学習用サンプル)
        </footer>
      </body>
    </html>
  );
}
