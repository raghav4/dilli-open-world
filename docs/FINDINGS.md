# Research findings

What we learned about the map data, the real buildings and the technology, and what each finding changes in the game. `PLAN.md` holds the plan; this file holds the evidence.

Each fact is marked by where it comes from:

- **[map]** measured from the OpenStreetMap data in `pipeline/raw/cp_osm.json`
- **[photo]** seen in a photo linked below
- **[text]** stated by the linked source
- **[estimate]** our own judgement; check before relying on it
- **[memory]** general knowledge with no source checked; the weakest kind

Photos are linked, not copied, because most are not ours to redistribute.

## 1. Map data

| Finding | Consequence |
|---|---|
| Google's [Map Tiles policy](https://developers.google.com/maps/documentation/tile/policies) bars extracting, tracing, caching or offline use of Maps, Earth and 3D Tiles content **[text]** | Google is for looking only. No geometry or texture comes from it. |
| OpenStreetMap is free to use under the ODbL licence with the credit "© OpenStreetMap contributors" | It is the only source of map geometry. The credit has to stay visible in the game. |
| The CP area is well mapped: 1,060 buildings, 961 road pieces, 20 metro gates and 26 signal positions in our 2.0 × 1.9 km box **[map]** | The street layout is real, not invented. |
| Few buildings carry a height or floor count **[map]** | Most heights are guesses by building type. This is the biggest gap in accuracy away from the landmarks. |
| The mapped 1,613 lamps, 4,521 trees and 2,230 parked cars are mostly placed by our rules, not surveyed | Their density is plausible; their exact positions are not real. |
| Rajiv Chowk station is mapped as a building under Central Park **[map]** | Filtered out, or it covers the park. |

**World axes:** x = east, z = south, y = up, in metres. The origin is the centre of the Inner Circle. Traffic drives on the left.

## 2. Landmarks

### Statesman House, Barakhamba Road

Centre at about (279, 268) **[map]**. An earlier lookup returned (399, 247), which is the wrong building.

- Round tower in buff or cream **sandstone**, not glass **[photo]**
- Every window sits in its own projecting stone block **[photo]**
- The lettered band flares outwards on a stepped, corbelled underside **[photo]**
- 72 m, 17 floors, built 1983. These come from an infographic in a Google Images result, so treat them as unconfirmed.
- Tiers step up towards the back **[photo]**, **[map]**
- Deep-set square windows in a heavy stone grid **[photo]**
- Tall recessed bay in the centre, flanked by two rounded buttresses with nested red outlines **[photo]**
- Large curved band above the recess lettered "STATESMAN HOUSE" **[photo]**
- Columned classical porch at the base; some glass curtain wall on one side **[photo]**
- Footprint: outer radius about 20 m, courtyard radius about 8 m. Mapped tier heights are 60, 56.3, 52.6, 48.9, 41.5 and 37.8 m, falling to the north, with 8.2 m wings on both sides **[map]**
- The mapped top is 60 m against the infographic's 72 m, so the game scales the tiers by 1.2 **[estimate]**

### LIC Jeevan Bharati, Outer Circle

