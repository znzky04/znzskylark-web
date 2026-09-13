import { useState } from 'react'
import { ContactSection } from './sections/ContactSection'
import { HeroSection } from './sections/HeroSection'
import { NotesPortalSection } from './sections/NotesPortalSection'
import { ProfileStrip } from './sections/ProfileStrip'
import { ProjectDeck } from './sections/ProjectDeck'
import { VisualArchive } from './sections/VisualArchive'
import { BootSequence } from './BootSequence'

export function HomePage() {
  const [entered, setEntered] = useState(() => {
    try {
      return window.sessionStorage.getItem('znzskylark:larkhesia-entered') === '1'
    } catch {
      return true
    }
  })

  return (
    <main className="home-page">
      <BootSequence onComplete={() => setEntered(true)} />
      <HeroSection entered={entered} />
      <ProfileStrip />
      <VisualArchive />
      <ProjectDeck />
      <NotesPortalSection />
      <ContactSection />
    </main>
  )
}
