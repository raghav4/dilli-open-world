# Dilli: open-world game plan

An open-world, third-person city game in the spirit of GTA: San Andreas, set in Delhi and played in the browser. It starts with Connaught Place (CP) and grows outwards one district at a time.

## 1. Where the map comes from

| Source | Used for | Can we ship it in a game? |
|---|---|---|
| **OpenStreetMap** | Roads, building footprints, floors, parks, metro gates, signals, bus stops | Yes, with the credit "© OpenStreetMap contributors" (ODbL licence) |
| **Procedural generation** (our code) | Facades, colonnades, trees, lamps, parked cars, shop signs | Yes, it is ours |
| **Google Open Buildings** (open dataset) | Better building heights, later | Expected yes (open licence), confirm the terms before use |
| **Your own photos of CP** | Real facade textures and landmark detail, later | Yes, if you took them |
| **Google Maps / Earth / Street View** | Looking at, for a feel of the place | **No.** Google's Map Tiles policy bars extracting, tracing, caching or offline use |

Shop signs use invented names, as GTA does, so a public release does not lean on real brands.

## 2. Technology

- **Three.js + Vite, in the browser.** Nothing to install for players, and it runs on this Mac. Unreal does not fit in the free disk space here.
- **The map pipeline is separate from the game.** `pipeline/build_world.mjs` turns raw map data into `public/data/world.json`. A new district is a new bounding box, and the same file could feed Unreal or Godot later.
- **Custom arcade physics.** The area is flat, so a light 2D rigid-body model with 3D visuals is quicker and easier to tune than a full physics engine.

## 3. What "realistic" can mean here

A small browser game can reach roughly the San Andreas era in shapes, with modern lighting on top. GTA V-level detail comes from large art teams: scanned materials, motion capture and thousands of hand-made models. The way to close that gap is to replace generated pieces with authored ones, landmark by landmark.

## 4. Roadmap

### Milestone 1: playable CP (this build)
- Real street layout of CP and its surroundings, about 2 km x 1.9 km
- White colonnaded blocks, office towers, Central Park and its flag, Jantar Mantar
- Walk, run, jump, punch; take any vehicle
- Auto-rickshaw, taxi, hatchback, SUV, bus, motorbike, police car
- Left-hand traffic, signals, pedestrians, horns
- Wanted level, police, busted / wasted
- Missions, mini-map, day and night, saving

Also done since: real Indian cars with HSRP plates, e-rickshaws, Rajiv Chowk metro with a ride, petrol pumps with fuel, chaotic traffic, motion-captured people. See `docs/STATUS.md`.

### Milestone 2: make it look like CP
- Authored vehicle models
- Photo-based facade textures
- Better heights from Open Buildings
- Hand-built landmarks: Hanuman Mandir, Regal, Agrasen ki Baoli, Bangla Sahib

### Milestone 3: make it a game
- Story missions with voiced characters
- Shops and interiors: Palika Bazaar
- Weapons and combat, garages, clothes, properties

### Milestone 4: grow the city
- Stream districts in and out: India Gate and Kartavya Path, Paharganj, Chandni Chowk and Red Fort, Karol Bagh
- Ride the metro between them
- Touch and gamepad controls, online hosting

## 5. Code layout

- `pipeline/`: map download query and world builder
- `src/world/`: ground, buildings, landmarks, props, sky
- `src/entities/`: vehicles, traffic, people, player, police
- `src/game/`: camera, HUD, map, missions
- `src/core/`: input, audio, maths helpers
