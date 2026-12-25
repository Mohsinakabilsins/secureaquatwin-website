# SecureAquaTwin website

Pitch website for the Final Year Project "SecureAquaTwin", Department of CS & IT, UET Peshawar.
Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion and three.js.

**Live: https://secureaquatwin.vercel.app** | 3D twin: https://playcanv.as/p/wuFsic8v/

## Run it
```bash
npm install
npm run dev      # http://localhost:3000
```

## Change text, numbers and links
Everything is in `lib/content.ts`. These are still empty (`null`):

| Setting | What to add |
|---|---|
| `links.paper` | the paper PDF, for example `/downloads/paper.pdf` (put the file in `public/downloads`) |
| `links.demoVideo` | the demo video link |
| `team.members[].photo` | photos, for example `/images/mohsin.jpg` (put them in `public/images`) |

## Pages
- `/` pitch page, `/twin` 3D digital twin, `/research` method, results and limits, `/pitch` 8 slides (arrow keys, buttons or swipe)

## The digital twin
The 3D app runs on PlayCanvas (`links.twinEmbed`) and loads only after a click. Below 1264 px of width the button opens it in its own tab.

## Data
- `public/story.json`: houses, pipes and one example event for the 3D scroll story in `components/story`. If 3D is not available, pictures take its place.
- `lib/network.json`: the E-block network and one simulated event (seed 100147 of the 500-release test), exported from the EPANET model.
- `public/downloads/secureaquatwin-results.csv`: baseline results for all 7 test conditions. All releases are EPANET runs.

## Deploy
Vercel detects Next.js by itself. Every push to `main` goes live. Set `NEXT_PUBLIC_SITE_URL` only if you add your own domain.
