# Research findings

What we learned about the map data, the real buildings and the technology, and what each finding changes in the game. `PLAN.md` holds the plan; this file holds the evidence.

Each fact is marked by where it comes from:

- **[map]** measured from the OpenStreetMap data in `pipeline/raw/delhi_osm.json.gz` (sections 1 to 14 were first written from a smaller extract of Connaught Place)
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
- Gate positions start from the map **[map]**. A mapped gate is a single point, and 22 of the 49 had to slide 1.5 to 9 m to clear a building or a road. One gate was mapped twice and is built once. Udyog Bhawan's station point lies outside our download, so its name was added by hand. Room sizes, passage routes and adverts are ours **[estimate]**. The ₹11 fare is **[memory]**.

## 8. Petrol pumps

- The first, smaller map had 12 pumps; the map to India Gate has 20: 9 IndianOil, 9 Bharat Petroleum or unbranded, 1 Hindustan Petroleum and 1 Indraprastha Gas (IGL). 19 are built; the one on Church Road falls inside the closed grounds of Gurdwara Rakab Ganj and is left out **[map]**
- Most are mapped as single points, so the forecourt shape is ours. `pipeline/fuel_sites.mjs` slides each one along the nearest road until it misses every building. Nine land within 7 m of the mapped spot; the other three are 15.5 to 18.6 m off.
- Canopy colours, price boards and the "please check zero" notice follow general knowledge of each brand **[memory]**. No reference photos of the CP pumps were studied.
- Fuel prices on the boards (petrol ₹94.77, diesel ₹87.67) are **[memory]** and may be out of date.

### CNG

