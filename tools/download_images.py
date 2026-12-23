#!/usr/bin/env python3
"""
Download every image/video the site loads from Framer's CDN (framerusercontent.com)
into assets/media/, then rewrite the HTML to use the local copies.

Run it once from the repository root, BEFORE you cancel your Framer plan:

    python3 tools/download_images.py            # download + rewrite
    python3 tools/download_images.py --dry-run  # just list what it would do

Only uses the Python standard library. Safe to run more than once.
"""
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MEDIA = os.path.join(ROOT, "assets", "media")
PATTERN = re.compile(r"https://framerusercontent\.com/(?:images|assets)/([A-Za-z0-9_\-]+\.[A-Za-z0-9]+)(\?[^\"')\s]*)?")
DRY = "--dry-run" in sys.argv
try:
    with open(os.path.join(ROOT, "CNAME"), encoding="utf-8") as _c:
        SITE = "https://" + _c.read().strip()
except OSError:
    SITE = "https://faizanarif.in"
ABS_BLOCKS = re.compile(r'<script type="application/ld\+json">.*?</script>|<meta (?:property|name)="(?:og|twitter):image[^"]*" content="[^"]*">', re.S)


def page_files():
    for dp, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "tools", "media")]
        for f in files:
            if f.endswith((".html", ".css")) or f == "sitemap.xml":
                yield os.path.join(dp, f)


MAX_BYTES = 95 * 1024 * 1024  # GitHub refuses files over 100 MB; bigger ones stay on Framer


def scale_of(url):
    """The ?scale-down-to= size a page asks for; None means the original (largest) file."""
    m = re.search(r"scale-down-to=(\d+)", url)
    return int(m.group(1)) if m else None


def download(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return True
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (portfolio asset backup)"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                size = int(r.headers.get("Content-Length") or 0)
                if size > MAX_BYTES:
                    print(f"   skipped: {size // (1024 * 1024)} MB is too big for GitHub, keeping the Framer link")
                    return False
                data = r.read()
            if len(data) > MAX_BYTES:
                print("   skipped: too big for GitHub, keeping the Framer link")
                return False
            with open(dest, "wb") as out:
                out.write(data)
            return True
        except Exception as e:  # noqa: BLE001
            print(f"   retry {attempt + 1}: {e}")
            time.sleep(2)
    return False


def main():
    files = list(page_files())
    if not DRY:
        os.makedirs(MEDIA, exist_ok=True)
    urls = {}
    for p in files:
        with open(p, encoding="utf-8") as fh:
            for m in PATTERN.finditer(fh.read()):
                # the same picture is used at several sizes: keep the largest one any page asks for
                name, url, old = m.group(1), m.group(0), urls.get(m.group(1))
                if old is None or (scale_of(old) is not None and (scale_of(url) is None or scale_of(url) > scale_of(old))):
                    urls[name] = url
    print(f"Found {len(urls)} files on framerusercontent.com in {len(files)} pages")

    failed = []
    for i, (name, url) in enumerate(sorted(urls.items()), 1):
        print(f"[{i}/{len(urls)}] {name}")
        if not DRY and not download(url, os.path.join(MEDIA, name)):
            failed.append(name)

    if DRY:
        return
    ok = set(urls) - set(failed)
    for p in files:
        with open(p, encoding="utf-8") as fh:
            src = fh.read()
        if os.path.basename(p) == "404.html":
            prefix = "/assets/media/"
        else:
            prefix = os.path.relpath(MEDIA, os.path.dirname(p)).replace(os.sep, "/") + "/"
        absolute = SITE + "/assets/media/"
        sub_abs = lambda txt: PATTERN.sub(lambda m: absolute + m.group(1) if m.group(1) in ok else m.group(0), txt)
        # Share images and structured data must keep full https:// addresses
        src2 = sub_abs(src) if p.endswith(".xml") else ABS_BLOCKS.sub(lambda m: sub_abs(m.group(0)), src)
        new = PATTERN.sub(lambda m: prefix + m.group(1) if m.group(1) in ok else m.group(0), src2)
        if new != src:
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(new)
    print(f"\nDone. {len(ok)} files saved to assets/media and pages updated.")
    if failed:
        print("These could not be downloaded (pages still point to Framer for them):")
        for f in failed:
            print("  -", f)


if __name__ == "__main__":
    main()
