/** INA-CBG behind ICaseTariff (Epic X M10.6): the AI coder's grouping and the package price of the layout money model. */
import type { CaseAssignment, CaseFacts, DiagnosisTariff, ICaseTariff, SeverityLevel } from "@deers-rock/core/contracts";
import { inferSeverity, lookupCbgTariff } from "./ina-cbg.js";

export class IndonesiaCaseTariff implements ICaseTariff {
  config = { countryCode: "ID", currency: "IDR", displayName: "Indonesia (BPJS/INA-CBG)", currencyMinorUnits: 0 };
  /** Without an INA-CBG group the claim cannot be filed, so the coder leaves the chart open. */
  readonly codableWithoutGroup = false;
  readonly noTariffNote = "No INA-CBG tariff mapping";

  diagnosis(icdCode: string): DiagnosisTariff | undefined {
    const entry = lookupCbgTariff(icdCode, "I");
    if (!entry) return undefined;
    return { severity: inferSeverity([icdCode]).level, cbgGroup: entry.cbgGroup, tariffIdr: entry.tariffIdr };
  }

  group({ chartDiagnoses, chartProcedureCount }: CaseFacts): CaseAssignment | undefined {
    const primaryCode = chartDiagnoses.find(d => d.type === "primary")?.code;
    if (!primaryCode) return undefined;
    const secondaryCodes = chartDiagnoses.filter(d => d.type === "secondary").map(d => d.code);
    const { sep, level } = inferSeverity([primaryCode, ...secondaryCodes.filter(c => c !== primaryCode)]);
    const entry = lookupCbgTariff(primaryCode, level);
    if (!entry) return undefined;

    // A procedure on the chart raises the severity by one step.
    const boostedSep = Math.min(4, sep + (chartProcedureCount > 0 && sep < 3 ? 1 : 0));
    const boostedLevel: SeverityLevel = boostedSep >= 3 ? "III" : boostedSep >= 2 ? "II" : "I";
    const finalEntry = lookupCbgTariff(primaryCode, boostedLevel) ?? entry;
    return {
      cbgGroup: finalEntry.cbgGroup,
      severity: boostedLevel,
      sep: boostedSep,
      tariffIdr: finalEntry.tariffIdr,
      description: finalEntry.description,
    };
  }

  packageAmountIdr(primaryCode: string, diagnosisCodes: string[]): number | undefined {
    return lookupCbgTariff(primaryCode, inferSeverity(diagnosisCodes).level)?.tariffIdr;
  }
}
