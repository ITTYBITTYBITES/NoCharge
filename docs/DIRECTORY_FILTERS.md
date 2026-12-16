# Directory filter URLs

The Arcade, Tools, Guides and Experiences directories accept `category` and `tag`; Arcade also accepts `mode=single-player` or `mode=pass-and-play`, and Experiences accepts `availability=play`, `android` or `overview`. Printables accepts `category` and `tag` in its sheet search, and Discover accepts `section`, `category`, `tag` and `featured=1`. Directory sorting uses `sort=featured`, `newest` or `title`. Filter controls preserve unrelated query parameters and browser history. Unknown values are ignored, while legacy presentation aliases (such as `puzzles` and `puzzle`) resolve to the same published facet.

Filtered listings are client-side enhancements: prerendered pages and their normal item/category links remain available without JavaScript. Queries do not create new static pages or accounts. Card tag links are generated from published tags; build checks verify their destination has at least one matching item. Printable paper-size badges link to the Letter/A4 printing guide instead of pretending to be a tag filter.

The site strips queries from its manual GA4 page views, but GA4 property-level enhanced measurement can independently collect search terms or history changes; follow the owner checklist in `GA4_DIAGNOSTICS.md` before treating all Google traffic as query-free.
