import { THERAPIES } from "./respiratory.js";
import type { HospitalState, CaseRecord } from "./state-store.js";
import type { Clock } from "./clock.js";
import { EventQueue } from "./event-queue.js";
import type { HospitalAgent } from "../agent/types.js";
import type { Charge, LabOrder, MedicationOrder, RadiologyOrder, SurgeryOrder, RespiratoryOrder, DietOrder, PhysicianOrder } from "../patient/schema.js";
import type { SpecialtyOrder } from "./specialty.js";
import { ICD_PROTOCOLS, mapIcdToActions, mapIcdToSpecialty, getVitalsTriggers, assessQsofa, ESCALATION_TRIGGERS, assessMortalityRisk } from "./clinical-knowledge.js";
import { getActionRanking } from "./agent-learning.js";
import { LAB_TESTS } from "./lab.js";
import { MEDICATIONS } from "./pharmacy.js";
import { checkDrugAllergy } from "./pharmacy-knowledge.js";
import { getFormulary } from "../locale/registry.js";
import { RAD_STUDIES } from "./radiology.js";
import { activeCatalog, DRUG_BY_CODE as DRUG_BY_CODE_BASE } from "./drug-catalog.js";
import { appendCharge } from "./charge-generator.js";
import { respiratoryActivationFee } from "./price-tables.js";
import { isClinicalVitalsEnabled } from "./config.js";
import { noteRespiratory } from "./treatment-effects.js";

/**
 * Alias mapping: protocol action labels → drug codes.
 * Covers cases where protocol uses a descriptive label that doesn't exactly
 * match the catalog INN name (e.g. "Artemisinin-combination therapy" → "ART").
 */
export const LABEL_TO_CODE: Record<string, string> = {
  "Artemisinin-combination therapy": "ART",
  "N-acetylcysteine 100mg/kg": "NAC",
  "N-acetylcysteine 600mg": "NAC",
  "Metoprolol 50mg": "METO",
  "Morphine 5mg": "MOR5",
};

/**
 * Resolve a protocol medication action to an orderable drug under the active
 * formulary: direct match by name or code, then alias; an off-formulary drug is
 * replaced by the formulary's substitute, or dropped when it has none.
 */
export function resolveOrderableMed(label: string, detail?: string): { med: { code: string; name: string; dose: string; route: string }; displayName: string } | undefined {
  const directMed = MEDICATIONS.find(m => m.name === label || m.code === detail)
    ?? activeCatalog().filter(d => !DRUG_BY_CODE_BASE.has(d.code)).map(d => ({ code: d.code, name: d.innName, dose: d.dose, route: d.route })).find(m => m.name === label || m.code === detail);
  const aliasCode = LABEL_TO_CODE[label] ?? detail;
  const aliasDrug = aliasCode !== detail
    ? activeCatalog().find(d => d.code === aliasCode)
    : undefined;
  const catalogMed = directMed ?? (aliasDrug ? { code: aliasDrug.code, name: aliasDrug.innName, dose: aliasDrug.dose, route: aliasDrug.route } : undefined);
  if (!catalogMed) return undefined;
  const formulary = getFormulary();
  let med: typeof catalogMed | undefined = formulary.isAvailable(catalogMed.code) ? catalogMed : undefined;
  if (!med) {
    const subCode = formulary.substitute(catalogMed.code);
    const sub = subCode ? activeCatalog().find(d => d.code === subCode) : undefined;
    if (sub) med = { code: sub.code, name: sub.innName, dose: sub.dose, route: sub.route };
  }
  return med ? { med, displayName: formulary.displayName(med.code, med.name ?? med.code) } : undefined;
}

/**
 * Resolve a medication action for a patient: the allergy-conditional alternative
 * replaces the drug when the patient is allergic to it (only actions that declare
 * one, i.e. US order sets), else the action's own drug.
 */
/**
 * Therapy type of a respiratory protocol action. `detail` is the type itself in most protocols
 * but a clinical note in some ("supportive", "NIV"), so anything else is read from the label.
 * Bilevel non-invasive ventilation is modelled as CPAP (as respiratory.ts does for BiPAP).
 */
export function respiratoryTherapyType(action: { label: string; detail?: string }): RespiratoryOrder["therapyType"] {
  const exact = THERAPIES.find(t => t.type === action.detail);
  if (exact) return exact.type;
  const text = `${action.label} ${action.detail ?? ""}`.toLowerCase();
  if (/non-invasive|\bniv\b|cpap|bipap/.test(text)) return "CPAP";
  if (text.includes("ventilat")) return "ventilator";
  if (text.includes("nebuli")) return "nebulizer";
  if (text.includes("physiotherapy")) return "chest-PT";
  return "oxygen";
}

