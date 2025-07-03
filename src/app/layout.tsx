import type { Metadata } from "next";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "./providers";
import { ThemeProvider } from "./theme-provider";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "../components/fonts/inter-var-latin.woff2",
  variable: "--font-inter",
});

const canela = localFont({
  src: "../components/fonts/canela-regular.woff2",
  variable: "--font-canela",
});

export const metadata: Metadata = {
  title: "Dharz AI",
  description: "The Intuitive AI Assistant",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap"
          rel="stylesheet"
        ></link>
        <meta name="theme-color" content="#000000" />
      </head>
      <body
        className={`${inter.variable} ${canela.variable} antialiased h-full font-inter`}
      >
        <AuthProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
