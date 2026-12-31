import type {
  AssumptionItem,
  ClarificationQuestion,
  DeliverableItem,
  RequirementItem,
} from '../types/analysis.ts'

export interface DependencyLookup {
  deliverables?: readonly DeliverableItem[]
  requirements?: readonly RequirementItem[]
  clarificationQuestions?: readonly ClarificationQuestion[]
  unsupportedAssumptions?: readonly AssumptionItem[]
}

/**
 * Matches only known project internal ID formats (case-insensitive, full string):
 * req-c1 / req-u4 / req-m1 / REQ-001, asm-1 / ASM-001, q-1 / Q-001, del-1 / DEL-002.
 * Conservative so phrases like "Phase 2 sign-off" or "Q3 launch date" are never hidden.
 */
const INTERNAL_ID_PATTERN = /^(?:req-(?:[cum]\d+|\d+)|asm-\d+|del-\d+|q-(?:custom-)?\d+)$/i

export function isUnresolvedInternalId(value: string): boolean {
  return INTERNAL_ID_PATTERN.test(value.trim())
}

export function resolveDependencyLabels(
  dependsOn: readonly string[] | null | undefined,
  lookup: DependencyLookup,
): string[] {
  if (!dependsOn || dependsOn.length === 0) {
    return []
  }

  const labelById = new Map<string, string>()

  for (const item of lookup.deliverables ?? []) {
    labelById.set(item.id.trim().toLowerCase(), item.title)
  }

  for (const item of lookup.requirements ?? []) {
    labelById.set(item.id.trim().toLowerCase(), item.title)
  }

  for (const item of lookup.clarificationQuestions ?? []) {
    const area = item.related_area?.trim()
    labelById.set(
      item.id.trim().toLowerCase(),
      area && area.length > 0 ? area : 'Open clarification question',
    )
  }

  for (const item of lookup.unsupportedAssumptions ?? []) {
    labelById.set(item.id.trim().toLowerCase(), 'Unconfirmed assumption warning')
  }

  const resolved: string[] = []
  const seen = new Set<string>()

  for (const rawEntry of dependsOn) {
    const trimmed = rawEntry.trim()
    if (!trimmed) continue

    const matched = labelById.get(trimmed.toLowerCase())
    if (matched !== undefined) {
      if (!seen.has(matched)) {
        resolved.push(matched)
        seen.add(matched)
      }
      continue
    }

    if (isUnresolvedInternalId(trimmed)) {
      continue
    }

    if (!seen.has(trimmed)) {
      resolved.push(trimmed)
      seen.add(trimmed)
    }
  }

  return resolved
}
