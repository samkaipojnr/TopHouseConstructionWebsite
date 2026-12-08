# FACTS.md: Top House Construction

Provenance of everything on the site. If it is not listed under "Confirmed", it is a placeholder or generic draft copy.

## Confirmed facts

| Fact | Value | Source |
| --- | --- | --- |
| Business name | Top House Construction | Agency Chief brief (client: Cole) |
| Owner | Cole (first name only) | Agency Chief brief |
| Business type | General contractor, New Zealand | Agency Chief brief |
| Primary service | Decking (hero and main focus) | Agency Chief brief |
| Secondary services | Bathroom remodelling; handyman repairs (for example fixing holes in walls, moving doors, replacing windows) | Agency Chief brief |
| Service area | Auckland (no specific suburbs) | Sam, via Agency Chief, 3 Dec 2026 |
| Phone | +64 21 479 936, shown as "021 479 936", link `tel:+6421479936` | Sam, via Agency Chief, 3 Dec 2026 |
| Logo (original) | `assets/logo-original.png` (brief said 1024x1024; the file is 2000x2000 px, orange on solid black) | Supplied with the brief |
| Navy logo variant | Sam supplied a new logo version with a solid deep navy background (about `#121D40`) instead of black; same orange artwork. **Supplied 3 Dec 2026, via Agency Chief. The file itself was not available to us, so the exact navy hex is approximate and must be confirmed against Sam's file.** We recoloured the black background of the original to navy: `assets/logo-navy.png` (1024x1024). The site uses the transparent logo on navy sections (equivalent result). | Sam, via Agency Chief, 3 Dec 2026 |
| Brand orange | `#FF914D` (sampled from the logo file: RGB 255, 145, 77, the only non-black colour in it) | Measured from the logo |

## Placeholders (shown in [square brackets] on the site; none are invented)

| Placeholder | Where | Who supplies it |
| --- | --- | --- |
| `[Email address]` | Contact section, footer, JSON-LD `email` | Cole / Sam |
| `[Opening hours]` | Contact section, JSON-LD `openingHours` | Cole |
| `[Street address]`, `[Postcode]` | Footer, JSON-LD `address` | Cole (only if he wants an address shown; otherwise delete the lines) |
| LBP number / licence, company name and NZBN | Now `[CONFIRM WITH COLE]` items, not plain placeholders: trust strip (C04), FAQ 7 (C44), footer (C52, C53). See CONFIRM-LIST.md | Cole |
| Materials he builds with | Now `[CONFIRM WITH COLE]` items (C06, C20, C40). See CONFIRM-LIST.md | Cole |
| `[Project photo: ...]` tiles, `[Project caption: ...]`, `[Project caption intro: ...]` | Gallery section. Each tile's future alt text is in its `data-alt` attribute (from COPY.md section 14) | Cole (real photos of completed work) |
| `[Facebook page URL]`, `[Instagram URL]` | JSON-LD `sameAs`, footer | Cole (remove if none) |
| `[Street address, only if Cole wants it shown; otherwise delete]` | Footer | Cole |
| Form endpoint / access key | `js/config.js` (`[YOUR_FORMSPREE_FORM_ID]`, `[YOUR_WEB3FORMS_ACCESS_KEY]`) | Sam sets up the form service |
| Domain | `www.top-house-construction.example` in canonical, Open Graph, JSON-LD, robots.txt, sitemap.xml (a reserved `.example` placeholder domain) | Sam, once the domain is chosen |
| Stock photos | See below | Replace with Cole's own project photos |

## Site copy (conversion copy from COPY.md, 7 Dec 2026)

All visible wording now comes from `COPY.md` (Ad Strategist & Copywriter, 7 Dec 2026, for Agency Chief), used word for word. The one exception is the H1. Agency Chief chose the SEO alternative "Auckland deck builders: built properly, quoted clearly" instead of COPY.md's main headline "A deck you'll love. A quote you'll understand." That line is still used, as the footer tagline.

- **Claims that need Cole:** every `[CONFIRM WITH COLE: ...]` marker is on the page as a dashed-orange `.confirm` placeholder with a visible "[Confirm: ...]" note, so none is presented as fact. There are 53, listed with selectors, line numbers and confirm/decline actions in **CONFIRM-LIST.md**. Do not launch with any still showing.
- **Meta description:** COPY.md's fallback is live, because the preferred one claims "detailed written quotes" and "a tidy site" (CONFIRM-LIST.md P01).
- **Held back until confirmed:** the 4th trust-strip item, "Written quote" (P02), and the reviews slot (P03, commented out in `#gallery`).
- **Not on the site at all:** the reference-only price ranges (COPY.md section 19). No dollar figures appear anywhere.
- **Material pros and cons** (`#materials`) are general trade guidance, attributed in COPY.md to SF Building, ArchiPro (Superior Renovations), Ashford Build and Deck Builders North Shore. A visible note on the page says so.
- **Building consent:** the wording is soft. It states no rules, heights or legal advice.
- **Unconfirmed lines kept from Agency Chief's choices:** the H1 "built properly, quoted clearly", "Get a free quote" and the trust-strip "Free" are as briefed. Cole should still approve the "free" wording (C03, C48, C49).

