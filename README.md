<a href="https://raghav4.github.io/dilli-open-world/"><img src="docs/banner.svg" alt="दिल्ली, an open world in New Delhi" width="100%"></a>

# दिल्ली (Dilli)

**Missed your turn on the Outer Circle? Congratulations, you're doing another lap.**

An open-world driving and walking game set in the heart of New Delhi. Built with Three.js. Runs entirely in your browser.

Drive through Connaught Place, weave through traffic, take an auto out on duty, or ditch the chaos and catch the Metro at Rajiv Chowk.

Real roads. Familiar landmarks. Questionable driving etiquette.

**Welcome to Dilli. 🇮🇳**

### [▶ Play it now](https://raghav4.github.io/dilli-open-world/)

Nothing to install. You need a desktop or laptop with a keyboard and mouse.

<img src="docs/shots/chase.gif" alt="A night chase down Barakhamba Road, with police cars behind and flames from the exhaust" width="100%">

## 🛺 Where to, boss?

- **Explore Central Delhi** — About 3.3 km × 4 km, from New Delhi railway station through Connaught Place to India Gate and the Secretariat.
- **Drive like a local** — 23 vehicles, from e-rickshaws to a Lamborghini, with HSRP number plates and damage that shows.
- **Experience Delhi traffic** — Calm at noon, chaos at rush hour. If you've driven here, you already know.
- **Drive a train** — Climb into an engine in the New Delhi yard and take it over Minto Bridge.
- **Take the Metro** — Walk into Rajiv Chowk, hop on a train to the next stop, and ride back.
- **Follow a story** — Your brother drove a kaali-peeli taxi in CP. Now he is dead and the taxi has been towed. Ten missions so far, up to the first name on Sunny's list.
- **Make a living** — Play the jobs again for money, or take an auto out on duty.
- **Go shopping** — 20 shops you can walk into for food, books and clothes.
- **Stay out of trouble** — 155 CCTV cameras are watching. Police know where you are when you pass one, so lose them on the streets that have none.
- **Find your way** — Press `M`, pick a place, and follow live directions: which way to turn, how far off it is, and on to which street.
- **Watch your back** — Billu and his brother Tillu sell a cricket bat, a knife, a katta, a pistol, hand grenades, two scoped rifles and a SCAR-L out of tin trunks in Connaught Place. From three stars the police shoot back.
- **Have friends** — When the police come for you, the men of every auto-rickshaw nearby jump out and take them on, with SCAR-Ls, grenades, knives and bare hands. If you are driving, they drive at the police cars.
- **Expect the unexpected** — Street fights, phone snatchers, bike racers and drivers who stop to argue. Switch them off in the pause menu if you like it quiet.
- **Break things** — Street lights, benches and hawkers' carts all give way eventually.

## 📸 Sights

| | |
|---|---|
| ![India Gate at dusk](docs/shots/india-gate.jpg) **India Gate** | ![The national flag over Central Park](docs/shots/central-park.jpg) **Central Park** |
| ![The great sundial at Jantar Mantar](docs/shots/jantar-mantar.jpg) **Jantar Mantar** | ![Steps down into the Agrasen ki Baoli](docs/shots/agrasen-ki-baoli.jpg) **Agrasen ki Baoli** |
| ![Autos on the Inner Circle in the evening](docs/shots/inner-circle.jpg) **Inner Circle** | ![Platform 3 at Rajiv Chowk](docs/shots/rajiv-chowk-platform-3.jpg) **Rajiv Chowk** |

## 🚗 The garage

![A Legender, a 911, a Temerario, a Classic 350, a Creta, a Defender, a Thar and an auto lined up in Connaught Place](docs/shots/lineup.jpg)

The newest arrival is the **Hyundai Creta**, with its full-width light bar and five-arm alloys. The Lamborghini and the Porsche spit flames above 120 km/h, and one of them drives past every four to five minutes around CP and Lutyens' Delhi. Crash one of those two or the Defender and the airbags open, and you always have time to climb out.

<details>
<summary><b>See all 23 vehicles</b></summary>

![All 23 vehicles with their names](docs/shots/garage.jpg)

</details>

