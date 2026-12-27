/**
 * Epic X M10.6: the counters and the 16 registry slots are module state in
 * packages/core. They must exist once, whichever import path is used (the engine,
 * core itself, a country pack); a second copy would give a wrong country or
 * reused IDs without any error.
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import * as core from "@deers-rock/core";
import * as us from "@deers-rock/adapter-us";
import * as indonesia from "@deers-rock/adapter-indonesia";
import * as contracts from "@deers-rock/core/contracts";
import * as locale from "../src/locale/registry.js";
import * as billing from "../src/engine/billing/registry.js";
import * as counters from "../src/engine/world-counters.js";
import * as drugs from "../src/engine/drug-catalog.js";
import * as icdPool from "../src/patient/icd-pool.js";
import { configureCountry } from "../src/locale/configure-country.js";
import { assignDrg, validateIcdCode } from "../src/engine/ai-coder.js";

const LOCALE_SLOTS = ["IdentityLocale", "ReferralNetwork", "CaseMix", "Calendar", "Formulary", "ProtocolSet", "ShiftSchedule", "Staffing", "EdDemand", "InpatientDemand", "StayOutcomes"];
const BILLING_SLOTS = ["ClaimLifecycle", "ChargePolicy", "PayerAssigner", "PriceBook", "CaseTariff"];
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

  it("the US pack fills the slots and uses the counters of this core", () => {
    us.useUSLocale();
    us.useUSAdapter();
    const classes = Object.values(us).filter(v => typeof v === "function") as unknown[];
    for (const name of SLOTS) expect(classes, name).toContain(legacyFns[`get${name}`]!().constructor);
    const mine = core.createWorldCounters();
    mine.mrn = 5;
    counters.withCounters(mine, () => us.resetMrnCounter());
    expect(mine.mrn).toBe(0);
  });

  it("the defaults are the Indonesian pack, on the counters of this core", () => {
    const classes = Object.values(indonesia).filter(v => typeof v === "function") as unknown[];
    for (const name of SLOTS) expect(classes, name).toContain(legacyFns[`get${name}`]!().constructor);
    const mine = core.createWorldCounters();
    counters.withCounters(mine, () => indonesia.generateIdentity("female", () => 0.5));
    expect(mine.nik).toBe(1);
  });

  it("the AI coder groups by the active country's tariff: INA-CBG in Indonesia, MS-DRG in the US", () => {
    const facts = (code: string) => ({
      inpatient: true, encounterDxCode: null, chartProcedureCount: 0, chartProcedureNames: [],
      chartDiagnoses: [{ code, type: "primary" }, { code: "I50", type: "secondary" }, { code: "I10", type: "secondary" }],
    });
    for (const e of indonesia.INA_CBG) {
      const codes = [e.icdCode, ...["I50", "I10"].filter(c => c !== e.icdCode)];
      const { sep, level } = indonesia.inferSeverity(codes);
      expect(assignDrg(facts(e.icdCode)), e.icdCode).toMatchObject({ sep, severity: level, tariffIdr: indonesia.lookupCbgTariff(e.icdCode, level)!.tariffIdr });
    }
    configureCountry("US");
    for (const { code } of us.US_DIAGNOSES) {
      expect(validateIcdCode(code)).toEqual({ code, valid: true });
      const drg = assignDrg(facts(code))!;
      expect(drg, code).toMatchObject({ system: "MS-DRG", currency: "USD", group: us.groupStay(facts(code))!.drg });
      for (const key of ["cbgGroup", "sep", "tariffIdr"]) expect(drg, code).not.toHaveProperty(key);
    }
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
    const defaults = { claimLifecycle: billing.getClaimLifecycle(), chargePolicy: billing.getChargePolicy(), payerAssigner: billing.getPayerAssigner(), priceBook: { ...selected } as typeof selected, caseTariff: billing.getCaseTariff() };
    fresh.registerBillingDefaults(defaults);
    expect(fresh.getPriceBook()).toBe(selected);
    fresh.resetPriceBook();
    expect(fresh.getPriceBook()).toBe(defaults.priceBook);
  });
});

/** The app compiled into a temporary folder, with the packages installed: no prior build is used. */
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
    emit(path.join(root, "src"), path.join(dir, "dist"));
    for (const name of ["core", "adapter-indonesia", "adapter-us"]) {
      const pkg = path.join(dir, "node_modules", "@deers-rock", name);
      emit(path.join(root, "packages", name, "src"), path.join(pkg, "dist"));
      fs.copyFileSync(path.join(root, "packages", name, "package.json"), path.join(pkg, "package.json"));
    }
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ type: "module" }));
  });
  afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  it("package entry and compiled src paths share every slot and the counters", () => {
    fs.writeFileSync(path.join(dir, "check.js"), `
      import * as core from "@deers-rock/core";
      import * as locale from "./dist/locale/registry.js";
      import * as billing from "./dist/engine/billing/registry.js";
      import * as us from "@deers-rock/adapter-us";
      import * as counters from "./dist/engine/world-counters.js";
      import { configureCountry } from "./dist/locale/configure-country.js";
      const legacy = { ...locale, ...billing };
      const read = m => ${JSON.stringify(SLOTS)}.map(n => m["get" + n]());
      const shared = () => { const a = read(core), b = read(legacy); return a.filter((v, i) => v === b[i]).length; };
      const id = read(core), out = { ID: shared() };
      configureCountry("US");
      out.US = shared();
      out.fromPack = read(core).filter(v => Object.values(us).includes(v.constructor)).length;
      out.changed = read(core).filter((v, i) => v !== id[i]).length;
      configureCountry("ID");
      out.restored = read(core).filter((v, i) => v === id[i]).length;
      const mine = core.createWorldCounters();
      out.counters = core.C() === counters.C() && core.withCounters(mine, () => counters.C() === mine);
      console.log(JSON.stringify(out));
    `);
    const out = execFileSync(process.execPath, ["check.js"], { cwd: dir, encoding: "utf-8" });
    expect(JSON.parse(out)).toEqual({ ID: 16, US: 16, fromPack: 16, changed: 16, restored: 16, counters: true });
  });
});

