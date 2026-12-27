# Content rules

The game is set among real places that matter to people. These rules apply to every change, whoever makes it.

## Places of worship

Every faith on the map is treated the same way: temples, mosques, dargahs, gurdwaras, churches, Jain temples, the Christian cemetery, Chabad House and the Buddhist pilgrims' rest house.

1. **They are closed.** Nobody goes inside the building or its grounds: not the player, not people on foot, not police, not vehicles. This holds at any height and however they got there (walking, jumping, climbing, driving, being thrown, or being placed there by a mission).
2. **They are seen from outside.** Doors stay shut or dark. We do not model interiors, altars, idols or scriptures.
3. **Sixteen metres around them is a calm area.** No punching, no stealing vehicles, nobody is hurt or run over, explosions do no harm, police do not hit anyone, and strangers do not start fights. Sports cars do not spit flames there, street furniture does not break, and it is no place to hide from the police. A driver who has stopped may give you a lift.
4. **No mission starts, ends or fights there.** No crime story mentions one.
5. **No crude likeness of a deity, guru, prophet or saint,** and no hand-drawn holy symbol that could come out wrong. If it can't be done respectfully, leave it plain. Signs carry only the name of the place. A place without a model of its own is drawn as a plain pale stone building with arched windows, the same for every faith, never as a shop or office with adverts, air conditioners or tanks (`src/world/shrines.js`).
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
| Weapons are put away there, and shots from outside do no harm there | `closed()`, `calm()` and `wound()` in `src/entities/weapons.js` |
| Police never shoot at or from there | `shoot()` in `src/entities/police.js` |

`building` and `grounds` in the data are closed. `calm` marks places the map gives only as a point, so there is no outline to close: those keep the calm area but have no building of their own in the game.

If you add a new way to move, hurt or damage, check it against `world.holy.peace(x, z)` and `world.holy.within(x, z, 0, true)`.

## Government buildings and memorials

1. **Government buildings are closed.** They are fenced and guarded, and nobody gets in, on foot or by vehicle, at any height (`src/world/security.js`, list in `src/world/govData.js`, made by `node pipeline/government.mjs --write`). Leaning on a fence earns a warning; keeping at it or ramming a gate brings the police.
2. **The national emblem is left out,** and no office, party or living politician is shown or named in a story.
3. **India Gate and the National War Memorial** are open to walk around, with the same calm area as a place of worship. No names of the fallen are copied, and the figure under the canopy is a plain stand-in, not a portrait.

## Weapons

1. **No sword, kirpan, trishul or any other weapon with a religious meaning,** for anyone.
2. **No weapon works** near a place of worship, India Gate or the War Memorial, in the Metro, or inside a shop. A gun shown at a government gate brings the guards.
3. **Only police in uniform carry a gun** besides you, and the auto-rickshaw men who come to your help against the police (asked for by the owner; some of them have a SCAR-L or grenades). Passers-by never do. Their grenades never kill a passer-by, and like yours do nothing within 30 m of a place of worship.
4. **No real shop sells them.** Billu and his trunk are invented. The two rifles carry their common names, Kar98 and M24, and no maker's name or mark.
5. **Blood on the ground is allowed** (asked for by the owner), but no lost limbs, no open wounds and no torture. None at a place of worship or a memorial, where nobody can be hurt anyway.

## People

- No joke, insult, voice line or behaviour based on religion, caste, region, language, skin colour, gender or disability.
- Dress never decides how somebody behaves in the game. One exception, to protect: nobody in a turban, skull cap or other head covering is cast as the thief, the brawler or the hothead in a street event (`men()` in `src/game/wild.js`).
- Street slang stays mild, and is never used near a place of worship.

## Street events

Fights, a phone snatcher, a hothead, bike racers, two quarrelling drivers and a happy man (`src/game/wild.js`). One at a time, a minute or more apart, nobody dies of them, and none during a mission or a chase, within 45 m of a place of worship or a memorial, or within 30 m of a government gate. The pause menu can switch them off.

## Sounds

- Clips from films and TV are not ours. They stay in `src/sounds/local`, which git ignores, and never go to GitHub or the live site.

## Real names

- Brands, shops and buildings appear only as scenery that can be seen from the street. No claim is made about them.
- Police and drivers are invented people.
