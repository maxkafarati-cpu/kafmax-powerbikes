# Kafmax Powerbikes

A one-page site for a powerbike brand. Scrolling rides a bike from a garage, through a tunnel, onto a long bridge at dusk.

**Live:** https://kafmax-powerbikes.maxkafarati.workers.dev

## What is on it

- A scroll-driven film in six chapters, with its own cut for phones, a rev bar and an optional engine sound
- A line-up of five concept bikes
- A turntable: three bodies, five colours, drag to spin, hold to rev
- An enquiry form that opens a filled-in WhatsApp message
- A calm version with still pictures for people who turn motion off

## How it works

The bikes, rider, garage, tunnel and bridge are 3D models written in code (`tools/`). They are filmed once on my computer with three.js, then packed into small picture files. Visitors only download the pictures, so the site runs on ordinary phones without live 3D. The engine sound is made in the browser with Web Audio.

The site itself is plain HTML, CSS and JavaScript in `public/`. Bike names, figures, colours and the WhatsApp number are at the top of `public/app.js`.

The bikes are concepts and the figures are samples.

## Filming again

```
npm install
npm run studio     # opens the studio on http://127.0.0.1:5190/tools/studio.html
npm run pack       # packs the frames in out/ into public/film
```
