/**
 * Epic X M10.6: the counters and the 14 registry slots are module state in
 * packages/core. They must exist once, whichever import path is used; a second
 * copy would give a wrong country or reused IDs without any error.
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import * as core from "@deers-rock/core";
import * as contracts from "@deers-rock/core/contracts";
import * as locale from "../src/locale/registry.js";
import * as billing from "../src/engine/billing/registry.js";
import * as counters from "../src/engine/world-counters.js";
import * as drugs from "../src/engine/drug-catalog.js";
import * as icdPool from "../src/patient/icd-pool.js";
import { configureCountry } from "../src/locale/configure-country.js";

const LOCALE_SLOTS = ["IdentityLocale", "ReferralNetwork", "CaseMix", "Calendar", "Formulary", "ProtocolSet", "ShiftSchedule", "Staffing", "EdDemand", "StayOutcomes"];
const BILLING_SLOTS = ["ClaimLifecycle", "ChargePolicy", "PayerAssigner", "PriceBook"];
const SLOTS = [...LOCALE_SLOTS, ...BILLING_SLOTS];

type Fns = Record<string, (v?: unknown) => unknown>;
const coreFns = core as unknown as Fns;
const legacyFns = { ...locale, ...billing } as unknown as Fns;

describe("core state exists once (vitest)", () => {
  afterEach(() => configureCountry("ID"));

  it("the slot list is complete", () => {
    const getters = (m: object) => Object.keys(m).filter(k => k.startsWith("get")).map(k => k.slice(3)).sort();
    expect(getters(locale)).toEqual([...LOCALE_SLOTS].sort());
    expect(getters(billing)).toEqual([...BILLING_SLOTS].sort());
    expect(Object.keys(core).filter(k => k.startsWith("use")).map(k => k.slice(3)).sort()).toEqual([...SLOTS].sort());
  });

  it.each(SLOTS)("%s is shared by the src path and the package", name => {
    const indonesian = legacyFns[`get${name}`]!();
    expect(coreFns[`get${name}`]!()).toBe(indonesian);
    const other = {};
    coreFns[`use${name}`]!(other);
    expect(legacyFns[`get${name}`]!()).toBe(other);
    legacyFns[`reset${name}`]!();
    expect(coreFns[`get${name}`]!()).toBe(indonesian);
  });

  it("the current counters are shared by the src path and the package", () => {
    const mine = core.createWorldCounters();
    expect(counters.C()).toBe(core.C());
    core.withCounters(mine, () => expect(counters.C()).toBe(mine));
    counters.withCounters(mine, () => expect(core.C()).toBe(mine));
    expect(counters.C()).toBe(core.C());
  });

  it("the drug catalogue and the diagnosis pool are the same objects on both paths", () => {
    for (const [name, value] of Object.entries({ ...drugs, ...icdPool })) expect((core as Record<string, unknown>)[name], name).toBe(value);
    expect(core.activeCatalog()).toBe(core.DRUG_CATALOG);
    configureCountry("US");
    expect(core.activeCatalog().length).toBeGreaterThan(core.DRUG_CATALOG.length);
    expect(drugs.activeCatalog()).toBe(core.activeCatalog());
  });

  it("the contracts entry holds no running code", () => {
    expect(Object.keys(contracts)).toEqual([]);
  });
});

describe("core alone has no country", () => {
  it("an unset slot throws, and registering defaults keeps an earlier selection", async () => {
    vi.resetModules();
    const fresh = await import("@deers-rock/core");
    const fns = fresh as unknown as Fns;
    expect(fresh.C()).not.toBe(core.C()); // really a new, empty copy
    for (const name of SLOTS) {
      expect(() => fns[`get${name}`]!(), name).toThrow(/^No .+ is set/);
      fns[`use${name}`]!({});
      fns[`reset${name}`]!();
      expect(() => fns[`get${name}`]!(), name).toThrow(/^No .+ is set/);
    }
    const selected = billing.getPriceBook();
    fresh.usePriceBook(selected);
    const defaults = { claimLifecycle: billing.getClaimLifecycle(), chargePolicy: billing.getChargePolicy(), payerAssigner: billing.getPayerAssigner(), priceBook: { ...selected } as typeof selected };
    fresh.registerBillingDefaults(defaults);
    expect(fresh.getPriceBook()).toBe(selected);
    fresh.resetPriceBook();
    expect(fresh.getPriceBook()).toBe(defaults.priceBook);
  });
});

/** The app compiled into a temporary folder, with core as an installed package: no prior build is used. */
describe("core state exists once (plain node, emitted JavaScript)", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  let dir: string;

  const emit = (from: string, to: string) => {
    for (const file of fs.readdirSync(from, { recursive: true, encoding: "utf-8" })) {
      if (!file.endsWith(".ts")) continue;
      const out = path.join(to, file.replace(/\.ts$/, ".js"));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const { outputText } = ts.transpileModule(fs.readFileSync(path.join(from, file), "utf-8"), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      fs.writeFileSync(out, outputText);
    }
  };

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "dr-core-"));
    const pkg = path.join(dir, "node_modules", "@deers-rock", "core");
    emit(path.join(root, "src"), path.join(dir, "dist"));
    emit(path.join(root, "packages", "core", "src"), path.join(pkg, "dist"));
    fs.copyFileSync(path.join(root, "packages", "core", "package.json"), path.join(pkg, "package.json"));
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ type: "module" }));
  });
  afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  it("package entry and compiled src paths share every slot and the counters", () => {
    fs.writeFileSync(path.join(dir, "check.js"), `
      import * as core from "@deers-rock/core";
      import * as locale from "./dist/locale/registry.js";
      import * as billing from "./dist/engine/billing/registry.js";
      import * as counters from "./dist/engine/world-counters.js";
      import { configureCountry } from "./dist/locale/configure-country.js";
      const legacy = { ...locale, ...billing };
      const read = m => ${JSON.stringify(SLOTS)}.map(n => m["get" + n]());
      const shared = () => { const a = read(core), b = read(legacy); return a.filter((v, i) => v === b[i]).length; };
      const id = read(core), out = { ID: shared() };
      configureCountry("US");
      out.US = shared();
      out.changed = read(core).filter((v, i) => v !== id[i]).length;
      configureCountry("ID");
      out.restored = read(core).filter((v, i) => v === id[i]).length;
      const mine = core.createWorldCounters();
      out.counters = core.C() === counters.C() && core.withCounters(mine, () => counters.C() === mine);
      console.log(JSON.stringify(out));
    `);
    const out = execFileSync(process.execPath, ["check.js"], { cwd: dir, encoding: "utf-8" });
    expect(JSON.parse(out)).toEqual({ ID: 14, US: 14, changed: 14, restored: 14, counters: true });
  });
});
