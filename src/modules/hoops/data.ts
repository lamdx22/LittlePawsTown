// The ribbon runs: where each begins, and its hoops in the order one runs through them. They follow lanes and ways, so that nothing stands in between.
export interface Course {
  id: string; name: string;
  /** the board with the watch */
  post: [x: number, z: number, turn: number];
  hoops: [number, number][];
}
export const COURSES: Course[] = [
  { id: 'farm', name: 'Down to the pond', post: [69.8, 80.3, 0.2], hoops: [[65.6, 81.7], [60.9, 81.7], [56.2, 81.7], [51.5, 81.7], [46.8, 81.7], [42.1, 81.7], [37.4, 81.7], [32.6, 82], [31.5, 85.2]] },
  { id: 'park', name: 'Around the blossom lake', post: [104.9, 24.2, 0.2], hoops: [[108.6, 25.3], [113.4, 25], [118.2, 24.6], [123, 25.1], [127.6, 27], [129.2, 31.4], [126.4, 36], [121.4, 36.4], [116.2, 36.6], [111, 36.5], [106.6, 33.6], [104, 29]] },
  { id: 'ducks', name: 'Once around the ducks', post: [10.4, -30.9, -0.2], hoops: [[6.6, -32.9], [3.6, -35.2], [2.9, -39.4], [5, -43], [9.4, -43.5], [13.3, -42], [14.3, -37.4], [11.8, -33.1]] },
];
/** How much faster one runs, and seconds without a hoop until the ribbon is taken down. */
export const FASTER = 1.3, LOST = 25;
/** What the first time through is worth, a new best time, and any other. */
export const FIRST = 10, BETTER = 5, AGAIN = 1;