export function resolveActionMed(action: { label: string; detail?: string; ifAllergic?: { label: string; detail?: string } }, allergies: string[]): ReturnType<typeof resolveOrderableMed> {
  const resolved = resolveOrderableMed(action.label, action.detail);
  const alt = action.ifAllergic;
  if (resolved && alt && checkDrugAllergy(resolved.med.code, allergies)) {
    return resolveOrderableMed(alt.label, alt.detail) ?? resolved;
  }
  return resolved;
}

const ROUND_INTERVAL = 4;

export function aiDoctorHandler(state: HospitalState, clock: Clock, queue: EventQueue): HospitalState {
  let newPhysOrders = new Map(state.physicianOrders);
  let newLabOrders = new Map(state.labOrders);
  let newMedOrders = new Map(state.medicationOrders);
  let newRadOrders = new Map(state.radiologyOrders);
  let newSurgOrders = new Map(state.surgeryOrders);
  let newRespOrders = new Map(state.respiratoryOrders);
  let newDietOrders = new Map(state.dietOrders);
  let newSpecOrders = new Map(state.specialtyOrders);
  let newEncounters = new Map(state.encounters);
  const clinical = isClinicalVitalsEnabled();
  let caseMemory = new Map(state._doctorCaseMemory ?? []);
  // ADR-015 D7: charges map copied lazily on first respiratory order created
  // here (activation fee) — same pattern as ai-pharmacy.ts. No rng added.
  let chargesMut: Map<string, Charge> | null = null;

  const agentPool = state._agentState?.pool;
  if (!agentPool) return state;

  const assignableAgents = Array.from(agentPool.agents.values()).filter(
    a => (a.role === "dokter_umum" || a.role === "dokter_spesialis") && a.status.inShift && a.status.kesehatan !== "sakit_berat"
  );

  const activeEncounters = Array.from(state.encounters.values()).filter(e => e.status === "active");

  // Oracle-issue #4: per-patient order-key index, built ONCE per handler call
  // (O(Σorders + encounters)). Until 2026-10-27 it was rebuilt inside the
  // encounter loop, i.e. O(encounters × Σorders): ~80% of run time by sim-day 2.
  // Patients whose orders change during this pass are re-indexed on demand,
  // so every encounter sees exactly what the per-encounter rebuild produced.
  type OrderLike = { patientId: string; description?: string; testName?: string; medication?: { name: string }; studyType?: string };
  const indexOrders = (into: Map<string, Set<string>>, orders: Iterable<OrderLike>, prefix: string, only?: string) => {
    for (const o of orders) {
      if (only !== undefined && o.patientId !== only) continue;
      let keys = into.get(o.patientId);
      if (!keys) { keys = new Set(); into.set(o.patientId, keys); }
      if (o.description) keys.add(`${prefix}:${o.description}`);
      else if (o.testName) keys.add(`${prefix}:${o.testName}`);
      else if (o.medication) keys.add(`${prefix}:${o.medication.name}`);
      else if (o.studyType) keys.add(`${prefix}:${o.studyType}`);
    }
  };
  const buildIndex = (only?: string): Map<string, Set<string>> => {
    const idx = new Map<string, Set<string>>();
    indexOrders(idx, newPhysOrders.values(), "physician", only);
    indexOrders(idx, newLabOrders.values(), "lab", only);
    indexOrders(idx, newMedOrders.values(), "med", only);
    indexOrders(idx, newRadOrders.values(), "rad", only);
    return idx;
  };
  const patientOrderKeys = buildIndex();
  const dirtyPatients = new Set<string>();
  const orderKeysFor = (patientId: string): Set<string> => {
    if (dirtyPatients.has(patientId)) {
      patientOrderKeys.set(patientId, buildIndex(patientId).get(patientId) ?? new Set());
      dirtyPatients.delete(patientId);
    }
    return patientOrderKeys.get(patientId) ?? new Set<string>();
  };

  for (const enc of activeEncounters) {
    const patient = state.patients.get(enc.patientId);
    if (!patient) continue;

    if (!enc.attendingDoctorId) {
      const doctor = assignBestDoctor(assignableAgents, patient.diagnoses.map(d => d.code), clock.rng);
      if (doctor) {
        newEncounters.set(enc.id, { ...enc, attendingDoctorId: doctor.id });
      }
    }

    if (clock.tick % ROUND_INTERVAL !== 0) continue;

    const doctorId = enc.attendingDoctorId;
    const doctor = doctorId ? agentPool.agents.get(doctorId) : undefined;

    const clinicalActions: { action: { type: string; label: string; priority: number; detail?: string; ifAllergic?: { label: string; detail?: string } }; reason: string }[] = [];

    for (const dx of patient.diagnoses) {
      if (!dx.active) continue;
      const actions = mapIcdToActions(dx.code);
      for (const a of actions) {
        clinicalActions.push({ action: { ...a, type: a.type }, reason: dx.code });
      }
    }

    const vitalsActions = getVitalsTriggers(patient.vitals);
    for (const a of vitalsActions) {
      clinicalActions.push({ action: { ...a }, reason: "vitals" });
    }

    const qsofa = assessQsofa(patient.vitals, patient.age, patient.diagnoses);
    if (qsofa.likelySepsis) {
      clinicalActions.push({ action: { type: "consult", label: "Penyakit Dalam", priority: 10, detail: "sepsis_alert" }, reason: `qSOFA ${qsofa.score}: ${qsofa.details.join(", ")}` });
    }

    for (const trigger of ESCALATION_TRIGGERS) {
      if (patient.vitals.heartRate > 120 && patient.vitals.bloodPressureSystolic < 90 && trigger.condition.includes("HR > 120")) {
        clinicalActions.push({ action: trigger.escalationAction, reason: trigger.reason });
      }
      if (patient.vitals.oxygenSaturation < 88 && trigger.condition.includes("SpO2 < 88")) {
        clinicalActions.push({ action: trigger.escalationAction, reason: trigger.reason });
      }
      if (patient.vitals.temperature > 39.5 && trigger.condition.includes("Temp > 39.5")) {
        clinicalActions.push({ action: trigger.escalationAction, reason: trigger.reason });
      }
      if (patient.vitals.painLevel > 8 && trigger.condition.includes("Pain > 8")) {
        clinicalActions.push({ action: trigger.escalationAction, reason: trigger.reason });
      }
    }

    const mortality = assessMortalityRisk(patient.age, patient.vitals, patient.diagnoses);
    if (mortality.risk === "high") {
      clinicalActions.push({ action: { type: "consult", label: "Penyakit Dalam", priority: 10, detail: "high_mortality" }, reason: `Mortality risk ${mortality.score}: ${mortality.factors.join(", ")}` });
    }

    clinicalActions.sort((a, b) => b.action.priority - a.action.priority);
    const seen = new Set<string>();
    const deduped = clinicalActions.filter(ca => {
      const key = `${ca.action.type}:${ca.action.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const learningMemory = state._learningMemory;
    const activeDx = patient.diagnoses.filter(d => d.active);
    const ranked = learningMemory ? getActionRanking(learningMemory, activeDx[0]?.code ?? "", deduped.map(a => ({ actionLabel: `${a.action.type}:${a.action.label}`, actionType: a.action.type }))) : null;
    if (ranked) {
      const rankedMap = new Map(ranked.map(r => [r.actionLabel, r.score]));
      deduped.sort((a, b) => {
        const sa = rankedMap.get(`${a.action.type}:${a.action.label}`) ?? 0.5;
        const sb = rankedMap.get(`${b.action.type}:${b.action.label}`) ?? 0.5;
        return sb - sa;
      });
    }

    const topActions = deduped.slice(0, 4);

    const keyPrefix = `AI-${clock.tick}-${enc.patientId}`;
    // Snapshot of this patient's existing order keys (built once per handler
    // call, see orderKeysFor above).
    const existingOrderKeys = orderKeysFor(enc.patientId);
    // Orders created below belong to this patient; a later encounter of the
    // same patient in this pass must see them, as the old per-encounter
    // rebuild did.
    dirtyPatients.add(enc.patientId);

    const taken: string[] = [];
    const caseKey = `CASE-${enc.id}`;
    const existingCase = caseMemory.get(caseKey);
    const alreadyTaken = new Set(existingCase?.actionsTaken ?? []);

    for (const ca of topActions) {
      const orderKey = `${ca.action.type}:${ca.action.label}`;
      if (alreadyTaken.has(orderKey)) continue;

      const phyOrder: PhysicianOrder = {
        id: `${keyPrefix}-ORD-${ca.action.type}`,
        encounterId: enc.id, patientId: enc.patientId,
        orderType: ca.action.type as PhysicianOrder["orderType"],
        description: ca.action.label,
        status: "active",
        orderedAt: clock.hospitalTimeMs, completedAt: null,
      };
      newPhysOrders.set(phyOrder.id, phyOrder);

      switch (ca.action.type) {
        case "lab": {
          const test = LAB_TESTS.find(t => t.name === ca.action.label || t.code === ca.action.detail);
          if (test && !existingOrderKeys.has(`lab:${test.name}`)) {
            const order: LabOrder = {
              id: `${keyPrefix}-${test.code}`,
              encounterId: enc.id, patientId: enc.patientId,
              testName: test.name, testCode: test.code,
              status: "ordered", result: null,
              referenceRange: test.range, unit: test.unit,
              orderedAt: clock.hospitalTimeMs, resultedAt: null,
            };
            newLabOrders.set(order.id, order);
            taken.push(orderKey);
          }
          break;
        }
        case "medication": {
          const resolved = resolveActionMed(ca.action, patient.allergies);
          const med = resolved?.med;
          const medName = resolved ? resolved.displayName : ca.action.label;
          if (med && !existingOrderKeys.has(`med:${medName}`)) {
            const order: MedicationOrder = {
              id: `${keyPrefix}-${med.code}`,
              encounterId: enc.id, patientId: enc.patientId,
              medication: { code: med.code, name: medName, dose: med.dose, route: med.route },
              status: "ordered", dose: med.dose, route: med.route,
              frequency: determineFrequency(ca.action.label),
              orderedAt: clock.hospitalTimeMs, administeredAt: null,
            };
            newMedOrders.set(order.id, order);
            taken.push(orderKey);
          }
          break;
        }
        case "imaging": {
          const study = RAD_STUDIES.find(s => s.studyType === ca.action.label || s.modality === ca.action.detail);
          if (study && !existingOrderKeys.has(`rad:${study.studyType}`)) {
            const order: RadiologyOrder = {
              id: `${keyPrefix}-RAD`,
              encounterId: enc.id, patientId: enc.patientId,
              studyType: study.studyType, modality: study.modality,
              status: "ordered", finding: null, impression: null,
              orderedAt: clock.hospitalTimeMs, resultedAt: null,
            };
            newRadOrders.set(order.id, order);
            queue.schedule("rad_result", clock.tick + 3, { radId: order.id, findings: study.findings, impressions: study.impressions });
            taken.push(orderKey);
          }
          break;
        }
        case "consult": {
          if (!existingOrderKeys.has(`physician:${ca.action.label}`)) {
            const spec = ca.action.detail ?? "cardiology";
            const order: SpecialtyOrder = {
              id: `${keyPrefix}-SPEC-${spec}`,
              encounterId: enc.id, patientId: enc.patientId,
              specialty: spec as never, serviceName: ca.action.label,
              status: "ordered", orderedAt: clock.hospitalTimeMs,
              completedAt: null, findings: null, doctorId: doctorId ?? null,
            };
            newSpecOrders.set(order.id, order);
            taken.push(orderKey);
          }
          break;
        }
        case "respiratory": {
          if (!existingOrderKeys.has(`physician:${ca.action.label}`)) {
            const therapyType = respiratoryTherapyType(ca.action);
            const order: RespiratoryOrder = {
              id: `${keyPrefix}-RT`,
              encounterId: enc.id, patientId: enc.patientId,
              therapyType, status: "ordered",
              settings: ca.action.label,
              orderedAt: clock.hospitalTimeMs, notes: null,
            };
            newRespOrders.set(order.id, order);
            // P-002 C: oxygen / CPAP / ventilator support starts a treatment on the encounter.
            if (clinical) newEncounters = noteRespiratory(newEncounters, state.encounters, enc.id, therapyType, ca.action.label, clock.tick);
            // ADR-015 D7: per-order activation fee (mirrors respiratory.ts).
            if (chargesMut === null) chargesMut = new Map(state.charges);
            appendCharge(chargesMut, clock, enc.id, enc.patientId, "respiratory",
              `Respiratory therapy: ${therapyType}`, undefined,
              { code: therapyType, unitPrice: respiratoryActivationFee(), quantity: 1 });
            taken.push(orderKey);
          }
          break;
        }
        case "diet": {
          if (!existingOrderKeys.has(`physician:${ca.action.label}`)) {
            const dietType = ca.action.detail as DietOrder["dietType"] ?? "regular";
            const order: DietOrder = {
              id: `${keyPrefix}-DIET`,
              encounterId: enc.id, patientId: enc.patientId,
              dietType, status: "active",
              orderedAt: clock.hospitalTimeMs,
              notes: ca.action.label,
            };
            newDietOrders.set(order.id, order);
            taken.push(orderKey);
          }
          break;
        }
        case "surgery": {
          if (!existingOrderKeys.has(`physician:${ca.action.label}`)) {
            const procCode = ca.action.detail ?? "PROC-CHOLE";
            const order: SurgeryOrder = {
              id: `${keyPrefix}-OR`,
              encounterId: enc.id, patientId: enc.patientId,
              procedureName: ca.action.label, procedureCode: procCode,
              status: "scheduled",
              surgeon: doctor?.nama ?? "Dr. Surgical Team",
              scheduledAt: clock.hospitalTimeMs, completedAt: null, notes: null,
            };
            newSurgOrders.set(order.id, order);
            queue.schedule("surgery_done", clock.tick + 5, { surgeryId: order.id });
            taken.push(orderKey);
          }
          break;
        }
      }
    }

    const docSpesialisasi = doctor && doctor.role === "dokter_spesialis" ? (doctor.spesialisasi ?? null) : null;

    if (existingCase) {
      caseMemory.set(caseKey, {
        ...existingCase,
        actionsTaken: [...existingCase.actionsTaken, ...taken],
        attendingDoctorId: doctorId ?? existingCase.attendingDoctorId,
        attendingSpesialisasi: docSpesialisasi ?? existingCase.attendingSpesialisasi,
      });
    } else {
      caseMemory.set(caseKey, {
        encounterId: enc.id,
        patientId: enc.patientId,
        primaryDiagnosis: patient.diagnoses.find(d => d.active)?.code ?? "Z00",
        actionsTaken: taken,
        outcome: "active",
        tickStarted: Math.floor(enc.startTime / 60000),
        tickEnded: null,
        attendingDoctorId: doctorId ?? null,
        attendingSpesialisasi: docSpesialisasi,
      });
    }
  }

  return {
    ...state,
    encounters: newEncounters,
    physicianOrders: newPhysOrders,
    labOrders: newLabOrders,
    medicationOrders: newMedOrders,
    radiologyOrders: newRadOrders,
    surgeryOrders: newSurgOrders,
    respiratoryOrders: newRespOrders,
    dietOrders: newDietOrders,
    specialtyOrders: newSpecOrders,
    _doctorCaseMemory: caseMemory,
    ...(chargesMut !== null ? { charges: chargesMut } : {}),
  };
}

const SPECIALTY_TO_SPESIALIS: Record<string, string> = {
  cardiology: "Jantung", neurology: "Saraf", ophthalmology: "Mata",
  ent: "THT", dermatology: "Kulit Kelamin", psychiatry: "Jiwa",
  pediatrics: "Anak", obgyn: "Obstetri Ginekologi", pulmonology: "Paru",
  rehab_medik: "Rehabilitasi Medik", anesthesiology: "Anestesi",
  dentistry: "Gigi Mulut", hemodialysis: "Penyakit Dalam",
  endoscopy: "Penyakit Dalam", pathology_anatomy: "Patologi Anatomi",
  forensic: "Forensik", internal_medicine: "Penyakit Dalam",
  surgery: "Bedah Umum", emergency: "IGD",
};

function assignBestDoctor(agents: HospitalAgent[], diagnoses: string[], rng: () => number): HospitalAgent | undefined {
  if (agents.length === 0) return undefined;
  const primaryCode = diagnoses[0];
  const targetSpecialty = primaryCode ? mapIcdToSpecialty(primaryCode) : undefined;
  const targetSpesialis = targetSpecialty ? SPECIALTY_TO_SPESIALIS[targetSpecialty] : undefined;

  const specialists = agents.filter(a => {
    if (a.role !== "dokter_spesialis") return false;
    return targetSpesialis ? a.spesialisasi === targetSpesialis : false;
  });

  if (specialists.length > 0) return specialists[Math.floor(rng() * specialists.length)];
  return agents.filter(a => a.role === "dokter_umum")[Math.floor(rng() * Math.min(5, agents.length))] ?? agents[Math.floor(rng() * agents.length)]!;
}

function determineFrequency(medName: string): string {
  if (medName.includes("Enoxaparin") || medName.includes("STAT") || medName.includes("Diazepam")) return "STAT";
  if (medName.includes("Furosemide")) return "BID";
  if (medName.includes("Metformin") || medName.includes("Enalapril") || medName.includes("Atorvastatin")) return "QD";
  if (medName.includes("Levofloxacin") || medName.includes("Omeprazole")) return "QD";
  if (medName.includes("Salbutamol")) return "PRN";
  if (medName.includes("Paracetamol")) return "TID";
  return "QD";
}