## 🎮 Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` | Walk or drive |
| `Mouse` | Look around |
| `F` | Enter or exit a vehicle or a train engine, or ask a stopped driver for a lift near a place of worship |
| `E` | Fill up, enter a shop or the Metro |
| `Shift` | Run |
| `Space` | Jump, climb or handbrake |
| `X` | Crouch, or duck down in a vehicle, to hide |
| `Click` | Punch, swing or fire. Beside somebody on the ground, kick |
| `Right click` or `K` | Block, aim a gun or a throw, or look through a scope: tap for on and off, or hold. Time a block well and he stumbles |
| `Mouse wheel` | Next weapon, or zoom while you look through a scope |
| `Tab` | Next weapon |
| `1` | Put the weapon away |
| `2` to `9`, `0` | Stick, bat, knife, katta, pistol, grenade, Kar98, M24, SCAR-L |
| `Z` `C` | Zoom a scope in and out |
| `R` | Reload early. Guns also reload by themselves |
| `H` | Horn (essential) |
| `G` | Siren, in a police vehicle |
| `L` | Leave a pump without paying |
| `M` | Map and directions |
| `Esc` | Pause and view all controls |

> **Pro tip:** In Delhi, the horn is a form of communication.

![The map in the game, with shops, pumps and cameras marked](docs/shots/map.jpg)

## 🙏 House rules

Some places matter more than a game. Every temple, mosque, gurdwara and church is seen from outside only, with a calm area around it where nobody can be hurt and no weapon can be drawn. Government buildings are fenced, guarded and closed.

Adding something? Read the [content rules](docs/CONTENT_RULES.md) first.

## 🏗️ How we built Dilli

The streets are real. The rest is code.

The road network, building footprints and railway tracks come from OpenStreetMap, and most building heights from Google's open height data. Everything from CP's iconic white colonnades to the cars circling them is generated by the code in this repository. The landmarks were checked against photos.

Curious about how it all works?

- [Project Status](docs/STATUS.md) — What works, what's broken and what still needs work.
- [Research & Findings](docs/FINDINGS.md) — The research and sources behind the city.

## 🚀 Run it yourself

You'll need [Node.js](https://nodejs.org) 20.19 or newer. The game picks its graphics level to suit your computer; you can change it in the pause menu.

```bash
npm install
npm run build
npm start
```

Open **[localhost:5173](http://localhost:5173)** and hit the streets. To work on the code, `npm run dev` serves a live version at [localhost:5174](http://localhost:5174).

<details>
<summary><b>Rebuilding the city from map data</b></summary>

```bash
npm run world
node pipeline/worship.mjs --write
node pipeline/government.mjs --write
```

The first command turns `pipeline/raw/delhi_osm.json.gz` and `pipeline/raw/heights.json` into `public/data/world.json`. The other two refresh the closed areas. The original Overpass query lives in [pipeline/query.overpassql](pipeline/query.overpassql).

</details>

## ⚠️ Disclaimer

Dilli is an independent, fictional open-world game inspired by the streets and culture of Delhi, created solely for entertainment.

All characters, events, law enforcement agencies and gameplay scenarios are fictional. Any resemblance to actual persons or incidents is coincidental.

The game does not endorse, encourage or glorify real-world violence, criminal activity or harm against any individual, community or law enforcement personnel.

This project is not affiliated with anyone.

**Contains fictional violence. Intended for mature audiences.**

## 📜 Licences & Credits

| Component | Licence |
|---|---|
| Source code | [MIT](LICENSE) |
| Map data | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright) |
| Building heights | Measured from [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Characters (`public/people`) | Adapted from [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox), MIT |
| 3D engine | [Three.js](https://github.com/mrdoob/three.js), MIT |

The MIT licence does not cover `pipeline/raw/delhi_osm.json.gz`, `pipeline/raw/heights.json` or `public/data/world.json`.

Full notices are available in [THIRD_PARTY.txt](public/THIRD_PARTY.txt).

Vehicle, shop, fuel and place names belong to their respective owners. This is an independent fan project with no affiliation to those owners.

---

<div align="center">

### दिल वालों की दिल्ली ❤️

**Made with code, curiosity and an unreasonable amount of honking.**

⭐ If you enjoyed the ride, give the repo a star.

</div>
