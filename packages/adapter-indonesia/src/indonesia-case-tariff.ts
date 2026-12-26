/** INA-CBG behind ICaseTariff (Epic X M10.6), for the engine parts that need a package tariff outside billing. */
import type { ICaseTariff } from "@deers-rock/core/contracts";
import { inferSeverity, lookupCbgTariff } from "./ina-cbg.js";

export class IndonesiaCaseTariff implements ICaseTariff {
  config = { countryCode: "ID", currency: "IDR", displayName: "Indonesia (BPJS/INA-CBG)", currencyMinorUnits: 0 };
  inferSeverity = inferSeverity;
  lookup = lookupCbgTariff;
}
