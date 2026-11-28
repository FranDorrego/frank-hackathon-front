# Frank Hackathon — Claims Assistant (front end)

Vite + React + TypeScript front end of an AI claims-intake assistant, built for the
**FRANK Hackathon (Software Engineer track)** by Franco Dorrego.

> Independent project — **not a FRANK product** and not affiliated with FRANK; FRANK's logo and
> brand are not used. All clients, policies and the insurer are **fictitious**.

Live: **https://frank.arducloud.com** · Back end and agent harness:
[`frank-hackathon-back`](https://github.com/FranDorrego/frank-hackathon-back) · n8n flows:
[`frank-hackathon-n8n`](https://github.com/FranDorrego/frank-hackathon-n8n).

## Three surfaces

- **Landing = sales page + presentation** (`src/pages/Landing.tsx`): full-screen dark hero
  (ArduMaker style) with an animated intake, problem, solution in three steps, **live demo chat**
  (`#demo`), advisor panel, isolation diagram, before/after, how it is built, **real eval results**
  read from `/api/evals/latest` (failures included), the three videos with a PT/EN switch, and a
  visible "independent project / fictitious data" footer. It can be scrolled top to bottom like slides.
- **Live demo chat** (`src/components/ChatDemo.tsx`): pick a fictitious client and a scenario,
  talk to the real agent; replies stream over SSE (POST + `ReadableStream`), tool activity is
  shown ("checking the policy…"), the upload button appears when the agent asks for a document,
  and a card with the case number links to the panel.
- **Advisor panel** (`src/pages/panel/*`): login (JWT), live cases table (polling every 4 s, new
  rows highlighted), case detail (data, summary, cited clauses, transcript, files, agent trace,
  PDF/JSON download, chat with the case RAG, status changes), clients (onboarding with phone + PDF
  contract, ingestion status, chat with the client's RAG).

## Design

Tokens come from the ArduMaker design system (`ardumaker-front-base`): the same HSL values for
background/foreground, the primary blue `hsl(214 100% 50%)`, muted, border, radius, the dark
theme used for the hero and dark sections, the system font stack and the aurora/gradient hero
motion. FRANK's site was used only as a tone reference (calm, clear, lots of air). See
`src/styles/tokens.css` and `tailwind.config.ts`. AA contrast, visible focus, `prefers-reduced-motion`
respected, videos lazy-loaded (`preload="none"`), no heavy dependencies (React, router, icons).

## i18n

Portuguese (pt-PT) by default, English alternative: `src/i18n/pt.json`, `src/i18n/en.json`.
Language comes from `?lang=`, then the saved choice, then `pt`.

## Run

```bash
npm ci
npm run dev        # http://localhost:5173, proxies /api to http://127.0.0.1:8000
npm run build      # type-check + production build in dist/
```

Production: the ArduMaker git app runs `npm ci && npm run build`; nginx serves `dist/` and
proxies `/api` to Django (SSE-friendly, no buffering).

## Videos

Put the six MP4 files in `public/videos/` (`v1-pt.mp4`, `v1-en.mp4`, `v2-…`, `v3-…`) and mark
them as available in `public/videos/manifest.json`; missing ones show "coming soon".

## Known limits

- The demo advisor login is public (demo data only); the panel is shared by all visitors.
- The live case list polls every 4 s (the back end also exposes an SSE stream).

## Story film

The landing shows one narrated story film per language (`public/videos/film-{pt,en}.mp4`, 100 s): the
accident, what the client sees on WhatsApp and what the advisor receives. It is an illustrated
walkthrough, not a screen recording: `film.html` (`src/film/story.tsx`) draws every frame as a pure
function of time with the seeded demo data (`src/data/story.ts`). `film.html` is not an entry of the
production build.

```bash
npm run dev                                        # serves the stage on :5173
python3 video/sfx.py                               # synthesises the sound-effects track (numpy), once
python3 video/render.py film pt                    # needs playwright + ffmpeg; 1440p, writes film-pt.mp4 and its poster
python3 video/render.py film en
ELEVENLABS_API_KEY=... python3 video/voiceover.py tour-pt tour-en   # narrator of the self-presentation (public/voice)
ELEVENLABS_API_KEY=... python3 video/voiceover.py film-pt film-en   # adds the narrator
```

Narration lives in `video/narration.json` under `film`: one text per scene with its start time. The same
texts are the subtitles drawn on the film, so the video is understandable without sound. `voiceover.py`
generates one voice file per scene, speeds a segment up by at most 1.15x if it is longer than its scene, and
muxes without re-encoding the video, keeping the sound-effects track under the voice. The key is read only from the environment or `--key-file`. The older
three-part walkthrough stage (`?v=1|2|3`) is still in `src/film/main.tsx` but is no longer published.

## Self-presentation

"Start the self-presentation" on the first slide makes the page present itself (`src/components/Tour.tsx`):
a short check for sound and full screen, then every slide in turn with a narrator and captions, the film
in between, ending on the credits. Sentences live in `src/data/tour.json`. The narrator plays recorded files
from `public/voice/<lang>/` when `public/voice/manifest.json` lists the language, the browser's own voice
otherwise, and timed captions when the device has no voice. Any key, wheel or the Stop button ends it.
The credits photo is `public/franco.jpg` if present, else the GitHub avatar.
