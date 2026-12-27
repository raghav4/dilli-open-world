# Status

Last updated 27 December 2026. `FINDINGS.md` holds the evidence behind each item.

Play: `npm start`, then open http://localhost:5173. After changing code, run `npx vite build` and refresh.

## Real places against photos

| Item | Now in the game | Still off |
|---|---|---|
| Statesman House | Stepped round sandstone tower, lettered band, red outlines, columned porch | Height comes from an unconfirmed source |
| LIC Jeevan Bharati | Two faceted glass wings, blank red slabs, two cores, roof pergola with one round column | The red may be too strong |
| CP blocks | Paired columns, arched windows, stepped ends, wide white windows, roof plants, sign band outside | Shop fronts repeat |
| Kerbs | Bold yellow and black | |
| Regal | Blue letters on a white board, posters, dark red base | Trees hide much of the front |
| Rajiv Chowk | Walk in at any gate, buy entry, take a train one stop on either line, ride back | Sizes and passages are ours |
| The other metro stations | 39 entrances with the right name, a passage and the ride to Rajiv Chowk | No platforms or halls. 22 gates stand 1.5 to 9 m off their mapped point to clear buildings and roads |
| Petrol pumps and CNG | 19 pumps at their mapped places, four of them with CNG | Layouts are ours, and so are two of the four CNG places. South of Janpath there is no CNG |
| India Gate, canopy, War Memorial | Built on their mapped spots from photos | Figure under the canopy is a plain stand-in |
| Secretariat, Parliament, Hyderabad House | Mapped outlines, shapes from photos; fenced and guarded | Raisina Hill is flat; no national emblem |
| Other places of worship | Clean plain stone on the mapped outlines, closed | Sacred Heart Cathedral and Rakab Ganj do not look like the real ones yet |
| Hanuman Mandir, Bangla Sahib | Rebuilt from photos; seen from outside only | Heights judged by eye; the gurdwara's forecourt is level with the road |
| Jantar Mantar | All four kinds of instrument; climb the Samrat stair, walk down into its court | Small side instruments |
| Agrasen ki Baoli | 103 steps you can walk down to the water | Stone pattern |
| Palika Bazaar | Four gates at their mapped places | No market below |
| Charkha, national flag | Steel wheel and lions on granite; 63 m pole at its mapped place | Terrace size and direction |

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
- Not started: Hindi street voices

## Added on 25 December 2026, third round

- Doors open with a sound, drivers are pulled out and get up again, passengers wait before leaving, real people in the bus, steering skids less, knees in on the Classic 350
- The landmarks in the table above, each compared with photos side by side
- Places of worship closed and protected ([rules](CONTENT_RULES.md))
- Traffic follows the clock: calm at midday and at night, heavy at rush hour
- Walk-in shops with a directory and a bag, the Mahindra Thar and a detailed Porsche 911, made by another agent. Checked here: walking to a shop counter, both cars on the road, 12 seconds of live traffic, no errors
- Buying in all 20 shops, by script: 99 purchases covering all 60 items, eaten on the spot or taken away and eaten from the bag, shirts worn, stories read, too little money, exact money, saving and reloading. Real key presses and clicks were tried in one shop, Neel Looms
- Fixed from that test: New game during play kept the old money, bag and shirt; food at full health now says so before you pay; no more "+0 HP"; each food has its own shape in the hand instead of one brown box

Walk-tested by script: Samrat stair to the top, both court stairs down and up, the baoli to the bottom and back, the Palika steps, the charkha terrace, the flag's railing, and the closed gates of the gurdwara and Hanuman Mandir.

Frame time: the new landmarks add up to about 8 % where they stand (Jantar Mantar 70 to 76 ms, Central Park 67 to 71 ms). Both the old and the new build ran about three times slower in this test than in the one above; why was not looked into.

