import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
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
  metadataBase: new URL("https://www.globalfxtrader.in"),
  title: {
    default: "Trade India | Trade with Conviction",
    template: "%s | Trade India",
  },
  description:
    "Trade India: zero brokerage, up to 500X margin, and multi-platform access across 18,000+ markets.",
  openGraph: {
    type: "website",
    siteName: "Trade India",
    title: "Trade India | Trade with Conviction",
    description:
      "Zero brokerage, up to 500X margin, and multi-platform access across 18,000+ markets.",
    url: "https://www.globalfxtrader.in",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trade India | Trade with Conviction",
    description:
      "Zero brokerage, up to 500X margin, and multi-platform access across 18,000+ markets.",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e3" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      style={{ ["--font-sans" as string]: "var(--font-geist-sans)" }}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('globlefx-theme');if(t!=='dark'&&t!=='light'){t='light'}var r=document.documentElement;if(t==='dark'){r.classList.add('dark')}else{r.classList.remove('dark')}r.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',t==='dark'?'#0d0d0d':'#f7f1e3')}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
