# Top House Construction website

A static site (HTML, CSS and vanilla JS, no build step) for Top House Construction: decking first, then bathroom remodelling and handyman repairs, Auckland.

Styled after the agency house style (`../style-guide-era.md`, modelled on ERA Residence) in Cole's palette: deep navy (`#121D40`, from the navy logo version; confirm the exact hex), cool grey, orange `#FF914D` and white. Provenance, placeholders and contrast results are in **FACTS.md**.

## Open it

- **Quickest:** double-click `index.html`. It works from a file (the form will say it is not connected until you set it up).
- **Local server (recommended):** `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Folder map

| Path | What |
| --- | --- |
| `index.html` | The whole site (single page: hero, strip, intro, services, why, deck repair, quote includes, materials, bathrooms, one person, process, gallery, FAQ, contact). Copy from `COPY.md` |
| `CONFIRM-LIST.md` | Every `[CONFIRM WITH COLE]` claim on the page (dashed-orange placeholders), with what to do when Cole confirms or declines |
| `css/styles.css`, `css/fonts.css` | Styles (greys, colours and motion tokens are at the top of `styles.css`) |
| `js/config.js` | **The one place to connect the form** |
| `js/form.js`, `js/main.js` | Form logic; menu, reveals, parallax |
| `assets/brand/` | Logo: transparent PNG/WebP, SVG (orange and navy), icons. `assets/logo-navy.png` is the original recoloured to a navy background |
| `assets/img/` | Stock placeholder photos (see FACTS.md for sources and licences) |
| `tests/` | Playwright tests (form uses mocked network only) |

## Connect the quote form

The form posts to Formspree or Web3Forms. **Nothing is sent until you do this**, and until then the form shows a "not connected yet" message so no real request is ever made by accident.

Edit `js/config.js`.

### Option A: Formspree
1. Create a Formspree account and a new form. Copy its URL (like `https://formspree.io/f/abcdwxyz`).
2. In `js/config.js` set `provider: "formspree"` and `formspreeEndpoint` to that URL.
3. The honeypot field is already named `_gotcha`, which Formspree recognises.
4. Photo uploads on Formspree need a **paid plan**.

### Option B: Web3Forms
1. Get a free access key at web3forms.com (sent to the email it should deliver to).
2. In `js/config.js` set `provider: "web3forms"` and `web3formsAccessKey` to the key.
3. The honeypot is switched to the `botcheck` field automatically.
4. Photo uploads on Web3Forms need the **Pro plan**.

### Optional photo upload
Set `enableFileUpload: true` in `js/config.js` **only if** your plan supports uploads. The photo field then appears (JPG, PNG, WebP, up to `maxFileSizeMB`, default 5). When it is `false` the field is hidden and the form works as normal. The FAQ answer about photos still reads correctly either way.

### What the form does
Client-side validation (required: name, phone, email, service), error summary plus per-field messages linked with `aria-describedby`, a success panel, an error panel on failure, a honeypot (filled = silently ignored), and a disabled button while sending.

## Replace the placeholders

Search for `[` in `index.html` (and see the table in FACTS.md). Claims that need Cole's yes or no (LBP, materials, quote, deposit, guarantee and more) are listed separately in `CONFIRM-LIST.md`; search for `data-confirm`. Items to fill: email, opening hours, street address, real project photos in the gallery and services (replace `assets/img/*`), social links in the JSON-LD, and the domain.

**Domain:** replace `www.top-house-construction.example` everywhere (`index.html` canonical, Open Graph, Twitter and JSON-LD, `robots.txt`, `sitemap.xml`).

## Deploy to GitHub Pages

1. Create a new GitHub repository (for example `top-house-construction`).
2. Push this folder to `main`:
   ```
   git remote add origin https://github.com/<you>/top-house-construction.git
   git push -u origin main
   ```
3. In the repository: **Settings > Pages > Build and deployment > Deploy from a branch > `main` / `(root)`**. (Pages on a private repo needs a paid GitHub plan, so make the repo public or upgrade.)
4. The site appears at `https://<you>.github.io/top-house-construction/`. All links are relative, so it works under that sub-path. For a custom domain, add a `CNAME` file and set the DNS as GitHub describes, then update the domain placeholders above.

## Tests and checks

```
npm install
npx playwright test          # form, accessibility (axe, includes colour contrast), reduced motion, menu
node tools-shots.mjs         # screenshots into screenshots/ (needs the server running on port 8766)
npx lighthouse http://127.0.0.1:8766/ --chrome-flags="--headless=new --no-sandbox"
```

Playwright starts its own server on port 8766. The Playwright config uses the installed Google Chrome (`channel: 'chrome'`); run `npx playwright install chromium` and remove that line if you do not have it.

## Accessibility and motion

Skip link, visible focus, real headings, native `<details>` FAQ, labelled form fields, 16px+ inputs, and WCAG AA contrast throughout (orange is never used for small text on light backgrounds; buttons use navy text on orange). `prefers-reduced-motion` turns off reveals, parallax, magnetic pull and the scroll cue, and shows all content in its final state.
