# richardzyang.github.io

Richard Yang's personal site: who I am, what I build (Rally first) and what I
share as @richardzyang. Plain Jekyll with hand-written layouts and one
stylesheet, deployed to GitHub Pages by `.github/workflows/jekyll.yml` on every
push to `master`.

## Run it locally

```bash
bundle install
bundle exec jekyll serve        # http://localhost:4000
# or, to check exactly what Pages will publish:
JEKYLL_ENV=production bundle exec jekyll build && python3 -m http.server -d _site 4000
```

## Where things live

| What | File |
| --- | --- |
| Name, email, nav, social links | `_data/profile.yml` |
| Projects on Work and the homepage | `_data/projects.yml` |
| Roles, education, skills, volunteering | `_data/experience.yml` |
| Creator intro, themes and curated posts | `_data/creator.yml` |
| Homepage | `index.html` |
| Work / Rally case study | `work/index.html`, `work/rally/index.html` |
| Content, About | `content/index.html`, `about/index.html` |
| Header, footer, cards, icons | `_includes/` |
| All styles (tokens at the top) | `assets/css/site.css` |
| Images | `assets/images/{photos,work,rally,og,icons}` |

## Updating content

**Add or change a project.** Edit `_data/projects.yml`. `featured: true` puts it
on the homepage too (three is the sweet spot). `image` is optional; without one
the card gets a typographic panel. Say what *you* did in `contribution`, and
whether it was a team project.

**Update experience.** Edit `_data/experience.yml`. `period` is free text, so
use whatever is accurate ("From April 2025", "2025 – 2026"). An optional `link`
turns the organisation's name into a link.

The CV is deliberately not published. If you want it back, add the PDF under
`cv/`, link to it from the About page, and remove `/cv/` from the About page's
`redirect_from`.

**Add curated posts.** In `_data/creator.yml`, add entries under `posts:` (the
format is in the comment at the top of that file). Save a still for each post
in `assets/images/posts/`. Posts appear on `/content/` as soon as there's one;
once there are three or more, the first three also replace the topic tiles on
the homepage. The
cards are static images that link out: no embeds, no autoplay, no third-party
scripts.

**Add YouTube.** Uncomment the `youtube` block in `_data/profile.yml` with the
exact channel URL. It then appears in the footer, the homepage link row and
`/content/`.

**Update Rally.** The homepage feature is in `index.html` (`#rally`) and the
case study is `work/rally/index.html`. The "Live" and "Next" lists near the
end of the case study are the ones to keep current.

### Images

Resize before committing (around 1200px wide for photos, 1600px for desktop
screenshots) and **strip metadata**: phone photos carry GPS location in their
EXIF. Re-exporting from Preview with "Remove location info", or any tool that
re-encodes the pixels, does the job. Use `loading="lazy"` for anything below
the first screen, and write alt text that says what the picture shows.

## Old URLs

`/projects/` redirects to `/work/`, and `/about_me/` and `/cv/` redirect to
`/about/`, via `redirect_from` in those pages' front matter. The old resume
PDFs have been removed, so their URLs now return the 404 page.

## Credits

The site was originally built on the [Hydejack](https://hydejack.com/) Jekyll
theme starter kit (GPL-3.0). The current design and code are original and
don't use the theme. `LICENSE.md`, `NOTICE.md` and `licenses/` are kept from
that starter kit for attribution. Brand icons are from
[Simple Icons](https://simpleicons.org/) (CC0). Fonts are Fraunces and
Instrument Sans from Google Fonts (SIL Open Font License). The Rally logo and
screenshots are Rally's own.
