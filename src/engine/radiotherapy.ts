import type { HospitalState } from "./state-store.js";
import type { Clock } from "./clock.js";
import { EventQueue } from "./event-queue.js";
import type { Charge, Encounter, MedicalChart, PayerType } from "../patient/schema.js";
import { appendCharge } from "./charge-generator.js";
import { radiotherapyPrice } from "./price-tables.js";
import { C } from "./world-counters.js";
import { clinicSlotTick } from "./appointment-scheduling.js";
import { shiftAt } from "../agent/roster.js";
import { chartId } from "./medical-records.js";
import { assignPayer } from "./finance.js";

export type RadiotherapyModality = "external_beam" | "brachytherapy" | "stereotactic" | "imrt" | "electron";

export interface RtPlan {
  id: string; encounterId: string; patientId: string;
  diagnosis: string;
  modality: RadiotherapyModality;
  fractionsPlanned: number;
  fractionsDelivered: number;
  dosePerFractionGy: number;
  totalDoseGy: number;
  status: "planned" | "in_progress" | "completed" | "paused";
  plannedAt: number; startedAt: number | null; completedAt: number | null;
  radiationOncologistId: string | null;
  physicistId: string | null;
  therapistId: string | null;
  /** Tick of the next fraction's working-day session (absent on older snapshots). */
  nextSessionTick?: number;
  /** Payer the fraction visits are billed to; falls back to the plan encounter's payer. */
  payer?: PayerType;
}

export interface RtFraction {
  id: string; planId: string; fractionNumber: number;
  deliveredAt: number; doseGy: number; notes: string;
  therapistId: string | null;
}

export interface RtEquipment {
  id: string; name: string; modality: RadiotherapyModality;
  status: "operational" | "under_maintenance" | "out_of_service";
  lastCalibrationTick: number;
}

export interface RadiotherapyState {
  plans: RtPlan[];
  fractions: RtFraction[];
  equipment: RtEquipment[];
}

export function resetRadiotherapyCounters(): void { C().rtPlan = 0; C().rtFrac = 0; }

const MODALITY_BY_DX: Record<string, RadiotherapyModality> = {
  C50: "external_beam", C18: "imrt", C22: "external_beam",
  C61: "brachytherapy", C34: "stereotactic", C53: "brachytherapy",
  C16: "imrt", C25: "imrt", C32: "electron",
};

/** Procedure code of one session, by modality. */
const PROCEDURE_BY_MODALITY: Record<RadiotherapyModality, string> = {
  external_beam: "92.24", imrt: "92.24", electron: "92.25", brachytherapy: "92.27", stereotactic: "92.30",
};

/** Slot of a plan is the number in its id (`RT-12` → 12). */
function planSlot(plan: RtPlan): number {
  return Number(plan.id.split("-")[1]);
}

/**
 * Tick of a radiotherapy session: the clinic slot at or after `notBefore`, moved
 * forward to the next working day (Mon–Fri) when it lands on a weekend.
 */
export function radiotherapySlotTick(notBefore: number, slot: number): number {
  let t = clinicSlotTick(notBefore, slot);
  while (shiftAt(t).dayOfWeek >= 5) t += 1440;
  return t;
}

export function initRtState(): RadiotherapyState {
  return {
    plans: [],
    fractions: [],
    equipment: [
      { id: "LINAC-01", name: "Varian TrueBeam", modality: "external_beam", status: "operational", lastCalibrationTick: 0 },
      { id: "LINAC-02", name: "Elekta Synergy", modality: "imrt", status: "operational", lastCalibrationTick: 0 },
      { id: "BRACHY-01", name: "Nucletron HDR", modality: "brachytherapy", status: "operational", lastCalibrationTick: 0 },
      { id: "SRS-01", name: "Gamma Knife", modality: "stereotactic", status: "operational", lastCalibrationTick: 0 },
      { id: "ELECTRON-01", name: "Siemens Primus", modality: "electron", status: "operational", lastCalibrationTick: 0 },
    ],
  };
}

