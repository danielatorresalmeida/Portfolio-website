# From Music to Software — Immersive Journey v2

Status: design blueprint and experimental implementation. Supersedes the corridor as a creative direction, not as a published route.
Date: 2026-11-30

## Product and navigation
Keep main, the professional portfolio, CV and existing journey/ intact. Add a separate immersive/index.html route. Entry -> open miniature-world hub -> scene selection -> contextual project evidence -> return to hub or original project. A visitor can bypass the world entirely. Free exploration is orbit/landmark selection, not mandatory first-person gameplay. Guided progression is user-initiated. No autoplay sound, forced scrolling, mandatory fullscreen or pointer lock.

## Visual language
Architectural miniature with open islands/platforms, a continuous brass path, warm ivory, sage, deep forest green, walnut and brass. Distinct silhouettes, lighting and scales for every zone. Music is the opening and returning motif, not the only professional identity. Serif headlines, clear sans-serif controls. No corridor, repeated wall frames, or screenshot carousel. No invented screenshots.

## Story and scene specifications
Chapters are thematic, not asserted as a strict timeline.
| Space | Hero object / environment | Narrative | Primary action / evidence |
|---|---|---|---|
| 00 Before Code | Piano, sheet music, warm timber | Experience in music education before programming | Discover logic; read professional journey |
| 01 Thinking in Logic | Retro terminal and grid | Rules, validated input, program state | Try simplified logic exhibit; Penguin Fishing Game source |
| 02 Building for Users | Desktop, tablet, phone | Responsive interfaces and accessibility | Compare viewport concepts; portfolio source |
| 03 Making Applications Interactive | Task board and state tiles | Events, browser persistence, authenticated synchronisation | Task Manager live demo; To-Do evidence; state exhibit |
| 04 Behind the Interface | Server blocks, linked nodes, database | Requests, persistence and authorisation | API exhibit; DevFlow source and verified PR status |
| 05 Connecting Everything | Music library and piano workstation | Music domain knowledge meets full-stack engineering | OPUS case study and source; deployed demo only after verification |
| 06 The Next Chapter | Open arch and unfinished path | Ongoing training and FPCT | CV and contact; distinguish plans from achievements |

Use resume/data/base.mjs for factual project details, statuses, links and languages. Keep narrative copy bilingual. Label illustrative models and simulations as such. Do not imply deployed OPUS or merged DevFlow PR without verification. No claim that all work happened in chapter order.

## First prototype
Full-viewport independent scene with a spatial map of seven distinct procedural landmarks, projected selection through raycasting, native HTML chapter controls, selected chapter panel and hub reset. Provide static HTML navigation if scripting, CDN or WebGL fails. Honour reduced-motion preferences. Initial prototype uses pinned Three.js CDN only on explicit entry; later vendor dependency and its licence locally. No Blender dependency yet. This is not final visual fidelity.

## Next implementation gates
1. Verify prototype on Windows desktop, mobile-sized viewport, keyboard, both languages and themes. Review silhouette distinction, framing, orientation and route links. No incremental corridor edits.
2. Refine three scenes first: piano prologue, logic terminal, OPUS library. Obtain real screenshots and verified/licensed assets; model detailed objects in Blender if useful. Export optimised GLB models with documented licences and provenance.
3. Add context-specific interactions, responsive interface comparison and OPUS local read-only sample explicitly labelled. Link original demos; do not expose credentials or write to public catalogue.
4. Expand remaining environments, optional guided camera sequence, orbit controls and touch. Pause rendering when not visible, dispose GPU resources, handle context loss. Reduced motion defaults to immediate transitions, with full HTML equivalent.
5. Integrate homepage link via scripts/build/build-profile.mjs and sync home. Run npm test, validate:links, test:a11y, test:e2e, test:visual with new route coverage. Review before merging.

## Acceptance targets (not measured)
- Professional content accessible without WebGL, within one navigation action.
- Clear visual difference from corridor: open world in first viewport; no repeated poster panels as primary navigation.
- All seven landmarks selectable through native keyboard/touch controls and mouse picking; visible selection and predictable camera, no trapped focus.
- At 360px width, no horizontal page overflow; readable panel and controls.
- No 3D download before opt-in; target initial static payload below 200 KB compressed excluding optional assets; 3D assets budget initially 3 MB compressed, measured before publishing.
- No continuous rendering when scene is idle; stable on representative desktop and mobile hardware; no unsupported-device dead end.
- No paid hosting, DNS or mail changes. Relative internal paths support GitHub Pages prefix and domain root. Oracle reserved for dynamic apps pending free capacity, security and deployment checks. Use actual live URLs until validated custom subdomains replace them.

## Definition of done
A reviewer can explore and understand the progression through concrete project evidence, immediately find CV and contacts, and leave the immersive view without friction. Publish only after functional, visual, accessibility and performance checks; do not merge automatically.
