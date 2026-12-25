import type { HospitalState } from "./state-store.js";
import type { Clock } from "./clock.js";
import { EventQueue } from "./event-queue.js";
import type { SurgeryOrder } from "../patient/schema.js";
import { appendCharge } from "./charge-generator.js";
import { surgeryPrice } from "./price-tables.js";

const SURGEONS = ["Dr. Wijaya", "Dr. Santoso", "Dr. Kusuma", "Dr. Hidayat", "Dr. Pratama"];

/**
 * The operations the engine performs. `code` is our own ID, not a code from any published set; it keys the
 * price tables. The order matters: random picks index into this list.
 */
export const PROCEDURES: { code: string; name: string; icd9Code: string }[] = [
  { code: "PROC-CHOLE", name: "Laparoscopic Cholecystectomy", icd9Code: "51.23" },
  { code: "PROC-APPY", name: "Laparoscopic Appendectomy", icd9Code: "47.01" },
  { code: "PROC-HERNIA", name: "Inguinal Hernia Repair", icd9Code: "53.00" },
  { code: "PROC-THA", name: "Total Hip Arthroplasty", icd9Code: "81.51" },
  { code: "PROC-TKA", name: "Total Knee Arthroplasty", icd9Code: "81.54" },
  { code: "PROC-COLECTOMY", name: "Partial Colectomy", icd9Code: "45.73" },
  { code: "PROC-EGD-BX", name: "Upper GI Endoscopy with Biopsy", icd9Code: "45.16" },
  { code: "PROC-COLO-BX", name: "Colonoscopy with Biopsy", icd9Code: "45.23" },
  { code: "PROC-NODE-BX", name: "Lymph Node Biopsy", icd9Code: "40.11" },
  { code: "PROC-BREAST", name: "Breast Mass Excision", icd9Code: "85.21" },
];

export function surgeryHandler(state: HospitalState, clock: Clock, _queue: EventQueue): HospitalState {
  const activeEncounters = Array.from(state.encounters.values()).filter(e => e.status === "active");
  if (activeEncounters.length === 0 || clock.tick % 10 !== 0) return state;

  const encounter = activeEncounters[Math.floor(clock.rng() * activeEncounters.length)]!;
  const proc = PROCEDURES[Math.floor(clock.rng() * PROCEDURES.length)]!;

  const surgery: SurgeryOrder = {
    id: `OR-${clock.tick}-${encounter.patientId}`,
    encounterId: encounter.id,
    patientId: encounter.patientId,
    procedureName: proc.name,
    procedureCode: proc.code,
    status: "scheduled",
    surgeon: SURGEONS[Math.floor(clock.rng() * SURGEONS.length)]!,
    scheduledAt: clock.hospitalTimeMs,
    completedAt: null,
    notes: null,
  };

  const newOrders = new Map(state.surgeryOrders);
  newOrders.set(surgery.id, surgery);

  _queue.schedule("surgery_done", clock.tick + 5, { surgeryId: surgery.id });

  return { ...state, surgeryOrders: newOrders };
}

export function surgeryResultHandler(state: HospitalState, clock: Clock, _queue: EventQueue): HospitalState {
  const newOrders = new Map(state.surgeryOrders);
  let newCharges = new Map(state.charges);
  const newCharts = new Map(state.medicalCharts);
  for (const [id, order] of newOrders) {
    if (order.status === "scheduled") {
      // An order restored from an older snapshot can carry an ID this list no longer has; its name still identifies it.
      const known = PROCEDURES.find(p => p.code === order.procedureCode) ?? PROCEDURES.find(p => p.name === order.procedureName);
      const procedureCode = known?.code ?? order.procedureCode;
      const updated: SurgeryOrder = {
        ...order,
        procedureCode,
        status: "completed",
        completedAt: clock.hospitalTimeMs,
        notes: "Procedure completed without complications. Patient transferred to recovery.",
      };
      newOrders.set(id, updated);
      // ADR-015 D1: per-procedure price from the surgery price table
      // (fallback: flat CHARGE_RATES.surgery on unknown procedure IDs).
      const unitPrice = surgeryPrice(procedureCode);
      newCharges = appendCharge(newCharges, clock, order.encounterId, order.patientId, "surgery",
        `Surgery: ${order.procedureName}`, undefined, { code: procedureCode, unitPrice, quantity: 1 });

      // Write procedure to chart
      const chart = Array.from(newCharts.values()).find(c => c.encounterId === order.encounterId);
      if (chart) {
        const icd9Code = known?.icd9Code ?? procedureCode;
        const proc = { code: icd9Code, name: order.procedureName, date: clock.hospitalTimeMs };
        // By code and name: the hip fracture protocol orders its arthroplasty under another procedure's code.
        if (!chart.procedures.find(p => p.code === proc.code && p.name === proc.name)) {
          newCharts.set(chart.id, { ...chart, procedures: [...chart.procedures, proc] });
        }
      }
    }
  }
  return { ...state, surgeryOrders: newOrders, charges: newCharges, medicalCharts: newCharts };
}