- CNG costs ₹86.98 a kilo in Delhi since 29 August 2026 **[text]**: [Outlook](https://www.outlookindia.com/national/delhi-cng-prices-hiked-by-rs-389-per-kg-as-igl-cites-high-global-lng-costs), [Deccan Herald](https://www.deccanherald.com/business/cng-price-hiked-by-rs-389-per-kg-in-delhi-igl-4127780), [Angel One](https://www.angelone.in/news/economy/igl-raises-delhi-cng-rates-to-86-98-kg-on-rising-lng-input-costs), [All India Radio](https://newsonair.gov.in/cng-price-hiked-by-rs-3-89-kg-in-delhi-ncr/)
- Autos, black-and-yellow taxis and buses take CNG only; private cars take petrol; e-rickshaws and the Ola are electric **[memory]**
- One CNG station is on the map: IGL near New Delhi station **[map]**. [IndianOil's locator](https://locator.iocl.com/amp/indianoil-motorades-adhoc-petrol-pump-connaught-place-new-delhi-518427/Home) lists CNG for its pump near Shankar Market, which is weak evidence. The CNG machines at two more pumps (Janpath, and one to the west) are our choice **[estimate]**. That makes four; the area round India Gate and the Secretariat has none
- The look of the CNG machines, the cylinder cage and the IGL station is ours. No logo is copied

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
- Statesman House's height needs a better source than an infographic.
- Yards and lanes behind the blocks are invented to fill gaps in the map.

## 12. Two-wheelers and the DTC bus (25 December 2026)

Photos are from Wikimedia Commons and were only looked at, not copied into the game.

- **Royal Enfield Classic 350**: 2145 mm long, 785 mm wide and 1090 mm tall without mirrors, wheelbase 1390 mm, seat 805 mm, 195 kg, 100/90-19 front tyre ([maker's sheet](https://www.royalenfield.com/content/dam/open-pdf/royal-enfield-classic-350-technical-specifications.pdf), [2026 brochure](https://www.royalenfield.com/content/dam/open-pdf/the-2026-classic-product-brochure.pdf)). The rear tyre size was not confirmed. Seen in photos: teardrop tank with cream badge and knee pads, headlamp hood with chrome peak, two separate seats, oval side boxes, wire wheels, long silencer on the right.
- **Honda Activa**: long stepped seat, silver tail panels, black floorboard, chrome guard rails, lamp in the handlebar cover ([sizes](https://www.autocarindia.com/bikes/honda-bikes/activa-6g/specifications)).
- **Ola S1**: smooth one-piece body, small oval twin headlamp, black alloys ([sizes](https://www.autocarindia.com/bikes/ola-electric/s1-pro/specifications)). Its fuel gauge reads Battery.
- **DTC low-floor bus**: green body, black window band with a yellow line below, two glazed doors on the kerb side, gas pod on the roof, orange destination boards at front, side and back, black mask round the windscreen, louvred engine cover and warning triangle at the back. Proportions are judged from photos; no size sheet was checked. The route number is made up.
- **Loading screen**: layered drawings moved by CSS transforms, so it keeps moving while the city loads. Made by `pipeline/draw_title.mjs`.

## 13. Landmarks rebuilt from photos (25 December 2026)

Positions and footprints come from OpenStreetMap. Heights, ornament and colours are judged by eye from the photos unless a source is named. Photos were only looked at; none are in this repo.

| Place | What the photos and sources show | Still judged or simplified |
|---|---|---|
| Hanuman Mandir | Tall spire in red and white bands, crescent finial, white spire to the left, domed kiosks, tile panels, arched entrance canopy, stalls outside | Heights. No deity figure is modelled, on purpose |
| Bangla Sahib | White marble, ribbed gold dome on two arcaded drums, small gold domes, long gilded vault on slim posts to the door, red carpet, arcaded tank, saffron mast | The real forecourt stands on a high flight of steps; ours is level with the road |
| Samrat Yantra | Stair between two walls rising at Delhi's latitude (28.6°), three tiers of see-through arches, small drum on top, two quadrants with a white scale, sunken court | Arch sizes |
| Ram Yantra (two) | Roofless drums with three rows of arches, central pillar, wedge slabs with gaps to walk between | Pillar flutes |
| Jai Prakash Yantra (two) | Sunken bowls of marble panels with gaps between, in a red block with a small arched room | Closed to the player |
| Misra Yantra | Sloping red front with nested white loops, stairs on both side ramps, two arched doors, pink stone forecourt, royal palms | Small side instruments |
| Agrasen ki Baoli | About 60 x 15 m, 103 steps (some sources say 108), two tiers of niches along each wall, four arches one above another at the end, a round well behind | Stone pattern; the niches are empty |
| Palika Bazaar, gate 1 (first version; its place was corrected, see section 16) | Four grey steps, granite ends, folding steel gates, wide green board in Hindi and English with a 1, name board in four scripts, two globe lamps, red stone and grey panel cooling plant with a steel frame on top | The market below is not built |
| Charkha | Steel wheel of paired blades, no rim, thread from tip to tip, wire lions, dark granite block with lower wings, fluted posts and a heavy chain. About 26 x 13 ft | Its direction, and the size of the terrace |
| National flag | 207 ft (63 m) pole, 90 x 60 ft (27.4 x 18.3 m) cloth, which usually hangs at a slant. It stands at the mapped spot, not in the middle of the park | Railing round the base |

The plaza beside the charkha is a lawn over the underground car park. It was bare paving in the game before.

**Mistake worth remembering:** the first Misra Yantra was built from a wrong idea of its shape (two upright rings). It was redone by measuring a real photo. Since then every landmark is compared with photos side by side before it is called done.

Sources:
- Flag: [Deccan Herald](https://www.deccanherald.com/archives/largest-tricolour-flutters-tallest-flagpole-2180183), [Business Standard](https://business-standard.com/article/government-press-release/hoisting-of-national-flag-permanently-in-connaught-place-delhi-114112600950_1.html), [Desi Traveler](https://desitraveler.com/largest-national-flag-india-connaught-place-new-delhi)
- Charkha: [Wikipedia](https://en.wikipedia.org/wiki/National_Charkha_Museum), [Delhi Tourism](https://delhitourism.gov.in/dt/explore_the_city/national_charkha_museum.html), [Business Standard](https://business-standard.com/article/pti-stories/amit-shah-unveils-12-feet-tall-charkha-a-museum-at-cp-117052100729_1.html), [photo on Commons](https://commons.wikimedia.org/wiki/File:National_Charkha_mesusum_..jpg)
- Palika: [photo on Commons](https://commons.wikimedia.org/wiki/File:Palika_Bazar,_Connaught_Place,_Delhi.jpg)
- Jantar Mantar: [Wikipedia](https://en.wikipedia.org/wiki/Jantar_Mantar,_New_Delhi) and Commons photos of each instrument
- Baoli: [Wikipedia](https://en.wikipedia.org/wiki/Agrasen_ki_Baoli), [Atlas Obscura](https://www.atlasobscura.com/places/agrasen-ki-baoli), [Lonely Planet](https://www.lonelyplanet.com/points-of-interest/agrasen-ki-baoli/1357635)
- Hanuman Mandir: [Wikipedia](https://en.wikipedia.org/wiki/Hanuman_Temple,_Connaught_Place), [The Indian Express](https://www.pressreader.com/india/the-indian-express/20240429/281711209718415)
- Bangla Sahib: Commons photo "Gurudwara Bangla Sahib in New Delhi 03-2016 img3.jpg" by A.Savin

## 14. Places of worship

The rules are in [CONTENT_RULES.md](CONTENT_RULES.md): nobody can enter, and no fighting, stealing, ramming or blasts work near them.

The map extract holds 34 places of worship and related sites of all faiths: temples, gurdwaras, mosques, dargahs, churches, Jain temples, a cemetery, Chabad House and a Buddhist rest house. With the Bangla Sahib yard added by hand, 35 areas are protected and 23 of them are walled off completely.

Tested by dropping people and vehicles at 10,657 random points: none stayed inside. Walking and jumping at eight of the buildings from ten directions never got closer than 0.59 m.

## 15. Traffic through the day

Real CP is busiest around the morning and evening office rush, so the game now follows the clock. The peak times (9:45 and 19:00) and the amounts are our choice, not measured data.

| Hour | Vehicles near you | Horns a minute | Average speed |
|---|---|---|---|
| 2 pm, before the change | 91 | 591 | not noted |
| 2 pm | 57 | 84 | 28 km/h |
| 7 pm | 91 | 383 | 26 km/h |
| 11 pm | 47 | 30 | not noted |

## 16. From Connaught Place to India Gate (25 and 26 December 2026)

**Map.** The box is now 3.3 km × 4 km: 3,211 buildings, 2,932 road pieces, 791 footpaths and 50 metro gates **[map]**. The four Palika Bazaar gates and the block letters of Connaught Place are on this map, so both now stand where they really are. The look of the block signs is ours.

**Heights.** The invented towers people noticed came from guessed heights. Heights are now read from [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) (mid 2023, CC BY 4.0). For each outline we keep the median, the upper quarter and the top tenth of the measured metres in `pipeline/raw/heights.json`. Buildings finished after mid 2023 are missing from it, and those without a clear reading keep a guess by building type.

| Place | What it is based on | Still judged or left out |
|---|---|---|
| India Gate | Mapped position and direction; 42 m high, 9.1 m archway; steps, cornice and bowl from photos | Small ornament. The names on the walls are not copied |
| Canopy | Red plinth, paired cream columns, low dome, granite figure saluting | The figure is a plain stand-in, not a portrait |
| National War Memorial | Rings of granite tablets and the central pillar at their mapped places | Tablets are blank; the lower level is not dug out |
| North and South Block | Mapped outlines; red foot, cream upper floors, deep eaves, domes and towers from photos | Raisina Hill is flat here: everything stands at street level |
| Old and new Parliament, Hyderabad House | Mapped outlines, shapes from photos | The national emblem is left out on purpose |
| Rashtrapati Bhavan | Only its outline in the distance, beyond the edge of the map | Everything else |
| Fences and guarded gates | None are taken from a source | Lines and gates are ours, a few metres outside each building |

**Places of worship.** The list now has 81 entries, 54 of them closed off completely. Sacred Heart Cathedral, Gurdwara Rakab Ganj and the others without a model are plain stone buildings on their real outlines. They do not look like the real ones yet.

**Tests on 26 December 2026.** Walking, driving and dropping in at each closed outline from 16 sides: 2,640 tries at places of worship and 1,872 at government buildings, and nobody got inside.

## 17. Police, lamps and wrecks

- The siren was measured from a recording the project owner linked: every 457 ms the pitch jumps to about 840 Hz and slides down to about 650 Hz, close to a plain whistle. The game works the sound out from those numbers; no recording is used.
- The police light bar follows a photo of a Delhi police patrol car. The flash rhythm is **[estimate]**.
- A burnt-out car keeps no whole tyres. Rubber burns away and leaves a bent rim and steel cords, and one wheel is thrown clear **[memory]**.
- Exhaust flames above 120 km/h are a request of the project owner, not something these road cars do.
- Where a Lamborghini or a Porsche appears (CP, Janpath and everything south of it) and how often (every four to five minutes) is our choice.

## 18. CCTV cameras

**What the sources say.** They do not agree on how well it works, so the game takes only the idea from them.

- About 300 cameras were planned for the Inner and Outer Circles of Connaught Place **[text]**: [Millennium Post](https://www.millenniumpost.in/connaught-place-to-have-stricter-surveillance-31138), [Security Today](https://securitytoday.in/cctv-network-still-non-functional-in-delhis-connaught-place), which reported the network as not working at the time
- 2,872 police cameras in New Delhi district and 19,431 in the city, from a right-to-information reply reported in July 2025 **[text]**: [The Patriot](https://thepatriot.in/?p=72369)
- NDMC budgeted for 2,000 more **[text]**: [Free Press Journal](https://www.freepressjournal.in/amp/business/ndmc-budget-2000-cctvs-planned-surplus-of-143-crore)
- 55 smart poles with CCTV **[text]**: [TelecomTalk](https://telecomtalk.info/?p=180346)

**What is ours.** Every position, the look of the pole and the 46 m reach. There are 155: around the Inner Circle, at signals, where big roads meet, at pumps and at government gates. None stands near a place of worship. They cover a bit over a quarter of the wide roads and 6% of the small lanes, on purpose: a real count would leave nowhere to hide.

**How it plays.** A camera only matters once you are wanted, or if you break the law in front of it. It needs a clear line of sight for 0.6 seconds. It knows you by your vehicle and shirt, like the police do. Knocking its pole over blinds it.

**Chases run by script at 50 km/h, 80 to 90 seconds each:**

| Route | Lost the police |
|---|---|
| Lanes without cameras, 1 or 2 stars | 5 of 6, after 26 to 39 seconds |
| Lanes without cameras, 3 stars | 3 of 4, after 42 to 78 seconds |
| Roads with many cameras, 1 or 2 stars | 2 of 6, after 63 and 80 seconds |
| Roads with many cameras, 3 stars | 0 of 4 |

In the two failures on the lanes, patrol cars had stayed in sight; no camera was involved.

## 19. Speed on older computers (26 December 2026)

A 2019 Intel MacBook Pro ran the game but lagged badly. Nothing below was measured on that computer: the times are from an M5 MacBook with an 8-core GPU, in a 1792 × 1000 window on a Retina screen, standing in Connaught Place at 16:36.

| Setting | Pixels drawn | Triangles per frame | Time per frame |
|---|---|---|---|
| High, as the game starts | 3046 × 1700 | 11.3 million | 25.7 ms |
| Medium | 2150 × 1200 | 10.3 million | 17.3 ms |
| Low | 1434 × 800 | 9.4 million | 12.8 ms |

- **Cutting pixels is not enough.** High with 1/10 of the pixels still takes 12.9 ms. That part is the city itself, and no setting makes it smaller.
- **Shadows** draw the city twice more: 6 of the 11.4 million triangles, and 5 of 16.2 ms when High has lowered itself as far as it goes.
- **Low keeps** the 4× edge smoothing, both shadow layers and a last step at the screen's full resolution.
- **Game logic and draw calls** take 6 to 8 ms of processor time.
- **Memory:** about 1.4 GB in the page, about 510 MB of textures on the graphics chip, and about 310 MB of screen buffers on High.

**The automatic lowering was weakest where it was needed most.** It ignored frames longer than 200 ms, so below 5 frames a second it never started. At 10 frames a second it needed about 18 seconds to reach its lowest step. Below 20 frames a second the game also ran in slow motion, because a frame never counted for more than 0.05 s.

**How the 2019 models compare**, from Geekbench's public [Metal](https://browser.geekbench.com/metal-benchmarks) and [Mac](https://browser.geekbench.com/mac-benchmarks) tables. One processor core scores 1,121 to 1,374 on them and 3,579 on the M5. The frame rates are an estimate: our times scaled by the Metal score.

| Model | Graphics score | High at the start | Low |
|---|---|---|---|
| M5 | 69,119 | 39 (measured) | 78 (measured) |
| 16-inch, Radeon Pro 5300M | 33,092 | about 19 | about 37 |
| 15-inch, Radeon Pro 555X | 15,018 | about 8 | about 17 |
| 13-inch, Iris Plus 645 or 655 | 6,484 to 7,258 | about 4 | 7 to 8 |

The M5 score is for all M5 chips, most of them with 10 GPU cores, so the 2019 models may do slightly better than this. Heat and the slower processor push the other way.

### What was changed (27 December 2026)

Measured on the same M5, both versions minutes apart, same spot and window. The first time is with the largest picture of that setting, the second with the smallest.

| Setting | Before | After | Triangles before | Triangles after |
|---|---|---|---|---|
| High | 35.8 / 19.3 ms | 32.8 / 19.1 ms | 10.1 million | 9.8 million |
| Medium | 22.0 / 14.9 ms | 17.5 / 9.8 ms | 9.3 million | 3.7 million |
| Low | 16.1 / 11.4 ms | 7.1 / 4.4 ms | 8.7 million | 1.6 million |

- **High is the same picture.** Five views were compared pixel by pixel with the version before. Only parked cars differed, whose model and colour are random on every load.
- **Where the waste was.** Tea stalls, railings, pillars and camera poles were one mesh each for the whole map, so all of them were drawn wherever you stood, and twice more for shadows. Medium and Low now draw only the near ones (`wide` in `src/core/lod.js`).
- **Low also** has one shadow layer for the city instead of two, no edge smoothing, contact shadows or sun shafts, a last step at normal instead of Retina resolution, shorter distances and a little more haze to hide them.
- **Auto is the new start** (`src/core/quality.js`). It guesses from the name of the graphics chip. A strong chip (Apple M4 or later, any Pro, Max or Ultra, or an RTX card) always gets High, and only the size of the picture changes. For the others it times about 15 frames while loading. It keeps the guessed setting up to 40 ms a frame, and takes another only if that one stays under 25 ms. While you play it shrinks the picture first, and goes down a setting only after about 9 seconds above 36 ms at the smallest picture. It never goes up a setting by itself. A setting you choose yourself is kept.
- **Why strong chips are left out of the timing.** The first version put the owner's own M5 on Low. The Mac was busy with other work while the game loaded, frames took 29 to 34 ms, and Auto took that for a slow computer.
- **No more slow motion** down to 4 frames a second: a slow frame moves the game on in several small steps.

Tried with the game slowed down on purpose: from High it reached Low in 6 seconds, and at 8 frames a second 10 real seconds were 10 seconds in the game. It has not been tried on a real Intel Mac. Scaled by the scores above, a 13-inch should reach about 26 to 29 frames a second on Low in its own 1440 × 800 window, a 15-inch 30 to 50 on Low, and a 16-inch 27 to 49 on Medium.

## 20. Trains you can drive (27 December 2026)

Code: `src/entities/train.js`, with the yard itself in `src/world/railway.js`.

- **The tracks are the real ones.** OpenStreetMap has 133 pieces of track between the yard and the east edge of the map. Pieces that meet share exactly the same point, so a train can be led from one to the next. At a set of points it takes the straightest way, with a small preference for the main line.
- **18 of the 40 standing trains can go.** For every train both directions were tried and the engine put at the end with the longer clear way. The other 22 stand on sidings with less than 350 m free, most under 120 m, so they have no engine. The clear ways are 410 m to 2.5 km long.
- **It cannot crash into another train.** The way ends before the next standing train or the end of the track, and the train brakes by itself in time. A passing train on a track you need is waited for if it is within 420 m, and taken off the line if it is further away.
- **Numbers.** Top speed 110 km/h, 43 km/h in reverse. It pulls at 0.95 m/s², brakes at 1.5 and makes an emergency stop at 3. A real train is slower off the mark, but the longest run is only 2.5 km.
- **No track passes through the calm area of a place of worship.** All 695 points of the 18 routes were checked.
- **A train left behind** goes back to its place once you are 340 m from both ends.

Checked by script: getting in, driving a line from end to end, stopping at the end, reversing, getting off, getting in again, crossing Minto Bridge, a man and a car on the track, dying and being arrested in the cab, saving, passing trains, and the look on High and Low.

## 21. Free libraries that could improve the game (27 December 2026)

Looked up only, nothing downloaded. Today every surface and every sound is worked out by the game's own code (`src/world/textures.js`, `src/core/audio.js`).

| For | Source | Licence | What was found |
|---|---|---|---|
| Surfaces | [Poly Haven](https://polyhaven.com/license) | CC0 | 878 photographed surfaces: asphalt, track gravel, red sandstone, plaster, paving. 2 to 3.5 MB each at 1K before shrinking |
| Trees | [EZ-Tree](https://github.com/dgreenheck/ez-tree) | MIT | Grows trees in Three.js, so neem and peepal shapes can be set. Poly Haven's finished trees have 0.3 to 17 million triangles, too heavy here |
| Street objects | Poly Haven | CC0 | Plastic chair, crates, LPG cylinder, air conditioner, manhole cover, electric cables, baseball bat, machete. It has no guns on purpose |
| More faces | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT | Over 100 people; the game uses 12 |
| Real sounds | [Freesound](https://freesound.org), CC0 only | CC0 | Recorded in Delhi: [an auto ride to Hauz Khas](https://freesound.org/people/SoundEnsemble/sounds/514090/), [a bazaar with horns](https://freesound.org/people/SoundEnsemble/sounds/516655/), [the Metro leaving](https://freesound.org/people/kalhan/sounds/547729/) and [inside it](https://freesound.org/people/kalhan/sounds/620299/). Full-quality files need a free account |
| Hindi voices | [VoiceStudio](https://github.com/debpalash/VoiceStudio) | App AGPL-3.0, each voice model its own | See below |

No free library was found with exact Indian cars, so those stay our own.

**VoiceStudio makes voices, not street sounds.** Its sound-effect tool needs an NVIDIA card and does not run on a Mac. Its standard voice model may not be used commercially, by the project's own note. [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2), which it can also run, is Apache-2.0, lists Hindi and is a 5 GB download. Lines would be made once on the Mac and shipped as small sound files, so players download no model. Only invented voices: no copy of a real person's voice.

## 22. Weapons, step 1 (27 December 2026)

Rules and numbers: [WEAPONS.md](WEAPONS.md). Everything below was measured in the workshop build by script.

**Hits needed.** The same as planned in every case.

| Weapon | Passer-by (60) | Officer (90) | Wagon R | Thar | Defender |
|---|---|---|---|---|---|
| Fists | 4 | 6 | no harm | | |
| Stick | 3 | 4 | no harm | | |
| Spanner | 2 | 3 | 17 | | |
| Cricket bat | 2 | 3 | 25 | | |
| Folding knife | 2 | 3 | no harm | | |
| Katta | 2 | 2 | 12 | | |
| 9 mm pistol | 3, or 2 to the head | 4 | 20 | 42 | 112 |

**Range.** Katta: full strength to 20 m, nothing at 34 m. Pistol: 25 a shot to 45 m, 19 at 55 m, nothing past about 72 m. The katta failed 25 times in 240; the plan is 1 in 12.

**Stars.** Showing a gun to an officer 1. Firing 2. Wounding or killing 2. Shooting an officer or a police car 3. With no officer or camera about, somebody has to ring first, which takes 1.6 to 3.6 seconds.

**Police fire.** Below three stars nobody shoots. From three stars an officer closes to about 19 m and fires; a hit costs 12.5. Four officers for 8 seconds: 15 shots, 7 hits, 13 health left. In a car most shots hit the body. Beside Bangla Sahib at three stars: no shots at all.

**Cars.** Bullets leave holes, broken windows and flat tyres, and these stay when the car is parked and comes back. Four flat tyres cut the speed after 10 seconds from 94 to 37 km/h. A full repair at a pump clears all of it.

**Places where nothing can be drawn.** Tried with all four weapons beside a dargah: each is refused with a message, and five shots fired from outside at a person inside did nothing. The Metro, shops and story jobs refuse too (jobs allow fists, a stick and the bat). A pistol shown at the Parliament gate: a warning, then the alarm and two stars after about 1.5 seconds.

**Hands.** The people came with open hands, so a held thing used to float. The shader now rolls the fingers round it, and a gun is lined up with the bones of the hand.

**Cost.** On the M5 a frame takes the same time as before within the noise: 14 to 18 ms on High. On Low the new build measured 6 to 7 ms against 5.4 to 6.4.

**Found and fixed while testing**

- Bullets crumpled the whole car body. They now only leave holes.
- One flat tyre pulled a car off a straight road. The pull was cut to about a quarter; how it feels by hand has not been tried.
- A weapon key pressed in the middle of a swing was ignored. It now happens after the swing.
- One flick on a trackpad ran through every weapon. It now moves one at a time.
- Added as a lock, not a repair: only somebody in police uniform can draw a gun. In ten simulated minutes of random play no passer-by ever held one.

## 23. Live directions (27 December 2026)

Code: `src/game/directions.js`; the way itself comes from `route` in `src/entities/traffic.js`.

- **Why.** The owner could not find Billu: his mark was a grey-blue square on a grey map, he was not in the place list, and the first phone call of the story replaced whatever place you had picked. All three are fixed.
- **What it shows.** An arrow, the distance to the next turn, the street it leads on to, the place and the distance left. It works for your own waypoint and for story goals, on foot and in a vehicle, and hides during races, scenes and in the Metro.
- **Turns** are read from the line: a change of direction of more than 34° within about 26 m, at a junction of three or more roads. A bend with nowhere else to go is not announced.
- **Checked.** 59 trips between places, 216 turns: every one says the side the line really goes. A drive from the Inner Circle to India Gate gives 14 instructions in order and ends with "You have arrived". Working out a route takes about 1 ms.
- **Fixed while testing.** A new route was worked out every 1.2 seconds, so on big roundabouts it changed its mind and said "Turn around". It now keeps its route while you are within 20 m of it (26 m on foot).
- **One-way streets** are kept to in a vehicle, unless that is more than 1.7 times as long plus 150 m.
- **Limits.** On foot the line can cross a hedge or a railing: walk round it or jump. Some lanes have no name on the map, so the panel gives only the side.

## 24. Rifles, grenades, blood, street events and the auto men (27 December 2026)

Code: `src/entities/weapons.js`, `src/game/grenades.js`, `src/game/aftermath.js`, `src/game/wild.js`, `src/game/autowale.js`. All of it was run by script and looked at in pictures; none of it has been played by hand by whoever wrote this.

- **Scope.** M24 at 4.5 times: somebody 110 m away went down with one shot. The scope shows the zoom and the distance. Both rifles and their rounds cost what the list says (₹40,900 for the pair and 15 rounds).
- **Grenade.** Thrown about 15 m, went off 2.75 s after leaving the hand. In the middle of five people it killed three and left two with 7 and 9 health. Beside Prachin Hanuman Mandir it did not go off.
- **Reloading.** An empty pistol reloads itself; a half-full one is topped up after 2.2 quiet seconds.
- **Money.** ₹4,000 to ₹6,000 in the drops seen; walking over it adds it.
- **Kick.** 15 a kick, the person curls up and stays down about 1.3 s longer. Seven kicks from full health to dead. A body only shifts a little.
- **Blood.** In the sun it first looked pink, because the white shine of the sun lay over a dark red. Now the shine itself is red and dull.
- **Police at 60%.** 60 health; one bullet costs you 7.5.
- **Lights.** A car you duck down in goes dark: headlights, halo, brake lights and engine sound. They come back when you sit up or drive.
- **Street events.** Each of the six was started and ran to its end by itself in 11 to 39 seconds; three in five minutes of standing still. The racers peaked at 68 km/h. The hothead cost 30 health at most and gives up when you walk away. Stopping the thief paid ₹1,800. None started during a chase.
- **Auto men.** Tried at four auto stands with two and three stars. They come out when the first police car is 50 to 53 m away, 12 to 17 men in each fight. Of 58 men, 35 had a gun (60%), 12 a knife and 11 their hands. Nine of them were killed. Standing still you can still be arrested (once in the four). After you get away all of them were back in their autos in 11 s with no weapon left out. None came out at the Hanuman Mandir, at Bangla Sahib or during a mission. Hurt one of them and only he runs off. A game step with 10 of them fighting takes 3.5 ms against 2.8 without.
- **Found while testing.** The list of parked autos could name one twice, which stopped the game. Fixed. The second kick missed because the first had pushed the person out of reach; the player now steps in.
- **Random play.** Ten game minutes of random keys with every weapon: no errors. The auto men came out 7 times, one street event got a chance to start, and no passer-by was left holding a gun.
- **Speed.** The same as before on the M5 at rush hour: a game step 2.3 ms against 2.2, a frame 12.5 ms against 14.1. All the new parts together take about 0.01 ms a step while nothing is going on.

## 25. SCAR-L, stronger auto men, help while driving and zoom on a trackpad (27 December 2026)

Code: `src/entities/weapons.js` (`scar`, `aims`, `MATES`), `src/entities/hats.js` (`scar`), `src/game/autowale.js`, `src/game/grenades.js`. Run by script and looked at in pictures, not played by hand.

- **SCAR-L.** Ten shots in one second with the button held, reloads by itself. Bought from the trunk with a click: ₹45,000, and ₹900 for 30 rounds. Its model is our own, with no maker's marks.
- **Aiming.** A tap on the right button or `K` puts the sight up and the next one takes it down; holding still works; running puts it down. `Z` zoomed from 4.5 to 10 times in 0.8 s and `C` back out. Two fingers on a trackpad now zoom by how far they move, where every small scroll used to count as a full step.
- **Auto men in a fight on foot.** Five fights with three stars: 12 to 36 men came in each, 11 grenades thrown, most of them landing within about a metre of the target. 3 of 126 auto men died against 61 officers: they are 80% stronger than an officer, and there are more of them.
- **While driving.** They were called at 44 to 46 km/h, 2 to 7 seconds after the police came near, once only after 50 seconds because no auto was about. Up to 7 autos drove at the police in one chase, and 3 to 6 police cars were stopped. Now and then no auto is near and nobody comes.
- **Where they do not come.** None at the Hanuman Mandir or Bangla Sahib with police around. They do come during a mission now. After the police are gone everybody was back in the autos in 8 s with no weapon left out.
- **You are not blamed** for what they do: no crime was counted for any of their grenades.
- **Found while testing.** Going down into the Metro while crouching, just as an officer fired, stopped the game. Fixed (`cover` in `player.js`).
- **Random play.** Twelve game minutes of random keys with police and every weapon: no errors after that fix. A game step with 14 of them fighting takes 1.29 ms against 1.25 without.
- **Sound on the live site.** Checked with a real click on Play: the sound runs and something is heard. Browsers keep a page silent until the first click or key.
- **Mouse look.** Reported by the owner: moving the mouse stopped turning the view. When the browser refuses to hold the mouse once (it does for about a second after `Esc`), the game used to give up on it and only dragging turned the view. It now asks again by itself and at the next key or click, and moving the mouse turns the view even while the mouse is loose; at the left or right edge it keeps turning (`src/core/input.js`). Tested with a browser that always refuses, and with one that refuses the first time.
