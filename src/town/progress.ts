// How far the story is. Only the chapters module writes it; everybody may read it.
import { slice } from '../core/save';

export const progress = slice('progress', () => ({
  chapter: -1,
  /** number of the chapter just finished, until the next begins */
  done: 0,
  /** the counters when the chapter began */
  base: {} as Record<string, number>,
  /** chapters whose opening gift was given */
  gifts: [] as number[],
}));
/** The current chapter, from 0. */
export const chapter = (): number => progress.chapter;
