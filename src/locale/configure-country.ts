/**
 * One-call country selection (Epic X M10.6): locale and billing always switch together, so a world cannot be half
 * US and half Indonesian. "ID" restores the defaults. Process-global, like the registries it sets: call before
 * createWorld, never mid-run.
 */
// The registries set the Indonesian defaults that "ID" goes back to; the US pack itself does not load them.
import "./registry.js";
import "../engine/billing/registry.js";
import { useUSLocale, resetLocale } from "./us-locale.js";
import { useUSAdapter, resetBillingAdapter } from "../engine/billing/us-adapter.js";

export type Country = "US" | "ID";

export function configureCountry(country: Country): void {
  switch (country) {
    case "US":
      useUSLocale();
      useUSAdapter();
      break;
    case "ID":
      resetLocale();
      resetBillingAdapter();
      break;
    default:
      throw new Error(`Unknown country: ${String(country)} (expected "US" or "ID")`);
  }
}
