# Shree Balaji Granites – new website

React + TypeScript + Vite build of the redesigned site.

## Run

    npm install
    npm run dev      # http://127.0.0.1:5183
    npm run build    # production files in dist/

## Pages

Home, Stones, Stone detail, Compare, Visualizer, Upload your room, Where to use
(+ one page per use), Gallery, Our factory, Contact, Legal disclaimer.

## Content

- `src/data/stones.json` – the 14 stones, photos and indicative lab values, taken from sbgindia.com.
- `src/data/site.json` – phone, WhatsApp number, email, address, map.
- `src/data/uses.json` – FAQs per use. `src/data/legal.json` – legal disclaimer text.
- `public/m/` – stone photos. `public/img/` – room, hero and factory media.

## Notes

- There is no back end. The enquiry form builds a message and opens WhatsApp or email.
- Room previews are drawn illustrations textured with each stone's close-up photo.
- Uploaded room photos never leave the visitor's device.
