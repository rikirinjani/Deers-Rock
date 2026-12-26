/** Epic X M10.6: configureCountry switches all 15 country slots (10 locale, 5 billing) together. */
import { describe, it, expect, afterEach } from "vitest";
import { configureCountry, type Country } from "../src/locale/configure-country.js";
import * as locale from "../src/locale/registry.js";
import * as billing from "../src/engine/billing/registry.js";

// Taken from the registries themselves, so a slot added later is covered too.
const getters = Object.entries({ ...locale, ...billing }).filter(([name]) => name.startsWith("get")) as [string, () => object][];
const slots = () => getters.map(([, get]) => get());
const classNames = () => slots().map(s => s.constructor.name);

afterEach(() => { configureCountry("ID"); });

describe("configureCountry", () => {
  it("US selects the US class in every slot, ID restores the original objects", () => {
    expect(getters).toHaveLength(15);
    const defaults = slots();
    expect(classNames().filter(n => !n.startsWith("Indonesia"))).toEqual([]);

    configureCountry("US");
    expect(classNames().filter(n => !n.startsWith("US"))).toEqual([]);

    configureCountry("ID");
    slots().forEach((s, i) => expect(s, getters[i]![0]).toBe(defaults[i]));
  });

  it("rejects an unknown country and leaves the selection as it was", () => {
    configureCountry("US");
    const before = slots();
    expect(() => configureCountry("us" as Country)).toThrow(/Unknown country/);
    slots().forEach((s, i) => expect(s, getters[i]![0]).toBe(before[i]));
  });
});
