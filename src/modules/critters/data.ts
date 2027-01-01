// The small creatures of the meadows: when they are out, how they move, and what is written about them in the album.
export interface Critter {
  id: string; name: string; note: string;
  /** how high it flies, how fast, and how large it is shown */
  high: number; speed: number; size: number;
  /** wing beats: how often and how wide. 0: it crawls or hops */
  beat: number; wide: number;
  /** it shines in the dark */
  glows?: true;
  /** how often one meets it, beside the others of its set */
  often: number;
}
export interface CritterSet { name: string; hours: [number, number]; when: string; prize: number; list: Critter[] }
export const SETS: CritterSet[] = [
  { name: 'Early birds', hours: [5.5, 12], when: 'from dawn to noon', prize: 30, list: [
    { id: 'white', name: 'Milk wing', note: 'First one up. It has breakfast in the daisies and is gone by lunch.', high: 1, speed: 1.5, size: 1.25, beat: 15, wide: 1.05, often: 4 },
    { id: 'lemon', name: 'Lemon wing', note: 'Clover once knitted a shawl in this yellow. It sat on it all morning.', high: 1.1, speed: 1.7, size: 1.25, beat: 15, wide: 1.05, often: 3 },
    { id: 'lady', name: 'Ladybird', note: 'Seven dots. Pip has counted them twice, to be sure.', high: 0.35, speed: 0.7, size: 1.9, beat: 30, wide: 0.5, often: 3 },
    { id: 'peacock', name: 'Peacock eye', note: 'The eyes on its wings are painted on. They still make you feel looked at.', high: 1.15, speed: 1.8, size: 1.3, beat: 11, wide: 1.1, often: 1.5 },
  ] },
  { name: 'Sun catchers', hours: [12, 19], when: 'from noon to sunset', prize: 40, list: [
    { id: 'monarch', name: 'Monarch', note: 'It has come a long way, over the sea and back. It will not say why.', high: 1.15, speed: 1.9, size: 1.35, beat: 10, wide: 1.1, often: 4 },
    { id: 'blue', name: 'Sky scrap', note: 'Dilly says a piece of the sky came off. She has a shade of paint named after it.', high: 1, speed: 1.7, size: 1.2, beat: 15, wide: 1.05, often: 3 },
    { id: 'dragon', name: 'Dragonfly', note: 'It can stand still in the air. Nobody else in town can, and Rusty has tried.', high: 1.25, speed: 3, size: 1.35, beat: 42, wide: 0.35, often: 2.5 },
    { id: 'gold', name: 'Gold dust', note: 'People make a wish when they see one. Some people have a whole list ready.', high: 1.3, speed: 2.1, size: 1.35, beat: 13, wide: 1.05, often: 1.2 },
  ] },
  { name: 'Night shift', hours: [19, 5.5], when: 'after dark', prize: 50, list: [
    { id: 'glow', name: 'Firefly', note: 'It blinks to say hello. Blink back, it likes that.', high: 1.1, speed: 1.1, size: 1.9, beat: 26, wide: 0.6, glows: true, often: 4 },
    { id: 'song', name: 'Cricket', note: 'The whole night orchestra is him and two cousins.', high: 0.1, speed: 1.9, size: 1.9, beat: 0, wide: 0, often: 3 },
    { id: 'ember', name: 'Ember moth', note: 'It sits by the campfire until it is warm, and takes a little of the red along.', high: 1.05, speed: 1.6, size: 1.35, beat: 14, wide: 1, often: 2.5 },
    { id: 'moon', name: 'Moon moth', note: 'Large, pale and very polite. Grandpa saw one on his first night in town.', high: 1.35, speed: 1.5, size: 1.4, beat: 7, wide: 1.1, often: 1.2 },
  ] },
];
/** What a new one is worth, and one that is in the album already. */
export const NEW = 5, KNOWN = 1;
