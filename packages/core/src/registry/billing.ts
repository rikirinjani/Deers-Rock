/**
 * Active billing pack: claim lifecycle, charges, payers, prices and case tariff (Epic X
 * M10.2). No default here (M10.6): the app registers one, see
 * src/engine/billing/registry.ts. Process-global like the locale registry: set
 * before createWorld and reset afterwards, never mid-run.
 */
import type {
  IClaimLifecycle, IChargePolicy, IPayerAssigner, IPriceBook, ICaseTariff,
} from "../contracts/index.js";
import { createSlot } from "./slot.js";

const claimLifecycle = createSlot<IClaimLifecycle>("claim lifecycle");
export function getClaimLifecycle(): IClaimLifecycle { return claimLifecycle.get(); }
export function useClaimLifecycle(value: IClaimLifecycle): void { claimLifecycle.use(value); }
export function resetClaimLifecycle(): void { claimLifecycle.reset(); }

const chargePolicy = createSlot<IChargePolicy>("charge policy");
export function getChargePolicy(): IChargePolicy { return chargePolicy.get(); }
export function useChargePolicy(value: IChargePolicy): void { chargePolicy.use(value); }
export function resetChargePolicy(): void { chargePolicy.reset(); }

const payerAssigner = createSlot<IPayerAssigner>("payer assigner");
export function getPayerAssigner(): IPayerAssigner { return payerAssigner.get(); }
export function usePayerAssigner(value: IPayerAssigner): void { payerAssigner.use(value); }
export function resetPayerAssigner(): void { payerAssigner.reset(); }

const priceBook = createSlot<IPriceBook>("price book");
export function getPriceBook(): IPriceBook { return priceBook.get(); }
export function usePriceBook(value: IPriceBook): void { priceBook.use(value); }
export function resetPriceBook(): void { priceBook.reset(); }

const caseTariff = createSlot<ICaseTariff>("case tariff");
export function getCaseTariff(): ICaseTariff { return caseTariff.get(); }
export function useCaseTariff(value: ICaseTariff): void { caseTariff.use(value); }
export function resetCaseTariff(): void { caseTariff.reset(); }

export interface BillingDefaults {
  claimLifecycle: IClaimLifecycle;
  chargePolicy: IChargePolicy;
  payerAssigner: IPayerAssigner;
  priceBook: IPriceBook;
  caseTariff: ICaseTariff;
}

/** Registers what the reset functions return to. The app does this once at load; a selection already made stays. */
export function registerBillingDefaults(defaults: BillingDefaults): void {
  claimLifecycle.setDefault(defaults.claimLifecycle);
  chargePolicy.setDefault(defaults.chargePolicy);
  payerAssigner.setDefault(defaults.payerAssigner);
  priceBook.setDefault(defaults.priceBook);
  caseTariff.setDefault(defaults.caseTariff);
}
