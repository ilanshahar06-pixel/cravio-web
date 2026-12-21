import { describe, expect, test } from "bun:test";
import { readProviders } from "./providers";

describe("readProviders", () => {
  test("only providers switched on count; anything unreadable is null", () => {
    expect(readProviders({ external: { github: false, apple: true, google: true } })).toEqual({ github: false, apple: true });
    expect(readProviders({ external: {} })).toEqual({ github: false, apple: false });
    expect(readProviders(null)).toBeNull();
    expect(readProviders({ nope: 1 })).toBeNull();
  });
});
