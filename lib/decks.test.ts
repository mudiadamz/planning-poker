import { describe, expect, it } from "vitest";

import { compareVotes, DECK_PRESETS } from "./decks";

const sortVotes = (votes: string[]) => [...votes].sort(compareVotes);

/** Small seeded generator, so a failing shuffle can be reproduced. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function shuffle(values: string[], random: () => number): string[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

describe("compareVotes", () => {
  it("sorts a fraction by its value", () => {
    expect(sortVotes(["2", "1", "40", "1/2", "20", "8"])).toEqual([
      "1/2", "1", "2", "8", "20", "40",
    ]);
  });

  it("sorts T-shirt sizes from smallest to largest", () => {
    expect(sortVotes(["L", "XXL", "S", "XL", "XS", "M"])).toEqual([
      "XS", "S", "M", "L", "XL", "XXL",
    ]);
  });

  it('puts "?" and unknown values after numbers and sizes', () => {
    expect(sortVotes(["?", "3", "1/2"])).toEqual(["1/2", "3", "?"]);
    expect(sortVotes(["?", "XL", "S"])).toEqual(["S", "XL", "?"]);

    const mixed = sortVotes(["?", "banana", "M", "5", "☕", "XS", "1"]);
    expect(mixed.slice(0, 4)).toEqual(["1", "5", "XS", "M"]);
    expect(new Set(mixed.slice(4))).toEqual(new Set(["?", "banana", "☕"]));
  });

  it.each(DECK_PRESETS)("restores the $label deck from any order", ({ cards }) => {
    const random = seededRandom(42);
    for (let i = 0; i < 200; i++) {
      const shuffled = shuffle(cards, random);
      expect(sortVotes(shuffled), shuffled.join(" ")).toEqual(cards);
    }
  });
});
