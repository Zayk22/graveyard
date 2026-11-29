import { describe, it, expect } from "vitest";
import {
  STORAGE_KEY,
  loadState,
  parseStored,
  saveState,
  serialise,
  type StorageLike,
} from "./storage";
import type { StoredState } from "./types";

const valid: StoredState = {
  version: 1,
  alertsText: "some alerts",
  exorcised: {
    "hex-gaming": {
      id: "hex-gaming",
      displayName: "Hex Gaming Pass",
      exorcisedOn: "2024-02-29",
      monthlyKobo: 10_000_000,
      paidKobo: 240_000_000,
      chargeCount: 24,
    },
  },
};

function stubStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

const throwing: StorageLike = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

function withRecord(patch: Record<string, unknown>): string {
  const rec = { ...valid.exorcised["hex-gaming"], ...patch };
  return JSON.stringify({ ...valid, exorcised: { "hex-gaming": rec } });
}

describe("storage", () => {
  it("uses the documented key", () => {
    expect(STORAGE_KEY).toBe("graveyard:v1");
  });

  it("round-trips a valid state", () => {
    expect(parseStored(serialise(valid))).toEqual(valid);
  });

  it("accepts an empty exorcised map", () => {
    const s: StoredState = { version: 1, alertsText: "", exorcised: {} };
    expect(parseStored(serialise(s))).toEqual(s);
  });

  it("returns null for null, empty and malformed JSON", () => {
    expect(parseStored(null)).toBeNull();
    expect(parseStored("")).toBeNull();
    expect(parseStored("{not json")).toBeNull();
  });

  it("returns null for non-object JSON", () => {
    for (const raw of ["null", "42", '"x"', "[]", "true"]) {
      expect(parseStored(raw)).toBeNull();
    }
  });

  it("returns null for a wrong or missing version", () => {
    expect(parseStored(JSON.stringify({ ...valid, version: 2 }))).toBeNull();
    expect(parseStored(JSON.stringify({ ...valid, version: "1" }))).toBeNull();
    const { version: _v, ...noVersion } = valid;
    void _v;
    expect(parseStored(JSON.stringify(noVersion))).toBeNull();
  });

  it("returns null for wrong top-level field types", () => {
    expect(parseStored(JSON.stringify({ ...valid, alertsText: 5 }))).toBeNull();
    expect(parseStored(JSON.stringify({ ...valid, exorcised: [] }))).toBeNull();
    expect(parseStored(JSON.stringify({ ...valid, exorcised: null }))).toBeNull();
  });

  it("returns null when a record has the wrong field types", () => {
    expect(parseStored(withRecord({ displayName: 3 }))).toBeNull();
    expect(parseStored(withRecord({ monthlyKobo: "100" }))).toBeNull();
    expect(parseStored(withRecord({ exorcisedOn: 20240229 }))).toBeNull();
  });

  it("returns null for invalid or non-existent dates", () => {
    for (const d of ["2023-02-30", "2023-13-01", "2023-00-10", "2023-1-1", "yesterday", ""]) {
      expect(parseStored(withRecord({ exorcisedOn: d }))).toBeNull();
    }
  });

  it("accepts a real leap day and rejects a fake one", () => {
    expect(parseStored(withRecord({ exorcisedOn: "2024-02-29" }))).not.toBeNull();
    expect(parseStored(withRecord({ exorcisedOn: "2023-02-29" }))).toBeNull();
  });

  it("returns null when the record id does not match its key", () => {
    expect(parseStored(withRecord({ id: "other" }))).toBeNull();
  });

  it("returns null for floats, negatives, strings, NaN and unsafe integers in money and count fields", () => {
    for (const field of ["monthlyKobo", "paidKobo", "chargeCount"]) {
      for (const bad of [1.5, -1, "5", null, 2 ** 53, 1e300]) {
        expect(parseStored(withRecord({ [field]: bad }))).toBeNull();
      }
      // NaN serialises to null in JSON, so it is covered by null above.
      expect(parseStored(withRecord({ [field]: Number.NaN }))).toBeNull();
    }
  });

  it("returns null for a __proto__ key", () => {
    const raw = '{"version":1,"alertsText":"","exorcised":{"__proto__":{"id":"__proto__"}}}';
    expect(parseStored(raw)).toBeNull();
  });

  it("drops unknown extra fields", () => {
    const raw = JSON.stringify({ ...valid, extra: 1 });
    expect(parseStored(raw)).toEqual(valid);
  });
});

describe("loadState and saveState", () => {
  it("saves then loads through a plain stub", () => {
    const store = stubStorage();
    saveState(valid, store);
    expect(store.data[STORAGE_KEY]).toBe(serialise(valid));
    expect(loadState(store)).toEqual(valid);
  });

  it("returns null when nothing is stored", () => {
    expect(loadState(stubStorage())).toBeNull();
  });

  it("returns null for corrupt stored text", () => {
    expect(loadState(stubStorage({ [STORAGE_KEY]: "{oops" }))).toBeNull();
  });

  it("returns null when getItem throws", () => {
    expect(loadState(throwing)).toBeNull();
  });

  it("does not throw when setItem throws", () => {
    expect(() => saveState(valid, throwing)).not.toThrow();
  });

  it("handles a storage that is missing", () => {
    expect(loadState(undefined)).toBeNull();
    expect(() => saveState(valid, undefined)).not.toThrow();
  });

  it("does not throw with the default storage when there is no window", () => {
    expect(() => loadState()).not.toThrow();
    expect(() => saveState(valid)).not.toThrow();
  });
});