Section order (COPY.md section 1): hero, trust strip, intro, services, why, **deck-repair** (new), **quote-includes** (new), **materials** (new), **bathrooms** (new), **one-person** (new), process, gallery, FAQ (10), contact, footer.

No testimonials, ratings, statistics, years in business, prices, guarantees or credentials are stated as fact anywhere.

## Images (all openly licensed STOCK PLACEHOLDERS, not Cole's work)

Downloaded locally from Pexels (Pexels License: free for commercial use, no attribution required, but attribution is recorded here). Alt text states "(stock photo placeholder)" and never implies the work is Cole's. The site shows a visible `[Placeholder: ...]` note under the services. Replace all of these with Cole's own photos before launch.

| File | Used for | Photographer | Source URL | Licence |
| --- | --- | --- | --- | --- |
| `assets/img/hero-deck.webp`, `hero-deck-mobile.webp`, `deck-card.webp`, `og-image.jpg` (background) | Hero, social share image | Stradbroke Island Coastal Homes | https://www.pexels.com/photo/modern-patio-with-open-wooden-deck-and-furniture-37588542/ | Pexels License https://www.pexels.com/license/ |
| `assets/img/deck-feature.webp` | Decking feature | Curtis Adams | https://www.pexels.com/photo/wooden-deck-with-table-and-chairs-12700434/ | Pexels License |
| `assets/img/bathroom.webp` | Bathroom card and the `#bathrooms` section (same stock image, same placeholder alt) | Alex Tyson | https://www.pexels.com/photo/interior-of-a-modern-bathroom-19991843/ | Pexels License |
| `assets/img/handyman.webp` | Handyman card | Ksenia Chernaya | https://www.pexels.com/photo/crop-person-screwing-door-hinge-5691502/ | Pexels License |

Processing: resized, cropped and converted to WebP/JPEG only. The photos were not taken in Auckland. Some show overseas or non-NZ homes, so real photos matter before launch.

Unsplash was tried first, but its download links are bot-protected from this environment, so Pexels was used.

## Fonts

Self-hosted Latin subsets, SIL Open Font License, via Google Fonts:

- **Anton** (Vernon Adams / The Anton Project Authors) for all display headings, section titles, menu titles and large numbers. A heavy condensed grotesque, chosen to sit closer to the logo wordmark than the previous thin Didone (Bodoni Moda). Licence: `fonts/anton-OFL.txt` (SIL OFL 1.1). Files: `fonts/anton-400-latin.woff2` and `fonts/anton-400-latin-ext.woff2`.
- **Plus Jakarta Sans** (400 and 700) for body, UI, labels and buttons. Kept for readability.

The orange script accent (Great Vibes) was dropped: a formal script clashed with the construction headings. Accent words such as "straight", "properly", "projects", "questions" and "quote" stay highlighted in orange, but they now use the same Anton font and uppercase treatment as the rest of the heading.

## Logo files (made from the supplied logo)

| File | What |
| --- | --- |
| `assets/logo-original.png` | Supplied original (orange on solid black). Unchanged. |
| `assets/logo-navy.png` | 1024x1024. Original artwork with the black background recoloured to navy `#121D40` (orange untouched). Stand-in for Sam's navy file, which we could not open. |
| `assets/brand/logo-orange.png` / `.webp` | Transparent background, orange `#FF914D`. For dark sections. Alpha was recovered from the black background (alpha = red channel / 255), so edges are clean. |
| `assets/brand/logo-orange.svg` | Traced with potrace, orange. Traces cleanly (checked on dark and light). |
| `assets/brand/logo-dark.svg` / `.png` | Same shape in navy `#121D40`, for light backgrounds. (Orange `#FF914D` is only 2.2:1 on white, so a navy version is provided.) |
| `assets/brand/icon-512.png`, `apple-touch-icon.png`, `favicon.ico` | Roofline mark on navy. |

The logo is used as supplied (tidied and traced only), so **Cole/Sam should approve it**. The SVG is a trace of the raster, so tiny shape differences from the original artwork are possible.

## House style choices

The header is panel-free: no navy tile behind the logo and no navy panel behind the desktop menu. "Get a free quote" and "Call Cole" sit above the menu links. A stronger top gradient on the hero, plus text-shadow on the links, keeps them readable over the photo. The corner logo is hidden at the top of the page (the hero already shows a large logo) and appears once you scroll. Over light sections the header switches to the navy logo and navy text; over dark sections it stays orange and white.

