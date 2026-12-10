# NerdOut website redesign

Explorar groups its 97 image-led kits by category and gives four featured kits a distinct layout. Fazer uses a compact gallery, a featured daily challenge, and cards with duration, cost, and save controls. Activity detail pages still carry the original instructions and printable sheets. Missões uses a profile interest image when available and NASA's Earthrise photograph for general exploration. The header links signed-in users to their profile through their saved avatar. Signed-out users can still sign in, and sync conflicts and failures retain actionable notices.

## Image coverage

| Catalog | Verified |
| --- | ---: |
| Curated interest kits | 97/97 |
| Activities | 305/305 |
| General mission image | 1/1 |
| Distinct editorial WebPs | 336 |

The local WebPs come from Wikimedia Commons and Openverse-indexed collections. The source manifest records the original title, source, creator, and license for each image. Some assignments depict a relevant object, technique, or reference. The sedimentation activity shows a geological cross-section, and the drawing robot activity shows a library's Scribble Bots workshop. The site publishes credits at `/creditos/`. Definitive activity WebPs take priority when available.

Run `uv run --with pillow python scripts/editorial-media.py` to audit coverage, source attribution, and decoding. Add `--download` to rebuild the catalog from the recorded URLs with curl and Pillow.

## Verification

- TypeScript, ESLint, and the production build passed. Next.js generated 1,593 static pages.
- The local export passed Playwright tests in Microsoft Edge at 390, 768, and 1366 px. Checks covered route loading, horizontal overflow, kit search and navigation, Fazer filters and saving, the original activity instructions and print link, local activity completion, and the signed-out Missions screen.
- Edge loaded and decoded all 336 WebPs from the static server. The image credits page listed 336 entries.
- Captured and reviewed screenshots at 390 and 1366 px for Início, Explorar, Fazer, the activity gallery, an activity detail, Missões, and Perfil. They are saved under `C:/Users/User/AppData/Local/hermes/cache/scratch/nerdout-final-shots`.
- The live provider helper writes account, avatar, and quest data. Signed-in avatar rendering and live mission invites, acceptance, and progress were outside this browser run under the no-database-write constraint. The provider was left unmocked.

The work is local to the website. No deployment, push, database write, or mobile edit was performed.
