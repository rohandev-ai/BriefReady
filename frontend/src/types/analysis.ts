/**
 * Canonical TypeScript contract matching the approved Phase 1 FastAPI
 * `AnalysisResponse` architecture.
 *
 * Summary counts are intentionally NOT stored in the API payload; UI
 * components derive them directly from the underlying arrays.
 * Optional fields allow `null` because Pydantic serializes unset optional
 * fields as explicit `null` values in JSON.
 */

export type RequirementStatus = 'confirmed' | 'unclear' | 'missing'

export type PriorityLevel = 'high' | 'medium' | 'low'

export type RequirementCategory =
  | 'functional'
  | 'technical'
  | 'design'
  | 'content'
  | 'timeline'
  | 'budget'
  | 'integration'
  | 'compliance'
  | 'general'

export interface RequirementEvidence {
  /** Original quoted text from `original_request` supporting the requirement. */
  quote: string
  /** Optional location or source reference within the request. */
  source?: string | null
}

export interface RequirementItem {
  id: string
  title: string
  description: string
  status: RequirementStatus
  evidence: RequirementEvidence | null
  reason: string | null
  category?: RequirementCategory | null
}

export interface RequirementsBreakdown {
  confirmed: RequirementItem[]
  unclear: RequirementItem[]
  missing: RequirementItem[]
}

export interface AssumptionItem {
  id: string
  statement: string
  risk: PriorityLevel
  /** Explains why the item is classified as an unsupported assumption. */
  basis?: string | null
  /** Potential consequence if treated as confirmed scope. */
  impact?: string | null
}

export interface ClarificationQuestion {
  id: string
  question: string
  priority: PriorityLevel
  related_area?: string | null
  /** Short note explaining what decision this question unblocks. */
  context?: string | null
}

export interface DeliverableItem {
  id: string
  title: string
  description?: string | null
  phase?: string | null
  depends_on?: string[] | null
}

export interface ProjectBrief {
  overview: string
  objectives: string[]
  confirmed_scope: string[]
  unresolved_decisions: string[]
  acceptance_criteria: string[]
}

export interface AnalysisResponse {
  original_request: string
  requirements: RequirementsBreakdown
  unsupported_assumptions: AssumptionItem[]
  clarification_questions: ClarificationQuestion[]
  deliverables: DeliverableItem[]
  project_brief: ProjectBrief
}
