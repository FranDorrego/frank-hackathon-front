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

## Walkthrough videos

The three videos on the landing (`public/videos/v{1,2,3}-{pt,en}.mp4`) are guided walkthroughs, not screen
recordings: they are rendered from `film.html` (`src/film/main.tsx`), a stage that draws the product UI as a
pure function of time using the same components and the case in `src/data/story.ts`.
`film.html` is not an entry of the production build.

The conversation in video 2 (and its short cut in video 1) follows a real conversation with the production
agent: case FH-00004, client Ana Ferreira, run on 2026-11-28. Every agent line in the Portuguese story is the
agent's own text, shortened with "…" where it was long, with the clause references it actually cited
(AUTO-6.1, AUTO-2.2, AUTO-6.5, AUTO-3.3). In that run the client said the photos would come later, so the video
shows the upload button the agent offered, not received photos. The English story is a faithful translation of
the same run, played by the English demo client. The collected fields and the summary come from the same case.
Clients, policies and insurer are fictitious.

Voiceover: `video/voiceover.py` generates one narration per video and language with the ElevenLabs API
(`eleven_multilingual_v2`; texts, model and voice in `video/narration.json`) and muxes it into the rendered mp4
(video stream copied, AAC audio starting at 0.5 s, padded to the video length). The voice files are written
outside the repo and are not committed; the key is read from `ELEVENLABS_API_KEY` or `--key-file` and is never
stored in the repo. The narration has not been applied to the published videos yet. With an empty `voice_id` the
script picks a voice from `GET /v1/voices`, which needs a key with the `voices_read` permission.

```bash
npm run dev                                   # serves the stage on :5173
python3 video/render.py 2 pt                  # needs playwright + ffmpeg; writes public/videos/v2-pt.mp4 and its poster
ELEVENLABS_API_KEY=... python3 video/voiceover.py v2-pt   # adds the narration (omit the name for all six)
```

Rendering again drops the audio track, so run `voiceover.py` after `render.py` (`--mux-only --audio-dir DIR`
reuses voice files already generated). Keep `public/videos/manifest.json` (video id to seconds) in sync with the
durations.
