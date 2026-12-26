/**
 * Active claim lifecycle for the billing handler (Epic X M10.2).
 * Defaults to Indonesia; US (or a test double) is selected via useClaimLifecycle.
 * The state lives once, in packages/core (M10.6); this file registers the
 * defaults from packages/adapter-indonesia at load, so engine code imports the registry from here.
 */
import { registerBillingDefaults } from "@deers-rock/core";
import { IndonesiaClaimLifecycle, IndonesiaChargePolicy, IndonesiaPayerAssigner, IndonesiaPriceBook, IndonesiaCaseTariff } from "@deers-rock/adapter-indonesia";

registerBillingDefaults({
  claimLifecycle: new IndonesiaClaimLifecycle(),
  chargePolicy: new IndonesiaChargePolicy(),
  payerAssigner: new IndonesiaPayerAssigner(),
  priceBook: new IndonesiaPriceBook(),
  caseTariff: new IndonesiaCaseTariff(),
});

export {
  getClaimLifecycle, useClaimLifecycle, resetClaimLifecycle,
  getChargePolicy, useChargePolicy, resetChargePolicy,
  getPayerAssigner, usePayerAssigner, resetPayerAssigner,
  getPriceBook, usePriceBook, resetPriceBook,
  getCaseTariff, useCaseTariff, resetCaseTariff,
} from "@deers-rock/core";
