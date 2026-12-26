/**
 * Older adapter registry (ADR-027). Kept for the procedure-code provider and for adapter-khanza, which still imports
 * it. A country pack does not use it: it implements the contracts and fills the slots in ../registry.
 */
import { NullProcedureCodeProvider } from "./procedure-codes.js";
import type { IProcedureCodeProvider } from "./procedure-codes.js";

/**
 * Adapter Registry — holds all registered adapters
 */
export class AdapterRegistry {
  private static instances = new Map<string, unknown>();

  static register<T extends object>(key: string, adapter: T): void {
    AdapterRegistry.instances.set(key, adapter);
  }

  static get<T extends object>(key: string): T | null {
    return (AdapterRegistry.instances.get(key) ?? null) as T;
  }

  static has(key: string): boolean {
    return AdapterRegistry.instances.has(key);
  }

  static readonly PROCEDURE_CODES_DEFAULT = "procedureCodes.default";
  static readonly PROCEDURE_CODES_CPT = "procedureCodes.cpt";

  /**
   * Resolve the procedure-code provider. CPT is used only when explicitly
   * enabled AND a provider is registered; otherwise the registered public
   * default, otherwise a provider that maps nothing. Never throws, so removing
   * the CPT package needs no core change.
   */
  static procedureCodes(opts: { cptEnabled?: boolean } = {}): IProcedureCodeProvider {
    if (opts.cptEnabled) {
      const cpt = AdapterRegistry.get<IProcedureCodeProvider>(AdapterRegistry.PROCEDURE_CODES_CPT);
      if (cpt) return cpt;
    }
    return AdapterRegistry.get<IProcedureCodeProvider>(AdapterRegistry.PROCEDURE_CODES_DEFAULT)
      ?? new NullProcedureCodeProvider();
  }
}
