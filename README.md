# Kafmax Powerbikes

A one-page showcase of six real superbikes. Scrolling plays real footage: a rider at night, the key, the throttle, the city, a tunnel, and the open road in the morning.

**Live:** https://kafmax-powerbikes.maxkafarati.workers.dev

## What is on it

- A scroll-driven film made from real motorcycle footage, with its own crop for phones and a recorded engine sound you can switch on
- Real photos of a Ducati Panigale V4 SP2, BMW S 1000 RR, Kawasaki Ninja H2 Carbon, Honda Fireblade SP, Suzuki Hayabusa and Yamaha R1
- A side-by-side comparison of any two
- An enquiry form that opens a filled-in WhatsApp message
- A calm version with still pictures for people who turn motion off

## How it works

Plain HTML, CSS and JavaScript in `public/`. The bikes, their figures and the WhatsApp number are at the top of `public/app.js`. The film is a set of webp frames packed into one file by `tools/pack.mjs`, roughest frames first, so it starts playing before the whole file arrives.

Photo, film and sound sources are in [CREDITS.md](CREDITS.md). This is an independent showcase, not a dealer or partner of any maker.
