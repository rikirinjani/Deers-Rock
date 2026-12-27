/**
 * Active locale: identity generation, referral network and the other country
 * parts of the engine (Epic X M10.5a). No default here (M10.6): the app
 * registers one, see src/locale/registry.ts. Process-global like the billing
 * registry: set before createWorld and reset afterwards, never mid-run.
 */
import type {
  IIdentityLocale, IReferralNetwork, ICaseMix, ICalendar, IFormulary, IProtocolSet, IShiftSchedule, IStaffing, IEdDemand, IInpatientDemand, IStayOutcomes,
} from "../contracts/index.js";
import { createSlot } from "./slot.js";

const identityLocale = createSlot<IIdentityLocale>("identity locale");
export function getIdentityLocale(): IIdentityLocale { return identityLocale.get(); }
export function useIdentityLocale(value: IIdentityLocale): void { identityLocale.use(value); }
export function resetIdentityLocale(): void { identityLocale.reset(); }

const referralNetwork = createSlot<IReferralNetwork>("referral network");
export function getReferralNetwork(): IReferralNetwork { return referralNetwork.get(); }
export function useReferralNetwork(value: IReferralNetwork): void { referralNetwork.use(value); }
export function resetReferralNetwork(): void { referralNetwork.reset(); }

const caseMix = createSlot<ICaseMix>("case mix");
export function getCaseMix(): ICaseMix { return caseMix.get(); }
export function useCaseMix(value: ICaseMix): void { caseMix.use(value); }
export function resetCaseMix(): void { caseMix.reset(); }

const calendar = createSlot<ICalendar>("calendar");
export function getCalendar(): ICalendar { return calendar.get(); }
export function useCalendar(value: ICalendar): void { calendar.use(value); }
export function resetCalendar(): void { calendar.reset(); }

const formulary = createSlot<IFormulary>("formulary");
export function getFormulary(): IFormulary { return formulary.get(); }
export function useFormulary(value: IFormulary): void { formulary.use(value); }
export function resetFormulary(): void { formulary.reset(); }

const protocolSet = createSlot<IProtocolSet>("protocol set");
export function getProtocolSet(): IProtocolSet { return protocolSet.get(); }
export function useProtocolSet(value: IProtocolSet): void { protocolSet.use(value); }
export function resetProtocolSet(): void { protocolSet.reset(); }

const shiftSchedule = createSlot<IShiftSchedule>("shift schedule");
export function getShiftSchedule(): IShiftSchedule { return shiftSchedule.get(); }
export function useShiftSchedule(value: IShiftSchedule): void { shiftSchedule.use(value); }
export function resetShiftSchedule(): void { shiftSchedule.reset(); }

const staffing = createSlot<IStaffing>("staffing");
export function getStaffing(): IStaffing { return staffing.get(); }
export function useStaffing(value: IStaffing): void { staffing.use(value); }
export function resetStaffing(): void { staffing.reset(); }

const edDemand = createSlot<IEdDemand>("ED demand");
export function getEdDemand(): IEdDemand { return edDemand.get(); }
export function useEdDemand(value: IEdDemand): void { edDemand.use(value); }
export function resetEdDemand(): void { edDemand.reset(); }

const inpatientDemand = createSlot<IInpatientDemand>("inpatient demand");
export function getInpatientDemand(): IInpatientDemand { return inpatientDemand.get(); }
export function useInpatientDemand(value: IInpatientDemand): void { inpatientDemand.use(value); }
export function resetInpatientDemand(): void { inpatientDemand.reset(); }

const stayOutcomes = createSlot<IStayOutcomes>("stay outcomes");
export function getStayOutcomes(): IStayOutcomes { return stayOutcomes.get(); }
export function useStayOutcomes(value: IStayOutcomes): void { stayOutcomes.use(value); }
export function resetStayOutcomes(): void { stayOutcomes.reset(); }

export interface LocaleDefaults {
  identityLocale: IIdentityLocale;
  referralNetwork: IReferralNetwork;
  caseMix: ICaseMix;
  calendar: ICalendar;
  formulary: IFormulary;
  protocolSet: IProtocolSet;
  shiftSchedule: IShiftSchedule;
  staffing: IStaffing;
  edDemand: IEdDemand;
  inpatientDemand: IInpatientDemand;
  stayOutcomes: IStayOutcomes;
}

/** Registers what the reset functions return to. The app does this once at load; a selection already made stays. */
export function registerLocaleDefaults(defaults: LocaleDefaults): void {
  identityLocale.setDefault(defaults.identityLocale);
  referralNetwork.setDefault(defaults.referralNetwork);
  caseMix.setDefault(defaults.caseMix);
  calendar.setDefault(defaults.calendar);
  formulary.setDefault(defaults.formulary);
  protocolSet.setDefault(defaults.protocolSet);
  shiftSchedule.setDefault(defaults.shiftSchedule);
  staffing.setDefault(defaults.staffing);
  edDemand.setDefault(defaults.edDemand);
  inpatientDemand.setDefault(defaults.inpatientDemand);
  stayOutcomes.setDefault(defaults.stayOutcomes);
}
