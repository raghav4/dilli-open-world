# दिल्ली (Dilli)

**Missed your turn on the Outer Circle? Congratulations, you're doing another lap.**

An open-world driving and walking game set in the heart of New Delhi. Built with Three.js. Runs entirely in your browser.

Drive through Connaught Place, weave through traffic, take an auto out on duty, or ditch the chaos and catch the Metro at Rajiv Chowk.

Real roads. Familiar landmarks. Questionable driving etiquette.

**Welcome to Dilli. 🇮🇳**

![Traffic on the Outer Circle](docs/shots/traffic-outer-circle.jpg)

## 🛺 Where to, boss?

- **Explore Central Delhi** — Roughly 2 km × 1.9 km of playable territory, covering the CP circles, Janpath, Jantar Mantar, Barakhamba Road and the edge of New Delhi railway station.
- **Drive like a local** — Autos, e-rickshaws, buses, motorbikes and familiar Indian cars, complete with HSRP number plates and vehicle damage.
- **Experience Delhi traffic** — If you've driven here, you already know.
- **Take the Metro** — Walk into Rajiv Chowk station and hop on a train.
- **Make a living** — Try four different jobs or take an auto out on duty.
- **Stay out of trouble** — There are petrol pumps. There are police. Plan accordingly.

## 🚀 Get behind the wheel

You'll need [Node.js](https://nodejs.org) 20.19 or newer and a reasonably capable graphics chip.

```bash
npm install
npm run build
npm start
```

Open **[localhost:5173](http://localhost:5173)** and hit the streets.

## 🎮 Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Walk or drive |
| `Mouse` | Look around |
| `F` | Enter or exit a vehicle |
| `Click` | Punch |
| `Shift` | Run |
| `Space` | Jump, climb or handbrake |
| `H` | Horn (essential) |
| `M` | Open map |
| `Esc` | Pause and view all controls |

> **Pro tip:** In Delhi, the horn is a form of communication.

## 🏗️ How we built Dilli

The streets are real. The rest is code.

The road network, building footprints and railway tracks come from OpenStreetMap. Everything from CP's iconic white colonnades to the cars circling them is generated procedurally by the code in this repository.

Curious about how it all works?

- [Project Status](docs/STATUS.md) — What works, what's broken and what still needs work.
- [Research & Findings](docs/FINDINGS.md) — The research and sources behind the city.

## 🛠️ Under the hood

### Development

```bash
npm run dev
```

Start the live development server at [localhost:5174](http://localhost:5174).

### Rebuilding the city

```bash
npm run world
```

This converts the raw OpenStreetMap data in `pipeline/raw/cp_osm.json` into the playable world in `public/data/world.json`.

The original Overpass query lives in [pipeline/query.overpassql](pipeline/query.overpassql).

## 📜 Licences & Credits

| Component | Licence |
|---|---|
| Source code | [MIT](LICENSE) |
| Map data | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright) |
| Characters (`public/people`) | Adapted from [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox), MIT |
| 3D engine | [Three.js](https://github.com/mrdoob/three.js), MIT |

The MIT licence does not cover `pipeline/raw/cp_osm.json` or `public/data/world.json`.

Full notices are available in [THIRD_PARTY.txt](public/THIRD_PARTY.txt).

Vehicle, fuel and place names belong to their respective owners. This is an independent fan project with no affiliation to those owners.

---

<div align="center">

### दिल वालों की दिल्ली ❤️

**Made with code, curiosity and an unreasonable amount of honking.**

⭐ If you enjoyed the ride, give the repo a star.

</div>
