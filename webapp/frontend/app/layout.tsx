import type React from "react"
import type { Metadata, Viewport } from "next"
import { Analytics } from "@vercel/analytics/next"
import { IndiaNavigation } from "@/components/india/navigation"
import { IndiaFooter } from "@/components/india/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { LocationProvider } from "@/lib/location-context"
import "./globals.css"

export const metadata: Metadata = {
  title: "Roomsetu — Rooms across India",
  description:
    "Explore rooms, flats and PGs across India with Roomsetu.",
  generator: "v0.app",
  keywords: [
    "student rooms",
    "PG",
    "paying guest",
    "hostel",
    "flat",
    "Prayagraj",
    "Allahabad",
    "student accommodation",
    "broker free",
  ],
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#a3e635" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <LocationProvider>
            <IndiaNavigation />
            <main>{children}</main>
            <IndiaFooter />
            <Analytics />
          </LocationProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
