# faizanarif.in — portfolio

A plain HTML/CSS/JavaScript rebuild of the Framer portfolio. There is no build step: what is in this folder is the website.

## What's inside

```
index.html                 Home page
airtel/ airtel-design-system/ chupachups/
quantivrisk/ skillhr/ verma-advocat/       Case studies
assignments/               M.Design assignments (password protected)
404.html                   "Page not found" page
assets/css/style.css       Main styles (colours, type, layout)
assets/css/case.css        Styles for the QuantivRisk case study
assets/js/main.js          Menu, animations, form, clock, password gate
assets/svg/                QuantivRisk charts, flows and wireframes
assets/fonts/              Overused Grotesk font (open source, OFL)
tools/download_images.py   Optional: copy all images off Framer's servers
CNAME                      Tells GitHub Pages to use faizanarif.in
.nojekyll                  Tells GitHub to serve files as-is
```

## Publish on GitHub Pages (free)

1. Create a **public** repository on GitHub (for example `portfolio`).
2. Upload everything in this folder to the root of the repository, including `CNAME` and `.nojekyll`. You can drag and drop in the browser under **Add file → Upload files**. Hidden files like `.nojekyll` may need `git`, or create it in the browser with **Add file → Create new file**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. On the same page, enter `faizanarif.in` as the **Custom domain** and save. The `CNAME` file already contains it.
5. At your domain registrar, replace the DNS records that point to Framer with:

   | Type  | Name | Value                  |
   |-------|------|------------------------|
   | A     | @    | 185.199.108.153        |
   | A     | @    | 185.199.109.153        |
   | A     | @    | 185.199.110.153        |
   | A     | @    | 185.199.111.153        |
   | CNAME | www  | YOUR-GITHUB-USERNAME.github.io |

6. When GitHub shows the DNS check as successful (minutes to a few hours), tick **Enforce HTTPS**.

## Before you cancel Framer: save the images

The pages currently load images and videos from Framer's image server (`framerusercontent.com`). They work as they are, but to be safe, copy them into the repo once:

```bash
python3 tools/download_images.py
```

This downloads about 210 files into `assets/media/` and updates every page to use them. Then commit and push. Use `--dry-run` to preview.

## Contact form

The form sends through [Web3Forms](https://web3forms.com) (free, 250 messages a month) to the inbox the access key was created for. Nothing to activate. If the service is ever down, visitors get a "Send it by email instead" link with their message filled in, addressed to Connect@Faizanarif.in. To change the inbox, create a new access key on web3forms.com and replace the `access_key` value in `index.html` (or `WEB3FORMS_KEY` in the generator).

## Motion and three.js

- `assets/js/gl.js` (three.js) draws the liquid background behind the hero and every case-study header, the portrait that changes from photo to illustration around the cursor, the project images that ripple and bend as you scroll, and the 3D particle sphere in the footer.
- `assets/js/main.js` runs the preloader (once per visit), smooth scrolling (Lenis), words that rise into place, the stacked project cards, the dot cursor, magnetic buttons, and the footer name that lifts under the cursor.
- Page-to-page transitions are pure CSS (`@view-transition`) and work in Chrome and Edge; other browsers simply load the next page.
- **Run `tools/download_images.py` before going live.** The WebGL image effects need the images on your own domain. Until then, any image that can't be used in WebGL falls back to the normal image, so nothing breaks.
- Everything respects the visitor's "reduce motion" setting, and touch devices get a lighter version (no cursor or image distortion).
- three.js 0.170 is built into `assets/js/gl.js` (licence in `assets/vendor/three-LICENSE.txt`) and Lenis 1.1 is in `assets/vendor/`, so no extra setup is needed.
- To change the WebGL effects, edit `tools/src/gl.js`, then rebuild `assets/js/gl.js`:
  `npm i three@0.170.0 esbuild && npx esbuild tools/src/gl.js --bundle --minify --format=iife --outfile=assets/js/gl.js`

## SEO (search engines and link previews)

Already built in:
- Every page has its own title, description, canonical link, and Open Graph / Twitter tags, so links shared on LinkedIn, WhatsApp, Slack or X show a proper preview card (`assets/og-image.jpg`, or the project cover for case studies).
- Structured data (schema.org JSON-LD) tells Google who you are: a `Person` with your job, city and social profiles, plus `WebSite`, `ProfilePage`, your project list and the FAQ on the home page, and a `CreativeWork` with breadcrumbs on each case study.
- `sitemap.xml` (home + 6 case studies, with images) and `robots.txt` that points to it.
- Favicons for every browser and phone (`favicon.ico`, `assets/icons/`, `site.webmanifest`).
- The assignments and the 404 page are set to `noindex`, so they stay out of Google. `/navigatorsrus/` redirects to your portfolio so old links don't break.
- One main heading per page, alt text on every image, and the page addresses are the same as on Framer, so anything Google already knows keeps working.

After the site is live on faizanarif.in:
1. **Google Search Console** — go to search.google.com/search-console, add a *Domain* property for `faizanarif.in` and verify it with the TXT record it gives you (add it at your domain provider, next to the GitHub DNS records).
2. In Search Console open **Sitemaps** and submit `https://faizanarif.in/sitemap.xml`.
3. Use **URL inspection** on the home page and click *Request indexing* (do the same for your main case studies).
4. **Bing Webmaster Tools** (bing.com/webmasters) — you can import the site straight from Search Console. This also covers DuckDuckGo and Yahoo.
5. Refresh link previews that were cached from the Framer site: LinkedIn Post Inspector (linkedin.com/post-inspector) and the Facebook Sharing Debugger.
6. Check the structured data with Google's Rich Results Test (search.google.com/test/rich-results).
7. Put `https://faizanarif.in` in your LinkedIn, Behance, Dribbble and Figma profiles. Those links help Google connect the profiles to you.

When you edit pages later: keep each page's `<title>` and `<meta name="description">` unique (about 50–60 and 120–160 characters), and add any new case study to `sitemap.xml`.

## Editing

- Text: open the `.html` file and edit the words directly.
- Colours and sizes: the top of `assets/css/style.css` (`--green`, `--dark`, etc.).
- New case study: copy `airtel/index.html` into a new folder and swap the image links.
- Assignments password: the page stores a SHA-256 hash of the password in `data-hash`. To change it, generate a new hash (for example run `echo -n "newpassword" | shasum -a 256`) and replace the value in each `assignments/**/index.html`. This keeps casual visitors out but is not real security: the images are still publicly reachable.

## Preview locally

You can now double-click `index.html` and everything works, including the three.js effects and the links between pages.
(Page-to-page slide transitions only run when the site is served, for example on GitHub Pages, or with `python3 -m http.server 8000` and then http://localhost:8000.)
