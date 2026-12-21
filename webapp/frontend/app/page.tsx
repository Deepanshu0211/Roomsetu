import { HeroSection } from "@/components/hero-section"
import { RoomBrowser } from "@/components/india/room-browser"
import { FeaturesSection } from "@/components/features-section"

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <RoomBrowser preview />
      <FeaturesSection />
    </>
  )
}