describe("the country packs are separate packages (ADR-027 Amendment 2)", () => {
  const read = (file: string) => fs.readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf-8");
  const files = (dir: string) => fs.readdirSync(fileURLToPath(new URL(`../${dir}`, import.meta.url)), { recursive: true, encoding: "utf-8" })
    .filter(f => f.endsWith(".ts")).map(f => `${dir}/${f.split(path.sep).join("/")}`);
  const sources = (file: string) => [...read(file).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(m => m[1]!);

  it("the US pack imports only core and its own files", () => {
    const own = files("packages/adapter-us/src");
    expect(own.length).toBeGreaterThan(20);
    for (const file of own) for (const s of sources(file)) expect(s, file).toMatch(/^(@deers-rock\/core(\/contracts)?|\.\/us-[a-z-]+\.js)$/);
  });

  it("the Indonesian pack imports only core and its own files", () => {
    const own = files("packages/adapter-indonesia/src");
    expect(own.length).toBeGreaterThan(10);
    for (const file of own) for (const s of sources(file)) expect(s, file).toMatch(/^(@deers-rock\/core(\/contracts)?|\.\/(indonesia(-[a-z-]+)?|ina-cbg)\.js)$/);
  });

  it("core imports no country pack and nothing from src", () => {
    for (const file of files("packages/core/src")) for (const s of sources(file)) expect(s, file).toMatch(/^\.{1,2}\/(?!.*(src|adapter-)\/)/);
  });

  it("the Indonesian pack is imported by src only where the defaults are registered", () => {
    const users = files("src").filter(f => sources(f).some(s => s.includes("adapter-indonesia"))).sort();
    expect(users).toEqual(["src/engine/billing/registry.ts", "src/locale/registry.ts"]);
  });

  it("the US pack is imported by src only where the country is chosen and in the US experiment", () => {
    const users = files("src").filter(f => sources(f).some(s => s.includes("adapter-us"))).sort();
    expect(users).toEqual(["src/experiment/us-baseline.ts", "src/experiment/us-ccsr-output.ts", "src/locale/configure-country.ts"]);
  });

  it("the US pack is labelled uncalibrated in the constant, the package description and the README", () => {
    expect(us.US_CALIBRATION_STATUS).toBe("uncalibrated");
    expect(JSON.parse(read("packages/adapter-us/package.json")).description).toMatch(/uncalibrated/i);
    expect(read("packages/adapter-us/README.md").split("\n").slice(0, 4).join("\n")).toMatch(/uncalibrated/i);
  });
});
