# Design System

## Direction

LARKHESIA is a colorful modern fantasy city where celestial instruments, quiet campuses, distant architecture, and responsive light coexist. The visual reference is a premium game title screen crossed with an authored portfolio, not a game HUD or a conventional resume.

Design variance: 9/10. Motion intensity: 8/10 on capable desktops and 3/10 on mobile. Visual density: 4/10.

The visual archive deliberately mixes authored styles rather than forcing every scene into one photorealistic pipeline: late-1990s anime film, watercolor and ink, Japanese Art Nouveau poster work, and contemporary anime key art. The shared world comes from recurring moon, gold, cyan, coral, and architectural motifs; layout and color grading provide continuity without flattening the images into one style.

## Color

- Void: `oklch(0.15 0.035 274)` for the deepest background.
- Midnight: `oklch(0.22 0.06 270)` for architectural silhouettes.
- Moon ink: `oklch(0.96 0.018 84)` for primary text.
- Mist: `oklch(0.78 0.035 255)` for supporting text.
- Aureate: `oklch(0.84 0.15 82)` as the primary interactive accent.
- Aether cyan: `oklch(0.82 0.13 194)` for audio and spatial light.
- Ember coral: `oklch(0.72 0.19 31)` for rare dramatic contrast.

Gold is the interaction color. Cyan and coral belong to scene lighting and data accents, not competing CTAs. Avoid gradient-filled text.

## Typography

- The ZNZSKYLARK hero wordmark is a custom SVG treatment, not a normal heading font.
- Expressive Chinese display text uses a self-hosted open font with angular, energetic forms.
- Body copy uses a self-hosted high-legibility Chinese sans with system fallbacks.
- Display text remains at or below 96px, with tracking no tighter than `-0.04em`.
- Body paragraphs stay within 72 characters per line and use generous dark-theme line height.

## Shape And Material

- Sections are mostly open compositions rather than card stacks.
- Content surfaces use 12px to 16px radii; controls may use full-pill geometry.
- Glass is reserved for navigation, audio controls, and the writing surface where separation is functional.
- Borders and large soft shadows are not combined decoratively.
- Lines, star paths, and orbital marks must represent navigation, relationships, or active state.

## Layout

- Desktop is asymmetric and cinematic, with one dominant visual idea per viewport.
- The profile is a complete, readable character archive with a restrained orbital focus and an ordered skill spectrum.
- Projects use a horizontal cinematic sequence driven by vertical scrolling.
- Notes are the quiet campus chapter of the same world.
- Mobile is a separate vertical edit with static layered art and no pinned horizontal scrolling.

## Motion

- A 1.8 to 2.4 second first-session boot ritual introduces LARKHESIA.
- GSAP timelines choreograph boot, hero, profile, and project transitions.
- Only transform, opacity, filter, clip-path, and shader uniforms animate continuously.
- One lazy desktop WebGL canvas may be active; mobile and reduced-motion modes use static art.
- No content starts permanently hidden. Reduced motion keeps all information immediately available.

## World Name

`LARKHESIA / 拉克希亚` appears only in the boot ritual, one chapter transition, and the footer seal. ZNZSKYLARK remains the primary identity.
