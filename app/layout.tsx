import { ReactLenis } from "lenis/react"
import type { Metadata } from "next"
import { Funnel_Display, Inter } from "next/font/google"

import { Web3Provider } from "@/components/web3-provider"

import "lenis/dist/lenis.css"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })
const funnel = Funnel_Display({ variable: "--font-funnel", subsets: ["latin"], weight: "600" })

export const metadata: Metadata = { title: "Potoo: earn on stocks while you sleep", description: "Earn a cut of stock token trades. Potoo watches the price day and night and takes your money out if it moves too far." }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${funnel.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ReactLenis root options={{ anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true }} />
        <Web3Provider>{children}</Web3Provider>
      </body>
    </html>
  )
}
