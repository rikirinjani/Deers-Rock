/**
 * One process-global selection (Epic X M10.6). Core knows no country, so a slot
 * starts empty: reading it before a default is registered or a pack is selected
 * is an error, not a silent fallback.
 */
export interface Slot<T> {
  get(): T;
  use(value: T): void;
  /** Back to the registered default (or to empty when there is none). */
  reset(): void;
  /** Does not touch a selection already made with use(). */
  setDefault(value: T): void;
}

export function createSlot<T extends object>(name: string): Slot<T> {
  let fallback: T | undefined;
  let selected: T | undefined;
  return {
    get: () => {
      const value = selected ?? fallback;
      if (!value) throw new Error(`No ${name} is set: select a country pack or register the defaults before use`);
      return value;
    },
    use: value => { selected = value; },
    reset: () => { selected = undefined; },
    setDefault: value => { fallback = value; },
  };
}
