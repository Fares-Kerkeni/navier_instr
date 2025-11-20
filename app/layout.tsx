import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import "./leaflet-dark.css"
import { ThemeProvider } from "@/lib/context/theme-context"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Cloud Code - Gestion d'appareils de prélèvement",
  description: "Plateforme de supervision et gestion d'appareils de prélèvement d'air",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className="dark" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
