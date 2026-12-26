/**
 * MS-DRG behind ICaseTariff: the AI coder's grouping in US worlds. It uses the same grouping as the claim
 * (groupStay in us-claims.ts), so a chart and its claim start from one rule. MS-DRGs are for inpatient stays only:
 * emergency and clinic charts are coded without a group, as their claims are paid without one.
 * No package price for the layout money model: that model is built on INA-CBG and has no US version.
 */
import type { CaseAssignment, CaseFacts, DiagnosisTariff, ICaseTariff } from "@deers-rock/core/contracts";
import { assignMsDrg, drgPayment } from "./us-drg.js";
import { groupStay } from "./us-claims.js";

export class USCaseTariff implements ICaseTariff {
  config = { countryCode: "US", currency: "USD", displayName: "United States (Medicare/MS-DRG)", currencyMinorUnits: 2 };
  /** A US claim can be filed without a DRG; it is then paid as a share of charges. */
  readonly codableWithoutGroup = true;
  readonly noTariffNote = "No MS-DRG for this diagnosis in the US table";

  /** Known when it can be a principal diagnosis. A diagnosis has no DRG of its own, so there is nothing more to report. */
  diagnosis(icdCode: string): DiagnosisTariff | undefined {
    return assignMsDrg([icdCode], false) ? {} : undefined;
  }

  group(facts: CaseFacts): CaseAssignment | undefined {
    const drg = facts.inpatient ? groupStay(facts) : undefined;
    if (!drg) return undefined;
    return {
      system: "MS-DRG", group: drg.drg, severity: drg.severity, weight: drg.weight,
      amount: drgPayment(drg), currency: this.config.currency, description: drg.description,
    };
  }
}
