import type { Metadata } from "next"
import { Suspense } from "react"

import { MotionRoot } from "@/components/landing/motion-root"
import { WelcomeScreen } from "@/components/onboarding/welcome-screen"

export const metadata: Metadata = { title: "Getting ready | Potoo", robots: { index: false } }

export default function Page() {
  return (
    <MotionRoot>
      <Suspense>
        <WelcomeScreen />
      </Suspense>
    </MotionRoot>
  )
}
