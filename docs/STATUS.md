# Status

Last updated 25 December 2026. `FINDINGS.md` holds the evidence behind each item.

Play: `npm start`, then open http://localhost:5173. After changing code, run `npx vite build` and refresh.

## Real places against photos

| Item | Now in the game | Still off |
|---|---|---|
| Statesman House | Stepped round sandstone tower, lettered band, red outlines, columned porch | Height comes from an unconfirmed source |
| LIC Jeevan Bharati | Two faceted glass wings, blank red slabs, two cores, roof pergola with one round column | The red may be too strong |
| CP blocks | Paired columns, arched windows, stepped ends, wide white windows, roof plants, sign band outside | Shop fronts repeat |
| Kerbs | Bold yellow and black | |
| Regal | Blue letters on a white board, posters, dark red base | Trees hide much of the front |
| Rajiv Chowk | Walk in at any gate, buy entry, take a train, walk out elsewhere | Sizes and passages are ours |
| Petrol pumps | 12 pumps at their mapped places, with working fuel | Layouts are ours |
| Other landmarks | Hanuman Mandir, Bangla Sahib, Jantar Mantar, Agrasen ki Baoli, Palika Bazaar | Not compared with photos |

## Play-tested on 25 December 2026

These were run in the game by script, with screenshots of the main ones:

- Getting in and out of a car, auto and motorbike; filling up and repairing at a pump
- All four jobs, start to finish. Travel between stops was skipped in Cutting Chai, The Parcel and Lose the Sirens; the race was driven in full and won in 1:48
- Auto duty with several fares
- Police arriving on foot and by car, a chase, arrest, and being wasted
- Metro: entry, a ride to Barakhamba Road, and back up to the street
- Jaywalkers raising a hand

Frame time on this Mac (M5, 2600 × 2000 pixel window, High): 20 to 23 ms to draw and about 1.3 ms of game logic, so roughly 42 to 45 frames a second. The game lowers its resolution by itself if frames get slow. Low and Medium also run without errors; only Low was looked at on screen.

## Fixed during that test

- Patrol cars often never arrived. They now follow the road, use gaps, and officers get out and run if stuck. They reached the player in 12 to 22 seconds at all seven places tried
- White stripes in the hair of some people. The player is now a different character with more natural hair

## Not checked

- How the sound comes across: horns, engines, sirens
- Browsers other than the app's built-in one, and other computers
- Long sessions of more than a few minutes

## Known limits

- Overhead distant trees and shop interiors look simple up close
- Pedestrians share a small set of faces
- In the worst jams cars nudge past each other at walking pace, so that traffic never locks up
- The Nexon and Fronx are not modelled

## Added on 25 December 2026, second round

- Classic 350, Activa, Ola S1 and the DTC bus: looked at from several sides by day, the bus also after dark. Not ridden or driven since the rebuild
- Loading screen animation: checked on a test page, not on a slow connection
- Not started: Hindi street voices. Not rebuilt: Hanuman Mandir, Bangla Sahib, Jantar Mantar, Agrasen ki Baoli, Palika, charkha, flag
