/**
 * Active claim lifecycle for the billing handler (Epic X M10.2).
 * Defaults to Indonesia; US (or a test double) is selected via useClaimLifecycle.
 * The state lives once, in packages/core (M10.6); this file registers the
 * Indonesian defaults at load, so engine code imports the registry from here.
 */
import { registerBillingDefaults } from "@deers-rock/core";
import { IndonesiaClaimLifecycle } from "./indonesia-claims.js";
import { IndonesiaChargePolicy } from "./indonesia-charges.js";
import { IndonesiaPayerAssigner } from "./indonesia-payer.js";
import { IndonesiaPriceBook } from "./indonesia-prices.js";

registerBillingDefaults({
  claimLifecycle: new IndonesiaClaimLifecycle(),
  chargePolicy: new IndonesiaChargePolicy(),
  payerAssigner: new IndonesiaPayerAssigner(),
  priceBook: new IndonesiaPriceBook(),
});

export {
  getClaimLifecycle, useClaimLifecycle, resetClaimLifecycle,
  getChargePolicy, useChargePolicy, resetChargePolicy,
  getPayerAssigner, usePayerAssigner, resetPayerAssigner,
  getPriceBook, usePriceBook, resetPriceBook,
} from "@deers-rock/core";
