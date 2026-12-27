# Weapons

**Step 1 is built** (27 December 2026): changing weapons, aiming, the cricket bat, folding knife, katta and 9 mm pistol, people running from shots, and police who shoot from three stars. The hand grenade, two scoped rifles (Kar98, M24) and the SCAR-L are built too, as the owner asked for them. The rest of steps 2 and 3 is still a plan and waits for the owner's yes.

## How to get and use them

- **Billu's trunk** is on Middle Circle beside M Block. **Branch no. 2**, run by his brother Tillu, is on the Central Park footpath about 12 m from where a new game starts. Both have a painted board and a red badge with a pistol on the maps. Cash only, and no sale while the police are after you.
- Cameras cover the starting place, so a gun drawn there brings one star. The seller warns you when you buy one.
- Rounds are extra: 6 for the katta ₹180, a magazine of 13 for the pistol ₹400. These two prices are our own choice. The knife was cut from ₹600 to ₹200 by the owner, and a new game now starts with ₹10,00,000. You can carry 36 and 117.
- **`Tab` takes out the next weapon.** `1` fists, `2` stick or spanner, `3` bat, `4` knife, `5` katta, `6` pistol, `7` hand grenade, `8` Kar98, `9` M24, `0` SCAR-L. The mouse wheel works too, and `1` puts the weapon away. A bar at the bottom right shows what you have, the rounds left and the keys for the one in your hand.
- **Aiming:** tap right click (two fingers on a trackpad) or `K` to aim and tap again to stop, or hold it. Click to fire. Nobody can hold two fingers down on a MacBook and scroll as well, so a tap is enough. **Guns reload by themselves**, at once when empty and to the full after 2.2 quiet seconds; `R` does it sooner.
- **Rifles:** aim to look through the scope. `Z` and `C` zoom in and out, so do `+` and `−`, the wheel and two fingers on a trackpad.
- **SCAR-L:** ₹45,000, a magazine of 30 for ₹900. Hold the button and it keeps firing, ten shots a second. No scope, only a small sight.
- **Scoped shots:** The aim is not helped: what the cross is on is what you hit.
- **Grenade:** aim to see where it lands, click to throw. It goes off after 3 seconds. Within 30 m of a place of worship it does not go off at all.
- **Kick:** click beside somebody who is lying on the ground, with fists, a stick, the bat or the knife in hand.
- An arrest takes the katta, the pistol and all rounds. The hospital leaves you fists and the bat.

Code: `src/entities/weapons.js` (numbers and rules), `src/game/dealer.js` (Billu), `src/entities/police.js` (`shoot`). What was measured is in [FINDINGS.md](FINDINGS.md), section 22.

## What the numbers are measured against

These are already in the game (`src/main.js`, `src/entities/`).

| Who or what | Health |
|---|---|
| You | 100 |
| Passer-by | 60 |
| Gang member | 34 or 55 |
| Police officer | 60 |
| Pappu Crane | 200 |
| Ordinary car | 100 |
| Thar, Defender | 100, but they take only 48% and 18% of the damage |

| Already hurts | Damage |
|---|---|
| Punch | 14 to a gang member, 17 to others |
| Stick | 24 to a gang member, 26 to others |
| Police lathi, on you | 4.2, or 6.6 from three stars |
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
| Kar98 (built) | 85 | 0.8 | 5 | 150 m, zoom 2 to 6 | 1 / 1 / 7 | ₹14,000, 5 rounds ₹500 |
| M24 (built) | 120 | 0.95 | 5 | 260 m, zoom 3 to 10 | 1 / 1 / 4 | ₹25,000, 5 rounds ₹700 |
| SCAR-L (built) | 28 | 10 | 30 | 90 m | 2 / 3 / 15 | ₹45,000, 30 rounds ₹900 |

### Thrown and Diwali

| Weapon | Damage | Reach | What it does | Price |
|---|---|---|---|---|
| Hand grenade (built) | 130 in the middle, nothing at the edge | 8 m | Goes off after 3 s. People, vehicles, street furniture and you | ₹1,000 |
| Sutli bomb | 35 | 3 m | Loud. Everybody within 40 m runs, and police go and look: good for getting away | ₹150 for 5 |
| Diwali rocket | 50 | 2.5 m | Flies wobbly, sets a car's paint alight | ₹300 for 3 |
| Petrol bomb | 15 a second | 3 m circle for 6 s | Burns; 18 a second to a car, so an ordinary one is wrecked just before the fire goes out | ₹400 |

A Defender takes 18% of all this: about 112 pistol shots.

## Changes the owner asked for on 27 December 2026

- **Police at 60%.** One number, `POLICE = 0.6` in `src/entities/weapons.js`, sets their health, what their lathis, bullets and cars do to you, and how fast they arrest you. The "police" hits in the tables above were worked out for 90 health, so they now need fewer.
- **Money.** Everybody who dies leaves ₹4,000 to ₹8,000 in notes on the ground. Walk over it. It is gone after two minutes.
- **Blood** spreads slowly from under somebody who is down, dries and fades.
- **Auto-rickshaw men** (`src/game/autowale.js`): any time police who are after you come within 55 m (95 m if you are driving), the men of every auto nearby go for them, up to 14 at a time, and autos that drive up later join in. In missions too. Out of ten men two have a SCAR-L, two have two grenades each and then a pistol, one a pistol and one a katta; two have a knife and two use their hands. They are **80% stronger than an officer** in health and in harm done (`MATES = 1.8 × POLICE`), and officers stay 40% weaker than you. Officers shoot back, or use the lathi on somebody with bare hands, and any of the men can be killed. Nobody shoots through you, a friend or a passer-by, or into a hand-to-hand fight. Never within 45 m of a place of worship or a memorial or 25 m of a government gate.
- **While you drive**, autos in the traffic turn and drive at the police cars with the man in the back shooting. When the police car has stopped they all get out. Those at the stands shoot as you pass.
- **Their grenades** are for police cars and officers standing together, never closer than 9 m to you on foot (13 m for a car), and one at a time. Passers-by are knocked over but not killed, you lose little if you run into one, and you are not blamed for it.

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

- `2` to `9` and `0`, `Tab` or the mouse wheel change weapon, `1` puts it away. Right click aims with a gun (it still blocks with fists), click fires, `R` reloads on foot.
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
