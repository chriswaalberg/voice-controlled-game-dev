// Every number worth tweaking, in one place. Add a section per part of the game (world, player, enemies, ...).
export const CONFIG = {
  view: {
    sharpness: 1.5,     // highest pixel ratio (Retina = 2); lower = faster on a big screen, slightly less sharp
  },
  pad: {
    deadZoneLeft: 0.15, // round dead zone of the left stick (fraction of full travel)
    deadZoneRight: 0.1, // same for the right stick; small, otherwise aiming feels 'sticky'
    curve: 1.5,         // right stick: >1 = small nudges very precise, full travel still fast
  },
};