Not checked: sounds by ear, bus doors in live traffic, a police chase after the driving changes, the mouse being captured again after a shop closes (the app's browser does not capture it).

## Added on 25 and 26 December 2026, fourth round

- The map reaches India Gate, with measured building heights in place of invented towers, block letters, footpaths and canals
- Light poles fall after two or three hits; benches, bins and barricades go over at once
- Pumps fill the tank, and without money you can drive off without paying, which brings the police. Autos, taxis and buses fill up at green CNG machines only. The Lamborghini and the Porsche are filled and repaired free
- Police siren and light bar redone, brake and reversing lamps, hiding from the police (crouch, crowd, new shirt, other vehicle), taking a police vehicle
- Lifts near places of worship. Government buildings fenced, guarded and closed
- Blown-up cars burn down to bare rims, lose a wheel and throw torn tyres
- Exhaust flames above 120 km/h on the Lamborghini and the Porsche, and one of the two driving past every four to five minutes in the posh areas
- Nobody dies in a crash in the Lamborghini, the Porsche or the Defender. Knocks above 6.5 m/s fire driver, passenger and side airbags, a crash or blast leaves at least 30 health, and a wreck burns 20 seconds before it blows. You are helped out with 5 seconds left if you stay in. Other drivers of these cars get out too. Every other vehicle is as before (`src/entities/airbags.js`). Checked by script at 180 to 250 km/h, with a nearly dead car and low health, and under a train; the sound has not been heard
- Lamborghini Temerario, Fortuner Legender, a new Porsche 911 body and a sharper Thar, made by another agent
- Fixed on the way: the bigger map had put ordinary buildings on top of Bangla Sahib and drawn other places of worship as shops and offices

Checked by script on 26 December, with pictures of the visual parts:

- All 22 vehicle types blown up; flames start at 121 km/h and stop when braking below 116
- Filling up: both sports cars free, also with no money; petrol car charged; auto and taxi refused at petrol machines and filled at CNG; petrol car refused at CNG
- Sports cars turned up at all seven posh places tried, from CP to India Gate, and never in Paharganj. In heavy traffic they can pass a street away instead of right past you
- 24 spots beside places of worship: 15 gave a lift within 40 seconds; most of the others are quiet lanes
- Stealing petrol gives one star, taking a police car one star, and two stars were gone 18 seconds after getting out of sight

Not checked: any sound by ear, a long play session, how fast the bigger map runs on a weaker computer, the phone.

## Added on 26 December 2026, carts, cameras and the metro

- Hawkers' carts: a bump tips one and spills half its goods, a hard hit breaks it apart. Tested with a car and a scooter, with people standing there: they run. Three carts that stood on metro stairs are gone, 87 are left
- 155 CCTV cameras. Tested with 20 scripted chases: on lanes without cameras the police lost the player in 8 of 10, on roads with many cameras in 2 of 10. Numbers are in `FINDINGS.md`, section 18
- Metro: the bigger map had broken the ride back to Rajiv Chowk, which ended in the dark. Fixed, along with wrong names on every other station, trains that turned back at stations we do have, and seven gates that were blocked or got people stuck. All 49 gates walked in, the 39 station passages walked out again, all four trains ridden out and back
- Not checked: how the camera beep and the cart sounds come across, and long play with all of it together

## Added on 26 December 2026, phone page and small repairs

- Phones, tablets and windows under 900 points wide get a page that says to use a desktop (`src/start.js`). The game's files are not downloaded there. Checked at phone, tablet and sideways-phone sizes in the app's browser, not on a real phone or tablet
- Hyundai Creta with its facelift front, rear lights and alloys, made by another agent. Looked at from every side and driven
- Agrasen ki Baoli: a strip of paving hung over the steps, because the map lists the staircase as a footpath. Pavements are now cut open there
- The railway's overhead wires piled up into a black line on the skyline when seen from high up. They now fade out with distance
- `docs/banner.svg` at the top of the README is made from the loading screen's drawings by `node pipeline/draw_banner.mjs`

## Added on 26 December 2026, the story: arrival and Act 1

- Seven missions, from the empty taxi stand to stealing the taxi back. The game opens in Connaught Place, on the footpath by the Inner Circle, with full control from the first second. Ramu kaka phones after about ten seconds. (The first version opened with a camera flight over New Delhi station and a Metro ride. It was removed on the same day because the owner wants the game to open in CP) A revenge story: Sunny's elder brother was killed in his own taxi
- Phone calls (Q), Sunny's diary and later his brother's notebook (N), talking scenes with their own camera, story progress in the save, "Try again from…" after a failure, and the 9:40 train as a joke ending
- New places: the taxi stand and Ramu kaka's tea cart on the Inner Circle, three paperwork counters, and a tow yard with guards, swinging cameras and a gate that can be rammed (`src/world/nazar.js`)
- Older saves keep their money and place, and join at Ramu kaka's phone call. A save made part-way through the old station opening starts again in CP
- Every mission was finished in the workshop build by script with pictures of each scene. Long drives between stops were often skipped. Nobody has played it through by hand
- The escape in the slow taxi: patrol cars wrecked it every time at first. In that mission only, at most two follow, they do not ram, and they give up sooner (`easy` in `src/entities/police.js`). After that a clumsy scripted driver was arrested twice and got away the third time, with two thirds of the taxi's health left
- The race: won by a scripted driver in about two minutes, with the tow truck across the road on the last lap
- Fixed on the way: a dotted black line along the top of every marker ring, and walking directions that looped through junctions
- Not checked: any of the new sounds by ear, how hard it feels to a real player, long play. Lines are text only, with no voices

## Added on 26 December 2026, the story: Act 2 up to Pappu Crane

- Three missions: Meter Down (drive the brother's regulars, two bikes attack), Gaadi Uthao (wreck five tow trucks before dawn) and Pappu Crane (stop the car carrier on the Outer Circle, fight him, first name crossed out). Code in `src/game/act2.js`
- Nazar's men (`src/entities/gang.js`): they come in groups but take turns, cover up after two blows and hit back. Right click or K blocks; a block timed just before the blow lands makes a man stumble. Dropped sticks can be picked up. On motorcycles they ride beside you and swing. They walk round parked cars, and they never fight near a place of worship
- A boss guards himself. He is open for three blows after each swing he misses, or after a well-timed block, and his health bar turns gold. After a loss he is a little weaker
- New vehicles, only in the story: a tow truck and a two-deck car carrier (`src/entities/towTrucks.js`). Both belong to an invented company
- Streets empty at night: about 120 people around you at noon, 28 at 1 am, 16 at 4 am
- Fixed on the way: drivers' feet stuck out under every low car; a mission that changed the hour could remove the car you were sitting in; ramming Nazar's trucks counted as a crime
- Every mission was finished in the workshop build by script, with pictures of each scene. Some drives between stops were skipped by moving the car closer
- Difficulty, measured with a scripted fighter that never misses: three ordinary men take 8 to 24 seconds. Pappu takes about 20 seconds and two thirds of your health if you block 6 blows in 10, and beats you if you block 3 in 10 or fewer
- Not checked: any of the new sounds by ear, and how it feels to a real player. Nobody has played it by hand. Lines are text only

## Added on 27 December 2026, speed on older computers

- Graphics starts on Auto: the game times itself while loading and picks High, Medium or Low, and lowers it during play if needed. A setting you choose yourself is kept.
- Low draws 1.6 million triangles a frame instead of 8.7 million and takes less than half the time. Medium is lighter too. High is the same picture.
- On a slow computer the game no longer runs in slow motion.
- Not checked: a real Intel Mac, or any computer other than an M5. The numbers are in [FINDINGS.md](FINDINGS.md), section 19.

## Added on 27 December 2026

- **Trains.** 18 engines in the New Delhi yard can be driven, marked on both maps. The coaches cannot be entered, there are no passengers, and points cannot be chosen
- **Auto graphics.** Strong computers always start on High. Not tried on a real Intel Mac since the change
- **3D graphics switched off.** The game says how to turn them on and offers Try again, where it used to stop with an error. Checked in Chrome only, not in Firefox or Safari
- **Weapons, step 1.** Cricket bat, folding knife, katta and 9 mm pistol, bought from Billu's trunk on Middle Circle. Aiming, reloading, bullet holes, broken windows and flat tyres. Police shoot from three stars. Rules in [WEAPONS.md](WEAPONS.md), measurements in [FINDINGS.md](FINDINGS.md), section 22
- Not checked: any of the new sounds by ear, how aiming feels by hand, a real Intel Mac, Firefox or Safari. You cannot fire from a vehicle yet
- **More weapons:** hand grenade, Kar98 and M24 with a zoom scope, `Tab` for the next weapon, reloading by itself, a bar with the keys, a kick for somebody on the ground. Police are at 60% strength. The dead leave ₹4,000 to ₹8,000 and blood that spreads. See [FINDINGS.md](FINDINGS.md), section 24. Not checked: how the scope and the throw feel by hand
- **Street events** now and then (a fight, a snatcher, a hothead, bike racers, a quarrel between drivers, a happy man), with an off switch in the pause menu
- **Auto-rickshaw men** from every auto nearby attack the police as soon as they come for you, in missions and while you drive too: 60% with SCAR-Ls, grenades, pistols and kattas, the others with knives or bare hands. They are 80% stronger than an officer. See [FINDINGS.md](FINDINGS.md), section 25
- **SCAR-L** from Billu's trunk, key `0`. Aim with a tap on the right button (two fingers on a trackpad), zoom a scope with `Z` and `C`. Not checked: any of it by hand
- **A clip when police come close** plays only on the computer that has it in `src/sounds/local`; it is a TV clip, so it is not in the repository or the live game
- **Live directions** to any place on the map, with a new "Where to?" list: weapons, nearest petrol and CNG, sights, shops. See [FINDINGS.md](FINDINGS.md), section 23. Not checked: following them by hand on a long drive
- A new game starts with ₹10,00,000 (`PURSE` in `src/main.js`; it was ₹5,000), and a game saved before this gets the same sum added once; a second weapons seller stands about 12 m from the start, and the knife costs ₹200
