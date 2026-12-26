/**
 * Moved to packages/core (Epic X M10.6); re-exported so existing imports stay as they are.
 * findDrug and activeCatalog read the active formulary, so the registry (and its default) is loaded here.
 */
import "../locale/registry.js";
export { DRUG_CATALOG, DRUG_BY_CODE, ALL_SUPPLY_CODES, getDrug, activeCatalog, findDrug } from "@deers-rock/core";
export type { DrugCategory, Route, DrugEntry } from "@deers-rock/core/contracts";
