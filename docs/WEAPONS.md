# Weapons

**Step 1 is built** (27 December 2026): changing weapons, aiming, the cricket bat, folding knife, katta and 9 mm pistol, people running from shots, and police who shoot from three stars. Steps 2 and 3 are still a plan and wait for the owner's yes.

## How to get and use them

- **Billu's trunk** is on Middle Circle beside M Block. **Branch no. 2**, run by his brother Tillu, is on the Central Park footpath about 12 m from where a new game starts. Both have a painted board and a red badge with a pistol on the maps. Cash only, and no sale while the police are after you.
- Cameras cover the starting place, so a gun drawn there brings one star. The seller warns you when you buy one.
- Rounds are extra: 6 for the katta ₹180, a magazine of 13 for the pistol ₹400. These two prices are our own choice. The knife was cut from ₹600 to ₹200 by the owner, and a new game now starts with ₹5,000. You can carry 36 and 117.
- `1` fists, `2` stick or spanner, `3` bat, `4` knife, `5` katta, `6` pistol. The mouse wheel works too, and `0` puts the weapon away.
- Hold right click to aim, click to fire, `R` to reload.
- An arrest takes the katta, the pistol and all rounds. The hospital leaves you fists and the bat.

Code: `src/entities/weapons.js` (numbers and rules), `src/game/dealer.js` (Billu), `src/entities/police.js` (`shoot`). What was measured is in [FINDINGS.md](FINDINGS.md), section 22.

## What the numbers are measured against

These are already in the game (`src/main.js`, `src/entities/`).

| Who or what | Health |
|---|---|
| You | 100 |
| Passer-by | 60 |
| Gang member | 34 or 55 |
| Police officer | 90 |
| Pappu Crane | 200 |
| Ordinary car | 100 |
| Thar, Defender | 100, but they take only 48% and 18% of the damage |

| Already hurts | Damage |
|---|---|
| Punch | 14 to a gang member, 17 to others |
| Stick | 24 to a gang member, 26 to others |
| Police lathi, on you | 7, or 11 from three stars |
| Car explosion | up to 110 on you and 90 on others, falling to nothing by about 9 m |

## The weapons

Damage is for one hit on the body. A pistol or rifle shot to the head counts double. "Hits" is how many put down a passer-by, an officer and an ordinary car.

### In the hand

| Weapon | Damage | Speed | Hits: passer-by / police / car | Price |
|---|---|---|---|---|
| Fists (in the game) | 17 | fast | 4 / 6 / no | free |
| Stick (in the game) | 26 | medium | 3 / 4 / no | picked up |
| Cricket bat | 32 | slow, knocks people back | 2 / 3 / 25 | ₹900 |
| Spanner | 36 | medium | 2 / 3 / 17 | taken from gang members |
| Folding knife | 40 | fast, short reach, silent | 2 / 3 / no | ₹200 |

### Guns

| Weapon | Damage | Shots a second | Rounds | Good up to | Hits: passer-by / police / car | Price |
|---|---|---|---|---|---|---|
| Katta (country-made pistol) | 45 | one, then 2 s to reload; 1 in 12 misfires | 1 | 20 m | 2 / 2 / 12 | ₹1,500 |
| 9 mm pistol | 25 | 3 | 13 | 45 m | 3 / 4 / 20 | ₹6,000 |
| Double-barrel shotgun | 120 up close, 40 at 12 m, 0 at 30 m | 2, then 2.5 s to reload | 2 | 12 m | 1 / 1 / 4 | ₹9,000 |
| 9 mm carbine | 16 | 10 | 30 | 50 m | 4 / 6 / 34 | ₹15,000 |
| Old bolt-action rifle | 85 | 0.7 | 10 | 150 m | 1 / 2 / 6 | ₹14,000 |
| Assault rifle | 32 | 8 | 20 | 110 m | 2 / 3 / 15 | from four stars, off the police |

### Thrown and Diwali

| Weapon | Damage | Reach | What it does | Price |
|---|---|---|---|---|
| Sutli bomb | 35 | 3 m | Loud. Everybody within 40 m runs, and police go and look: good for getting away | ₹150 for 5 |
| Diwali rocket | 50 | 2.5 m | Flies wobbly, sets a car's paint alight | ₹300 for 3 |
| Petrol bomb | 15 a second | 3 m circle for 6 s | Burns; 18 a second to a car, so an ordinary one is wrecked just before the fire goes out | ₹400 |

A Defender takes 18% of all this: about 112 pistol shots.

## Against you

- Gang members and police do **half** the damage above, so a pistol needs 8 hits to put you down. Without that, four officers would end a chase in two seconds.
- **Bulletproof vest:** 100 extra, used up before your health. ₹3,500.
- In a sports car or the Defender you still do not die in a crash, but bullets go through the windows at 30%.

## The police

| What you do | What happens |
|---|---|
| Show a gun where an officer or a camera sees it | One star |
| Fire it | Two stars |
| Hurt somebody with it | Two to three stars |
| Shoot an officer | Three stars or more |

One and two stars: lathis, as now. **Three stars and above:** pistols, held only by officers in uniform. Carbines and rifles at four and five stars come with step 2. Being arrested costs you all guns, as in Vice City; the hospital leaves you your fists and the bat.

## Handling

Firing from vehicles is step 2 and not in the game yet.

- `1` to `6` or the mouse wheel changes weapon, `0` puts it away. Right click aims with a gun (it still blocks with fists), click fires, `R` reloads on foot.
- Aiming pulls softly to the nearest person, as in Vice City. From a car or bike you can fire the pistol and the carbine to the side.
- Rounds left are shown beside your health. Hit cars show holes, broken windows and flat tyres.

## Rules that stay

- **No weapon works within the calm area of a place of worship, India Gate or the War Memorial.** It is put away by itself, a shot fired from outside does no harm in there, and nothing burns there. Fireworks too.
- Government buildings stay closed. A gun shown at a gate brings the guards and two stars.
- **No sword, kirpan, trishul or any other weapon with a religious meaning,** for you or anyone else.
- Guns have no brand names. They are drawn for this game, not copied from a real maker or another game.
- Not sold in real shops: they come from one invented dealer and from the story.
- Little blood, no lost limbs, and nobody can be tortured.

## Order of building

1. **Done.** Changing weapons, aiming, bat, knife, katta and pistol; people run; police shoot from three stars.
2. Shotgun, carbine, both rifles, the vest and firing from vehicles.
3. Sutli bomb, rocket and petrol bomb with fire.

The missions already made stay fist fights, so that Pappu Crane is still beaten by blocking and not from 40 m away.
