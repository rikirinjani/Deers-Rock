/** Moved to contracts/billing.ts (Epic X M10.6); kept so core's main entry still exports these names. */
export type {
  IAdapterConfig,
  ClaimStatus, DenialCategory, DenialCode, ChargeCategory, IChargePolicy, IPriceBook, PayerPatientFacts,
  IPayerAssigner, ChartDiagnosis, ClaimContext, ClaimDraft, VerificationOutcome, IClaimLifecycle,
} from "../contracts/billing.js";
