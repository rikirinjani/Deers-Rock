/**
 * One-call selection of the US adapter bundle (Epic X M10.4): payer assigner,
 * claim lifecycle, charge policy, price list and case tariff move together, because charges
 * in USD only make sense with USD claims. Process-global, like the registries
 * it sets: call before createWorld and reset afterwards, never mid-run.
 */
import {
  usePayerAssigner, useClaimLifecycle, useChargePolicy, usePriceBook, useCaseTariff,
  resetPayerAssigner, resetClaimLifecycle, resetChargePolicy, resetPriceBook, resetCaseTariff,
} from "@deers-rock/core";
import { USPayerAssigner } from "./us-payer.js";
import { USClaimLifecycle } from "./us-claims.js";
import { USCaseTariff } from "./us-case-tariff.js";
import { USChargePolicy, USPriceBook } from "./us-prices.js";

export function useUSAdapter(): void {
  usePayerAssigner(new USPayerAssigner());
  useClaimLifecycle(new USClaimLifecycle());
  useChargePolicy(new USChargePolicy());
  usePriceBook(new USPriceBook());
  useCaseTariff(new USCaseTariff());
}

export function resetBillingAdapter(): void {
  resetPayerAssigner();
  resetClaimLifecycle();
  resetChargePolicy();
  resetPriceBook();
  resetCaseTariff();
}