export function radiotherapyHandler(state: HospitalState, clock: Clock, _queue: EventQueue): HospitalState {
  const rt = state._radiotherapy ?? initRtState();
  const newPlans = [...rt.plans];
  const newFracs = [...rt.fractions];
  const newEquip = [...rt.equipment];
  // ADR-015 D7: state maps are copied lazily on the first delivered session.
  let chargesMut: Map<string, Charge> | null = null;
  let encountersMut: Map<string, Encounter> | null = null;
  let chartsMut: Map<string, MedicalChart> | null = null;

  const agentPool = state._agentState?.pool;
  let oncoId: string | null = null;
  let physicistId: string | null = null;
  let therapistId: string | null = null;
  if (agentPool) {
    const oncos = Array.from(agentPool.agents.values()).filter(a => a.role === "dokter_spesialis" && a.status.inShift && a.spesialisasi === "Penyakit Dalam");
    if (oncos.length > 0) oncoId = oncos[Math.floor(clock.rng() * oncos.length)]!.id;
    const physicists = Array.from(agentPool.agents.values()).filter(a => (a.role === "radiografer" || a.role === "teknisi_biomedik") && a.status.inShift);
    if (physicists.length > 0) physicistId = physicists[Math.floor(clock.rng() * physicists.length)]!.id;
    const therapists = Array.from(agentPool.agents.values()).filter(a => (a.role === "perawat" || a.role === "radiografer") && a.status.inShift);
    if (therapists.length > 0) therapistId = therapists[Math.floor(clock.rng() * therapists.length)]!.id;
  }

  for (const enc of state.encounters.values()) {
    if (enc.status !== "active") continue;
    const patient = state.patients.get(enc.patientId);
    if (!patient) continue;
    const cancerDx = patient.diagnoses.find(d => d.active && d.code.startsWith("C"));
    if (!cancerDx) continue;
    const hasPlan = newPlans.some(p => p.patientId === enc.patientId);
    if (hasPlan) continue;
    if (clock.rng() > 0.6) continue;

    C().rtPlan++;
    const slot = C().rtPlan;
    const modality = MODALITY_BY_DX[cancerDx.code] ?? "external_beam";
    const fractions = modality === "brachytherapy" ? 3 : modality === "stereotactic" ? 5 : modality === "electron" ? 15 : 28;
    const dosePerFrac = modality === "brachytherapy" ? 7 : modality === "stereotactic" ? 8 : modality === "electron" ? 2 : 1.8;
    newPlans.push({
      id: `RT-${C().rtPlan}`, encounterId: enc.id, patientId: enc.patientId,
      diagnosis: cancerDx.name, modality,
      fractionsPlanned: fractions, fractionsDelivered: 0,
      dosePerFractionGy: dosePerFrac, totalDoseGy: Math.round(dosePerFrac * fractions * 10) / 10,
      status: "planned", plannedAt: clock.hospitalTimeMs,
      startedAt: null, completedAt: null,
      radiationOncologistId: oncoId, physicistId, therapistId,
      payer: enc.payer,
      nextSessionTick: radiotherapySlotTick(clock.tick + 1440, slot),
    });
  }

  // One fraction per session per working day. Billing follows the fraction: a
  // session is charged to the stay that is still open, else to its own closed visit.
  for (const [pi, p] of newPlans.entries()) {
    if (p.status === "completed" || p.status === "paused") continue;
    if (p.fractionsDelivered >= p.fractionsPlanned) {
      newPlans[pi] = { ...p, status: "completed", completedAt: clock.hospitalTimeMs };
      continue;
    }
    const patient = state.patients.get(p.patientId);
    if (!patient || patient.morgueId !== null) {
      newPlans[pi] = { ...p, status: "paused" };
      continue;
    }
    const slot = planSlot(p);
    const nextTick = p.nextSessionTick;
    if (nextTick === undefined) {
      // Plan from an older snapshot: schedule it, deliver on a later call.
      newPlans[pi] = { ...p, nextSessionTick: radiotherapySlotTick(clock.tick, slot) };
      continue;
    }
    if (clock.tick < nextTick) continue;

    C().rtFrac++;
    const fractionNumber = p.fractionsDelivered + 1;
    newFracs.push({
      id: `FRAC-${C().rtFrac}`, planId: p.id,
      fractionNumber,
      deliveredAt: clock.hospitalTimeMs,
      doseGy: p.dosePerFractionGy,
      notes: "Patient tolerated well",
      therapistId,
    });
    const last = fractionNumber >= p.fractionsPlanned;
    const updated: RtPlan = {
      ...p,
      fractionsDelivered: fractionNumber,
      startedAt: p.startedAt ?? clock.hospitalTimeMs,
      status: last ? "completed" : "in_progress",
      completedAt: last ? clock.hospitalTimeMs : p.completedAt,
    };
    if (!last) updated.nextSessionTick = radiotherapySlotTick(Math.max(nextTick + 1440, clock.tick + 1), slot);
    newPlans[pi] = updated;

    // Bill the active inpatient stay when there is one (no visit), else this session's visit.
    let encounterId: string | null = null;
    for (const enc of state.encounters.values()) {
      if (enc.patientId === p.patientId && enc.type === "inpatient" && enc.status === "active") { encounterId = enc.id; break; }
    }
    const dx = patient.diagnoses.find(d => d.active && d.code.startsWith("C")) ?? patient.diagnoses[0];
    const dxCode = dx?.code ?? "UNKNOWN";
    const dxName = dx?.name ?? "UNKNOWN";
    const procedure = { code: PROCEDURE_BY_MODALITY[p.modality], name: `Radiotherapy (${p.modality})`, date: clock.hospitalTimeMs };
    if (encounterId === null) {
      encounterId = `RTV-${slot}-${fractionNumber}`;
      const payer = p.payer
        ?? state.encounters.get(p.encounterId)?.payer
        ?? assignPayer(patient, undefined, clock.rngSeed);
      if (encountersMut === null) encountersMut = new Map(state.encounters);
      encountersMut.set(encounterId, {
        id: encounterId,
        patientId: p.patientId,
        type: "outpatient",
        status: "discharged",
        startTime: clock.hospitalTimeMs - 15 * 60000,
        endTime: clock.hospitalTimeMs,
        primaryDiagnosis: dxCode,
        payer,
        sessionOf: "radiotherapy",
      });
      const chartKey = chartId(encounterId);
      if (chartsMut === null) chartsMut = new Map(state.medicalCharts);
      chartsMut.set(chartKey, {
        id: chartKey,
        encounterId,
        patientId: p.patientId,
        status: "open",
        createdAt: clock.hospitalTimeMs,
        completedAt: null,
        diagnoses: [{ code: dxCode, name: dxName, type: "primary" }],
        procedures: [procedure],
        coder: null,
      });
    } else {
      // A stay keeps one chart: document the session there when it exists.
      const chartKey = chartId(encounterId);
      const chart = (chartsMut ?? state.medicalCharts).get(chartKey);
      if (chart !== undefined && !chart.procedures.some(pr => pr.name === procedure.name)) {
        if (chartsMut === null) chartsMut = new Map(state.medicalCharts);
        chartsMut.set(chartKey, { ...chart, procedures: [...chart.procedures, procedure] });
      }
    }

    if (chargesMut === null) chargesMut = new Map(state.charges);
    const unitPrice = radiotherapyPrice(p.modality);
    appendCharge(chargesMut, clock, encounterId, p.patientId, "radiotherapy",
      `Radiotherapy fraction ${fractionNumber} (${p.modality})`, undefined,
      { code: p.modality, unitPrice, quantity: 1 });
  }

  for (const [ei, e] of newEquip.entries()) {
    if (e.status === "operational" && clock.tick - e.lastCalibrationTick > 240) {
      newEquip[ei] = { ...e, status: "under_maintenance" };
    }
    if (e.status === "under_maintenance" && clock.tick % 10 === 0) {
      newEquip[ei] = { ...e, status: "operational", lastCalibrationTick: clock.tick };
    }
  }

  return {
    ...state,
    _radiotherapy: { plans: newPlans, fractions: newFracs, equipment: newEquip },
    ...(chargesMut !== null ? { charges: chargesMut } : {}),
    ...(encountersMut !== null ? { encounters: encountersMut } : {}),
    ...(chartsMut !== null ? { medicalCharts: chartsMut } : {}),
  };
}
