// Who the player can be. Another one is a line here, a name in NAMES, and a model (tools/art/build_heroes.py) called `<kind>_head`, `<kind>_body` and so on.

/** What they are called, in the order of HEROES. None of them is the name of a thing, or it would be translated. */
export const NAMES = ['Miso', 'Kiko', 'Lulu', 'Bao', 'Momo', 'Bibi'];

export interface Hero { kind: string; what: string; line: string; /** the colour most of their clothes have */ cloth: string }
export const HEROES: Hero[] = [
  { kind: 'cat', what: 'Kitten', line: 'Always lands on all four paws. Nearly always.', cloth: '#4a7fc4' },
  { kind: 'puppy', what: 'Puppy', line: 'Has said hello to everybody already. Twice.', cloth: '#3c8f8a' },
  { kind: 'rabbit', what: 'Bunny', line: 'Long ears, short naps, and a bow for every day.', cloth: '#7cc6a4' },
  { kind: 'panda', what: 'Panda', line: 'Never in a hurry. The bamboo is not running away.', cloth: '#f0b02e' },
  { kind: 'redpanda', what: 'Red panda', line: 'Found the hat under an oak. It fits!', cloth: '#5a8f5c' },
  { kind: 'hamster', what: 'Hamster', line: 'Small paws, full cheeks, big plans.', cloth: '#6aaee0' },
];
/** How far the colours of the clothes can be turned around the wheel: as they were sewn, and four others. */
export const TURNS = [0, 0.15, 0.32, 0.5, 0.74];
