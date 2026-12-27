/**
 * Active locale for identity generation and the referral network (Epic X
 * M10.5a). Defaults to Indonesia; the US pack is selected via useUSLocale().
 * The state lives once, in packages/core (M10.6); this file registers the
 * defaults from packages/adapter-indonesia at load, so engine code imports the registry from here.
 */
import { registerLocaleDefaults } from "@deers-rock/core";
import { IndonesiaIdentityLocale, IndonesiaReferralNetwork, IndonesiaCaseMix, IndonesiaCalendar, IndonesiaFormulary, IndonesiaProtocolSet, IndonesiaShiftSchedule, IndonesiaStaffing, IndonesiaEdDemand, IndonesiaInpatientDemand, IndonesiaStayOutcomes } from "@deers-rock/adapter-indonesia";

registerLocaleDefaults({
  identityLocale: new IndonesiaIdentityLocale(),
  referralNetwork: new IndonesiaReferralNetwork(),
  caseMix: new IndonesiaCaseMix(),
  calendar: new IndonesiaCalendar(),
  formulary: new IndonesiaFormulary(),
  protocolSet: new IndonesiaProtocolSet(),
  shiftSchedule: new IndonesiaShiftSchedule(),
  staffing: new IndonesiaStaffing(),
  edDemand: new IndonesiaEdDemand(),
  inpatientDemand: new IndonesiaInpatientDemand(),
  stayOutcomes: new IndonesiaStayOutcomes(),
});

export {
  getIdentityLocale, useIdentityLocale, resetIdentityLocale,
  getReferralNetwork, useReferralNetwork, resetReferralNetwork,
  getCaseMix, useCaseMix, resetCaseMix,
  getCalendar, useCalendar, resetCalendar,
  getFormulary, useFormulary, resetFormulary,
  getProtocolSet, useProtocolSet, resetProtocolSet,
  getShiftSchedule, useShiftSchedule, resetShiftSchedule,
  getStaffing, useStaffing, resetStaffing,
  getEdDemand, useEdDemand, resetEdDemand,
  getInpatientDemand, useInpatientDemand, resetInpatientDemand,
  getStayOutcomes, useStayOutcomes, resetStayOutcomes,
} from "@deers-rock/core";

/** Indonesian names in the app's public API (src/index.ts); passed on here because src takes the pack only where the country is chosen. */
export { generateIdentity, PROVINCES, REFERRAL_FACILITIES } from "@deers-rock/adapter-indonesia";