Source: [Charles Correa Foundation](https://charlescorreafoundation.org/2022/03/12/jeevan-bharati/) (built 1975–86, 12 storeys **[text]**).

- Two **faceted glass wings** with a gap between them **[photo]**
- Massive windowless slabs in red Agra sandstone at both ends **[photo]**
- Two red service cores rise above the roof near the middle **[photo]**
- A **98 m space-frame pergola [text]** runs along the front at roof level, held by masonry piers at the ends and one round pale column in the middle **[photo]**
- The two lowest levels are shops and open decks; the glass starts above them **[photo]**
- The long front, about 115 m, runs from (-170, 329) to (-61, 366) and faces the CP circle **[map]**

### Connaught Place blocks

Sources: Wikimedia Commons photos of a [block corner](https://commons.wikimedia.org/wiki/File:Georgian_buildings_in_New_Delhi.jpg), the [H Block arcade](https://commons.wikimedia.org/wiki/File:Effect_of_ban_on_gathering_5_people_on_H_block_Connaught_place_IMG_20200321_164646.jpg) and a [panorama](https://commons.wikimedia.org/wiki/File:Skyline_at_Rajiv_Chowk.JPG).

- Two storeys, white plaster, one long level cornice line **[photo]**
- Ground floor: smooth round columns with a square capital block on a low square base **[photo]**
- Upper floor: tall windows between flat or round pilasters; the colonnade repeats upstairs **[photo]**
- **Block ends are grander:** paired tall columns, a large round-arched window upstairs, and an arched opening in banded (rusticated) stone at street level **[photo]**
- Arcade floor: dark grey stone slabs with pale border strips; shop signs hang inside; the arcade ends in an arch **[photo]**
- Clean white near the park, but grey streaks and black mould on cornices and parapets **[photo]**

Extra detail from the "connaught place" image search the project owner supplied on 25 December 2026 (Tripadvisor, Booking.com, The Tribune and Instagram results):

- The upper floor is almost all window: **wide white many-paned windows fill each bay**, with only a slim pilaster between them; some have coloured blinds in the top row **[photo]**
- **Shop signs form a continuous coloured band outside**, between the ground-floor columns and the upper windows. More boards hang inside the arcade. **[photo]**
- **Roof terraces are lined with potted plants and shrubs** behind the parapet **[photo]**
- Block ends rise above the main cornice, with a stepped attic on top and radiating "fan" bars in the arched window **[photo]**
- Arcade floors vary: dark grey slabs in some blocks, warm red-orange stone with a **yellow tactile strip** in others **[photo]**
- At night the arcade columns are lit warm gold on one side and cool blue inside **[photo]**
- Most parked cars are white or silver; cycles carrying goods share the road **[photo]**
- From above, the blocks are a dense patchwork of small roofs, sheds and water tanks around the park's radial paths **[photo]**

### Regal Cinema

Source: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Regal_cinema,_Connaught_Place,_New_Delhi.jpg).

- White, two storeys, with slim pilasters dividing wide upper windows **[photo]**
- White sign board over the entrance with deep blue "REGAL" letters; smaller "REGAL THEATRE" letters stand on the parapet **[photo]**
- Round-arched shop openings at each side, film posters on the wall, dark red painted base **[photo]**
- It is not named in the map data, so its position has to be set by hand **[map]**

### Central Park and the circles

Sources: [aerial view](https://commons.wikimedia.org/wiki/File:Central_Park,_Connaught_Place_(view_from_Parikarma_restaurant).jpg), [street view](https://commons.wikimedia.org/wiki/File:Street_connaught_place.jpg), [night view](https://commons.wikimedia.org/wiki/File:Counnaught_Place-New_Delhi-Andres_Larin.jpg).

- A round sunken plaza of reddish stone with curved stepped seating on one side, inside a pale ring path **[photo]**
- Low round pale drums in the lawns; they look like metro ventilation shafts **[photo]**, **[estimate]**
- **Yellow and black painted kerbs** and yellow and black bands on the lamp posts **[photo]**
- Tall single-arm grey lamp posts curving over the road **[photo]**
- Rows of parked cars packed at an angle in front of the blocks **[photo]**
- Green and yellow auto-rickshaws are the most visible traffic **[photo]**
- At night the Inner Circle is the brightest ring in the area, with warm white shopfronts **[photo]**
- Skyline behind the low white ring: mid-height towers in grey, brown and dull pink, seen through haze **[photo]**

## 3. Where the game was wrong

| What we had built | What is real | Status |
|---|---|---|
| Statesman House as a plain glass tower | Stepped round sandstone tower with a lettered band | See `docs/STATUS.md` |
| LIC as red horizontal ribbons | Glass wings between blank red slabs, under a pergola | See `docs/STATUS.md` |
| CP block ends the same as the middle | Paired columns and arched windows at the ends | See `docs/STATUS.md` |
| Kerb paint too faded and patchy | Bold yellow and black kerbs | See `docs/STATUS.md` |
| Small dark windows on the CP upper floors | Wide white many-paned windows filling each bay | See `docs/STATUS.md` |
| Signs only inside the arcade | A continuous sign band outside as well | See `docs/STATUS.md` |
| Bare CP roofs | Potted plants along the roof terraces | See `docs/STATUS.md` |
| No Regal sign | Blue "REGAL" letters on a white board | See `docs/STATUS.md` |

## 4. Technology

- **Browser build:** Three.js and Vite. Unreal was ruled out because this Mac has about 18 GB of free disk space.
- **How real it can look:** close to San Andreas in shapes, with modern lighting. GTA V relies on scanned materials, motion capture and thousands of hand-made models, which code alone cannot replace.
- **What would close the gap most, in order [estimate]:** photo-scanned materials, authored vehicle and character models, motion-captured animation, then surveyed building heights.
- **One shader draws every wall.** Windows are recessed, have rooms behind them and light up at night. This keeps a 1,060-building city to a few hundred draw calls.
- **A 4096² ground map (0.5 m per pixel)** stores the distance to roads, grass and buildings plus baked street light. The renderer and the game logic both read it.

## 5. Vehicles

Cars are built in code from published sizes and from photos. They are close likenesses, not manufacturer models, and the badges are plain stand-ins.

| Vehicle | Length × width × height, wheelbase (mm) | Source |
|---|---|---|
| Maruti Suzuki Wagon R (2nd generation) | 3599 × 1495 × 1700, 2400 | [Wikipedia](https://en.wikipedia.org/wiki/Maruti_Suzuki_Wagon_R) |
| Maruti Suzuki Baleno | 3990 × 1745 × 1500, 2520 | [Autocar India](https://www.autocarindia.com/cars/maruti-suzuki/baleno/specifications) |
| Maruti Suzuki Dzire (2024) | 3995 × 1735 × 1525, 2450 | [Autocar India](https://autocarindia.com/car-news/new-maruti-dzire-revealed-ahead-of-november-11-launch-433434) |
| Hyundai Grand i10 Nios | 3815 × 1680 × 1520, 2450 | [Autocar India](https://www.autocarindia.com/cars/hyundai/grand-i10-nios/specifications) |
| Maruti Suzuki Swift (2024) | 3860 × 1735 × 1520, 2450 | [ZigWheels](https://zigwheels.com/news-features/general-news/2024-maruti-suzuki-swift-vs-hyundai-grand-i10-nios-vs-tata-punch-dimensions-compared/51472) |
| Tata Punch | 3827 × 1742 × 1615, 2445 | same |
| Hyundai Creta | 4330 × 1790 × 1635, 2610 | [SBI General](https://www.sbigeneral.in/blog/motor-insurance/motor-articles/hyundai-car-dimensions) |
| Maruti Suzuki Brezza | 3995 × 1790 × 1685, 2500 | [Spinny](https://www.spinny.com/blog/maruti-suzuki-brezza-dimensions-explained/) |
| Maruti Suzuki Ertiga | 4395 × 1735 × 1690, 2740 | [Autocar India](https://www.autocarindia.com/compare-cars/maruti-suzuki-ertiga-vs-maruti-suzuki-brezza) |
| Bajaj RE auto-rickshaw | 2635 × 1300 × 1700, 2000 | [Bajaj Auto](https://bajajauto.com/three-wheelers/re/specifications) |
| E-rickshaw | 2790 × 995 × 1780 | [TrucksDekho](https://trucks.cardekho.com/en/trucks/ele/e-rickshaw/specifications) |

- The choice of cars follows the [best-seller list to November 2026](https://www.v3cars.com/popular-cars): Dzire, Punch, Nexon, Ertiga, Wagon R, Baleno, Swift, Fronx, Brezza, Creta. The Nexon and the Fronx are not modelled yet.
- The face of the 2024 Creta is partly **[memory]**.

### Number plates (HSRP)

Sources: [Wikipedia](https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_India), [Royal Sundaram](https://www.royalsundaram.in/knowledge-centre/others/high-security-registration-plate), [Digit](https://www.godigit.com/traffic-rules/different-types-of-number-plates), [CarWale](https://www.carwale.com/news/morth-updates-registration-plate-rules-for-motor-vehicles/).

- Sizes: cars 500 × 120 mm; buses and trucks 340 × 200; three-wheelers and two-wheeler rears 200 × 100; two-wheeler fronts 285 × 45 **[text]**
- Each plate has a 20 × 20 mm chromium Ashoka Chakra hologram, a laser number of at least 10 digits, a blue "IND" and 65 mm characters **[text]**
- White with black letters is private, yellow with black is commercial, green is electric **[text]**
- Delhi adds a class letter after the office number: C cars, S two-wheelers, P buses, R autos and radio taxis, T city taxis, Y private taxis, G and L trucks. I and O are not used **[text]**
- The "ER" series on e-rickshaws is **[memory]**
- Every number in the game is random. A match with a real vehicle is chance.

## 6. People

- The people come from the [Microsoft Rocketbox library](https://github.com/microsoft/Microsoft-Rocketbox), under the MIT licence. The licence text ships with the game in `public/THIRD_PARTY.txt`.
- 78 files (721 MB) were downloaded to `assets-src/`. `pipeline/build_people.mjs` and `pipeline/build_people_textures.py` turn them into the small set in `public/people/`.
- Skin tones, clothes colours, hats, turbans and helmets are ours. The library has no Indian clothing beyond what could be recoloured, so kurtas and sarees are adaptations.

## 7. Rajiv Chowk metro

Sources: [Wikipedia](https://en.wikipedia.org/wiki/Rajiv_Chowk_metro_station), [Housing.com](https://housing.com/news/delhis-rajiv-chowk-metro-station/), photos on Wikimedia Commons.

- Yellow Line opened on 3 July 2005, Blue Line on 31 December 2005 **[text]**
- Eight gates around the Inner Circle; the concourse holds the ticket gates **[text]**
- Yellow Line: island platform, 1 towards Millennium City Centre Gurugram, 2 towards Samaypur Badli **[text]**
- Blue Line: side platforms, 3 towards Noida Electronic City and Vaishali, 4 towards Dwarka Sector 21 **[text]**
- Round hall with a white ribbed dome, blue glass band, pale stone floor, grey-blue round columns, orange LED boards and steel gates **[photo]**
- Gate positions are real **[map]**. Room sizes, passage routes and adverts are ours **[estimate]**. The ₹11 fare is **[memory]**.

## 8. Petrol pumps

- OpenStreetMap marks 12 pumps in our area: 5 IndianOil, 6 Bharat Petroleum (one is named Sondhi Motors) and 1 Hindustan Petroleum **[map]**
- Most are mapped as single points, so the forecourt shape is ours. `pipeline/fuel_sites.mjs` slides each one along the nearest road until it misses every building. Nine land within 7 m of the mapped spot; the other three are 15.5 to 18.6 m off.
- Canopy colours, price boards and the "please check zero" notice follow general knowledge of each brand **[memory]**. No reference photos of the CP pumps were studied.
- Fuel prices on the boards (petrol ₹94.77, diesel ₹87.67) are **[memory]** and may be out of date.

## 9. Traffic

The first version drove in tidy lanes. The project owner pointed out that Delhi does not. Drivers now look for the widest gap instead of keeping a lane:

- Bikes, autos and e-rickshaws filter to the front at signals, creep over the stop line and leave early
- Autos and e-rickshaws stop without warning for passengers
- Some riders use the wrong side; some cars are double-parked with hazard lights on
- People cross anywhere with one hand up
- Traffic edges aside for a police siren

How often each of these happens is tuned by feel **[estimate]**. No traffic study was used.

## 10. Naming

- Shop names and adverts are invented.
- Landmarks, car makers, fuel companies and Delhi Metro appear under real names in this private build. Get legal advice before a public or paid release; GTA renames all of these.

## 11. Not checked yet

- Delhipedia (bot check) and Wikimedia Commons search (too busy) could not be read in the first round.
- No reference photos have been studied for Hanuman Mandir, Bangla Sahib, Jantar Mantar, Agrasen ki Baoli, the charkha or the Palika Bazaar entrance. Those models are from general knowledge.
- Statesman House's height needs a better source than an infographic.
- Yards and lanes behind the blocks are invented to fill gaps in the map.

## 12. Two-wheelers and the DTC bus (25 December 2026)

Photos are from Wikimedia Commons and were only looked at, not copied into the game.

- **Royal Enfield Classic 350**: 2145 mm long, 785 mm wide and 1090 mm tall without mirrors, wheelbase 1390 mm, seat 805 mm, 195 kg, 100/90-19 front tyre ([maker's sheet](https://www.royalenfield.com/content/dam/open-pdf/royal-enfield-classic-350-technical-specifications.pdf), [2026 brochure](https://www.royalenfield.com/content/dam/open-pdf/the-2026-classic-product-brochure.pdf)). The rear tyre size was not confirmed. Seen in photos: teardrop tank with cream badge and knee pads, headlamp hood with chrome peak, two separate seats, oval side boxes, wire wheels, long silencer on the right.
- **Honda Activa**: long stepped seat, silver tail panels, black floorboard, chrome guard rails, lamp in the handlebar cover ([sizes](https://www.autocarindia.com/bikes/honda-bikes/activa-6g/specifications)).
- **Ola S1**: smooth one-piece body, small oval twin headlamp, black alloys ([sizes](https://www.autocarindia.com/bikes/ola-electric/s1-pro/specifications)). Its fuel gauge reads Battery.
- **DTC low-floor bus**: green body, black window band with a yellow line below, two glazed doors on the kerb side, gas pod on the roof, orange destination boards at front, side and back, black mask round the windscreen, louvred engine cover and warning triangle at the back. Proportions are judged from photos; no size sheet was checked. The route number is made up.
- **Loading screen**: layered drawings moved by CSS transforms, so it keeps moving while the city loads. Made by `pipeline/draw_title.mjs`.

## 13. Landmark photos studied, models not rebuilt yet

- **Hanuman Mandir**: broad straight-sided spire in red and white bands, crescent moon finial, second spire to the left, white domed kiosks along the parapet, arched canopy over the entrance.
- **Bangla Sahib**: white marble block with a large ribbed gold dome, smaller gold domes at the corners, scalloped entrance arch, arcaded pool and a tall orange flagpole.
- **Jantar Mantar**: orange-red plaster with pale stone edges; the Samrat ramp has a central stair, a small drum on top and separate curved quadrants; the Misra front is heart-shaped.
- **Still to study**: Jai Prakash and Ram Yantra from outside, Agrasen ki Baoli, Palika Bazaar, the charkha, the big flag.
