"""Renders the walkthrough videos from the time-driven stage at /film.html.

Usage (with `npm run dev` serving on 5173):  python3 video/render.py 1 pt
Steps the stage frame by frame in headless Chrome and pipes JPEG frames to ffmpeg.
Writes public/videos/v{n}-{lang}.mp4 and a poster .jpg. Requires playwright and ffmpeg.
"""
import asyncio, os, subprocess, sys
from playwright.async_api import async_playwright

FPS = 30
POSTER_AT = {"1": 3.0, "2": 31.0, "3": 36.0, "film": 5.9}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "videos")
BASE = os.environ.get("STAGE_URL", "http://127.0.0.1:5173/film.html")
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")


async def main(v: str, lang: str) -> None:
    name = f"film-{lang}" if v == "film" else f"v{v}-{lang}"
    final = os.path.join(OUT, f"{name}.mp4")
    tmp = os.path.join(OUT, f".tmp-{name}.mp4")
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        page = await browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=2 if v == "film" else 1)
        await page.goto(f"{BASE}?v={v}&lang={lang}", wait_until="networkidle")
        await page.evaluate("document.fonts.ready")
        await page.wait_for_timeout(400)
        dur = await page.evaluate("window.__dur")
        ff = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
             "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp],
            stdin=subprocess.PIPE,
        )
        for i in range(int(dur * FPS)):
            await page.evaluate("t => window.__setT(t)", i / FPS)
            ff.stdin.write(await page.screenshot(type="jpeg", quality=95))
        ff.stdin.close()
        if ff.wait() != 0:
            raise SystemExit("ffmpeg failed")
        sfx = os.path.join(OUT, ".sfx.wav")
        if v == "film" and os.path.exists(sfx):  # sound effects from video/sfx.py
            mixed = tmp.replace(".tmp-", ".tmp-a-")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-i", sfx, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                            "-c:a", "aac", "-b:a", "128k", "-t", str(dur), "-movflags", "+faststart", mixed], check=True)
            os.replace(mixed, tmp)
        os.replace(tmp, final)
        await page.evaluate("t => window.__setT(t)", POSTER_AT[v])
        await page.screenshot(path=os.path.join(OUT, f"{name}.jpg"), type="jpeg", quality=82)
        await browser.close()
    print(final, dur)


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2]))
