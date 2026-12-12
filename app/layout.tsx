import { ReactLenis } from "lenis/react"
import type { Metadata } from "next"
import { Funnel_Display, Inter } from "next/font/google"

import { Web3Provider } from "@/components/web3-provider"

import "lenis/dist/lenis.css"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })
const funnel = Funnel_Display({ variable: "--font-funnel", subsets: ["latin"], weight: "600" })

export const metadata: Metadata = { title: "Potoo: awake while the market sleeps", description: "Watches your money in a stock trading pool day and night, and takes it out if the price moves too far." }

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
