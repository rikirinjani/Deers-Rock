/** The billing contracts live in packages/core (Epic X M10.6); re-exported so engine imports stay as they are. */
export type {
  IAdapterConfig, ClaimStatus, DenialCategory, DenialCode, ChargeCategory, IChargePolicy, IPriceBook,
  PayerPatientFacts, IPayerAssigner, ChartDiagnosis, ClaimContext, ClaimDraft, VerificationOutcome, IClaimLifecycle,
  SeverityLevel, CbgEntry, ICaseTariff, CaseFacts, CaseAssignment, DiagnosisTariff,
} from "@deers-rock/core/contracts";
