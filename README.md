# SBG India website – front-end export

Exported from the public site https://sbgindia.com on 2026-12-26, for demo use.

- `site/` – the site as served: pages, compiled JS/CSS, images, video and fonts.
- `web/src/` – original React/TypeScript source, recovered from the site's published source maps.
- `packages/shared/src/` – shared schemas, constants and helpers, recovered the same way.

## Run the demo

    python -m http.server 8080 --directory site

Then open http://localhost:8080

## Not included

The API/back end, database, admin data, package.json and build config are not public,
so they are not here. Features that call `/api` (enquiry form, login, admin) do not work
in the demo, and `web/` does not build without adding a package.json and Vite config.
Files used only for types, and some stylesheets, may be missing from the recovered source.