Follows `/workspace/website/style-guide-era.md`: fixed logo tile top-left and stacked nav top-right (solid deep-navy tiles for guaranteed legibility on photos), uppercase Anton headlines with an orange accent word in the same font, arch-overlap into the intro band, rising-fill buttons, two-line link hover, image scale-on-hover, scroll reveals, gentle hero parallax (max 8%) and a magnetic hero CTA (desktop only), full-screen mobile menu with focus trap. All of it is disabled or shown in its final state under `prefers-reduced-motion`.

### Palette (navy scheme, updated 3 Dec 2026 to match Sam's navy logo; includes greys)

Replaces the earlier black/charcoal scheme. The navy hex `#121D40` is approximate (see the logo row above): change `--navy-900` in `css/styles.css` once Sam's file confirms it. The other navy tints and the cool greys are derived and tested against it.

| Token | Hex | Use |
| --- | --- | --- |
| Orange | `#FF914D` | Brand accent, sampled from the logo. Buttons (navy text, 7.4:1), accents on navy. |
| Deep orange | `#A84300` | Orange text on light sections (6.1:1 on white, 5.5:1 on grey-50, 5.1:1 on grey-100). |
| Ink orange | `#8A3600` | Orange text on mid-grey (5.7:1). |
| Navy 950 | `#0B1229` | Darkest navy: header tiles, footer. |
| Navy 900 | `#121D40` | Brand navy: hero, dark sections, body text on light sections. |
| Navy 800 | `#1B2850` | Lighter navy: cards on navy. |
| Navy 700 | `#25345F` | Lightest navy: trust strip, card hover. |
| Grey 50 | `#F3F5F8` | Light section background, form card (cool grey). |
| Grey 100 | `#E8ECF1` | Alternate light section background (services, FAQ). |
| Grey 200 | `#D3D9E1` | Mid-grey section background (process). |
| Grey 300 | `#B3BCC9` | Secondary text on navy (8.6:1 on navy 900), dividers. |
| Grey 400 | `#8591A3` | Input borders and dashed placeholders (3.2:1 non-text). |
| Grey 500 / 600 / 700 | `#55627A`, `#455168`, `#343F55` | Secondary text on white / light greys / mid-grey (all above 5.6:1). |

Section rhythm: navy hero photo, navy-700 strip, light-grey intro (arch), grey-100 services (white cards), navy "why" (navy-800 cards), mid-grey process, light gallery, grey-100 FAQ, navy contact (light form card), deepest-navy footer.

## Contrast table (WCAG 2.x, computed)

| Pairing | Colours | Ratio |
| --- | --- | --- |
| Navy button text on orange | `#121D40` on `#FF914D` | 7.4:1 |
| White text on orange (NOT used: fails) | `#FFFFFF` on `#FF914D` | 2.2:1 |
| Orange on navy 900 / 800 / 950 | `#FF914D` on `#121D40` / `#1B2850` / `#0B1229` | 7.4 / 6.4 / 8.3:1 |
| Orange on white (NOT used for text: fails) | `#FF914D` on `#FFFFFF` | 2.2:1 |
| Deep orange on grey-50 / grey-100 / white | `#A84300` on `#F3F5F8` / `#E8ECF1` / `#FFFFFF` | 5.5 / 5.1 / 6.1:1 |
| Ink orange on grey-200 | `#8A3600` on `#D3D9E1` | 5.7:1 |
| Off-white on navy 900 | `#F3F5F8` on `#121D40` | 15.1:1 |
| Grey-300 on navy 900 / 800 / 700 | `#B3BCC9` on `#121D40` / `#1B2850` / `#25345F` | 8.6 / 7.5 / 6.3:1 |
| Navy on grey-50 | `#121D40` on `#F3F5F8` | 15.1:1 |
| Grey-600 on grey-50 / grey-100 / grey-200 | `#455168` on `#F3F5F8` / `#E8ECF1` / `#D3D9E1` | 7.3 / 6.7 / 5.6:1 |
| Grey-500 on white | `#55627A` on `#FFFFFF` | 6.2:1 |
| Grey-700 on grey-200 | `#343F55` on `#D3D9E1` | 7.4:1 |
| Input border (non-text, needs 3:1) | `#8591A3` on `#FFFFFF` | 3.2:1 |

The automated axe check (WCAG 2.1 A/AA, includes colour contrast) passes with zero violations; text over the hero photo sits on a navy scrim (white text about 6:1 or better in the lightest photo areas).

## Checks run

See README for how to re-run. Results are in the build report: Playwright tests (form validation, mocked success and error, honeypot, both providers, upload toggle, axe WCAG A/AA including colour contrast, reduced motion, mobile menu) and Lighthouse.
