# Content rules

The game is set among real places that matter to people. These rules apply to every change, whoever makes it.

## Places of worship

Every faith on the map is treated the same way: temples, mosques, dargahs, gurdwaras, churches, Jain temples, the Christian cemetery, Chabad House and the Buddhist pilgrims' rest house.

1. **They are closed.** Nobody goes inside the building or its grounds: not the player, not people on foot, not police, not vehicles. This holds at any height and however they got there (walking, jumping, climbing, driving, being thrown, or being placed there by a mission).
2. **They are seen from outside.** Doors stay shut or dark. We do not model interiors, altars, idols or scriptures.
3. **Sixteen metres around them is a calm area.** No punching, no stealing vehicles, nobody is hurt or run over, explosions do no harm, police do not hit anyone, and strangers do not start fights.
4. **No mission starts, ends or fights there.** No crime story mentions one.
5. **No crude likeness of a deity, guru, prophet or saint,** and no hand-drawn holy symbol that could come out wrong. If it can't be done respectfully, leave it plain. Signs carry only the name of the place.
6. **No jokes, slang, horns, litter, liquor or adverts** at or about them.

### How it is enforced

| What | Where |
|---|---|
| List of places, generated from OpenStreetMap | `src/world/worshipData.js`, by `node pipeline/worship.mjs --write` |
| The closed edge and the calm area | `src/world/worship.js`, called last in `World.collide` |
| Punching and taking vehicles | `src/entities/player.js` |
| People can't be hurt there | `src/entities/peds.js` |
| Police | `src/entities/police.js` |
| Explosions and messages | `src/main.js` |
| Mission locations | `spot()` in `src/game/missions.js` |

`building` and `grounds` in the data are closed. `calm` marks places the map gives only as a point, so there is no outline to close: those keep the calm area but have no building of their own in the game.

If you add a new way to move, hurt or damage, check it against `world.holy.peace(x, z)` and `world.holy.within(x, z, 0, true)`.

## People

- No joke, insult, voice line or behaviour based on religion, caste, region, language, skin colour, gender or disability.
- Dress never decides how somebody behaves in the game.
- Street slang stays mild, and is never used near a place of worship.

## Real names

- Brands, shops and buildings appear only as scenery that can be seen from the street. No claim is made about them.
- Police and drivers are invented people.
