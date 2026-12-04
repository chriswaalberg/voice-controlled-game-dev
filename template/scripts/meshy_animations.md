# Meshy animations that work well

Use with `ANIMS="<id>:<label>,..." node scripts/make_model.mjs ...`. The label is the clip name in the game
(`hero.play('walk')`). The full list (about 600 ids, with previews) is Meshy's animation library:
https://docs.meshy.ai/en/api/animation-library

Tried and tested in earlier games. Names are Meshy's own; the note says what the clip is good for.

## Figures (two legs: `figure`)
Default: `0:idle,30:walk,15:run,4:attack,178:hit,189:death`

| id | Meshy name | good for | note |
|---|---|---|---|
| 0 | Idle | idle | default |
| 11 | Idle 1 | idle | right fist pushes forward |
| 85 | Axe Stance | idle | holding a big weapon |
| 89 | Combat Idle | idle | ready to fight |
| 31 | Catching Breath | idle | only the end (panting) looks good |
| 54 | Squat Stance | idle | the squat is only a short moment |
| 30 | Casual Walk | walk | default |
| 21 | Walk Fight Forward | walk | |
| 111 | Injured Walk | walk | |
| 112 | Frankenstein Walk | walk | stiff, puppet-like |
| 113 | Mummy Stagger | walk | slow dragging |
| 119 | Slow Orc Walk | walk | heavy and slow |
| 512 | Male Head-down Charge | walk | charging |
| 524 | Cautious Crouch Walk Forward | walk | fists in front of the face |
| 557 | Limping Walk 3 | walk | zombie |
| 558 | Limping Walk | walk | |
| 559 | Sneaky Walk | walk | small steps, slides a bit |
| 560 | Spear Walk | walk | staff in one hand |
| 14 | Run 2 | run | |
| 15 | Run 3 | run | default |
| 539 | Run Fast 2 | run | |
| 4 | Attack | attack | default |
| 92 | Double Combo Attack | attack | whip, two hits |
| 128 | Heavy Hammer Swing | attack | |
| 214 | Punch Forward with Both Fists | attack | |
| 219 | Right-hand Sword Slash | attack | |
| 221 | Charged Upward Slash | attack | two hands |
| 237 | Charged Axe Chop | attack | long (7.7 s), starts crouched |
| 389 | Grip and Throw Down | attack | grabs someone and throws them down |
| 129 | Mage Spell Cast | spell | |
| 178 | Hit Reaction | hit | default |
| 189 | Dying Backwards | death | default |
| 266 | Lie Down, Hands Spread | sleep | |
| 344 | Stand Up 1 | wake | |
| 59 | Victory Cheer | victory | |

## Beasts (four legs: `beast`)
Default: `1184:idle,1204:walk,1189:run,1196:attack,1190:hit,1180:death,1188:sleep`

| id | Meshy name | good for |
|---|---|---|
| 1182 | leopard_idle | idle (calm) |
| 1184 | leopard_idle_fight | idle (ready to fight) |
| 1209 | leopard_walk_forward | walk (calm) |
| 1204 | leopard_walk_fight_forward | walk |
| 1189 | leopard_run_fight_forward | run |
| 1196 | leopard_pounce02 | attack |
| 1197 | leopard_tail_whip01 | attack (tail) |
| 1194 | leopard_roar_loop | roar |
| 1190 | leopard_cower | hit |
| 1180 | leopard_dead | death |
| 1188 | leopard_lying | sleep |
| 1191 | leopard_sit | sit |

Meshy also has sets for dog (1104–1108), horse (1152–1179), wolf (1249–1264), fox, rabbit and more: see the library.
Found a good one? Add it to this list (and to the template's copy, see `CLAUDE.md`).
