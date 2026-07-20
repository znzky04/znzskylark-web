import { ContactSection } from './sections/ContactSection'
import { HeroSection } from './sections/HeroSection'
import { NotesPortalSection } from './sections/NotesPortalSection'
import { ProfileStrip } from './sections/ProfileStrip'
import { ProjectDeck } from './sections/ProjectDeck'
import { VisualArchive } from './sections/VisualArchive'
import { BootSequence } from './BootSequence'

export function HomePage() {
  return (
    <main className="relative z-10">
      <BootSequence />
      <HeroSection />
      <ProfileStrip />
      <VisualArchive />
      <ProjectDeck />
      <NotesPortalSection />
      <ContactSection />
    </main>
  )
}
