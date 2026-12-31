import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import type { AnalysisResponse, ProjectBrief, RequirementStatus } from '../../types/analysis.ts'
import { hasLocalEdits } from '../../utils/formatBrief.ts'
import { AnalysisOverview } from './AnalysisOverview.tsx'
import { ClarificationQuestionsSection } from './ClarificationQuestionsSection.tsx'
import { DeliverablesChecklistSection } from './DeliverablesChecklistSection.tsx'
import { OriginalRequestSection } from './OriginalRequestSection.tsx'
import { ProjectBriefSection } from './ProjectBriefSection.tsx'
import { RequirementListSection } from './RequirementListSection.tsx'
import { ResetConfirmDialog } from './ResetConfirmDialog.tsx'
import { ResultsOutlineNav, type OutlineSectionItem } from './ResultsOutlineNav.tsx'
import { RevealOnScroll } from './RevealOnScroll.tsx'
import { UnsupportedAssumptionsSection } from './UnsupportedAssumptionsSection.tsx'

interface AnalysisResultsViewProps {
  /** Working analysis state (may contain user edits to requirements, questions, or project brief). */
  data: AnalysisResponse
  /** Untouched canonical response used for diffing indicators and reset. */
  originalData: AnalysisResponse
  /** Local deliverable checklist completion state kept separate from AnalysisResponse. */
  completedDeliverableIds: ReadonlySet<string>
  /** When true, displays a prominent banner stating the data is a static dev fixture. */
  isPreviewFixture?: boolean
  onBackToInput?: () => void
  onUpdateRequirement?: (
    status: RequirementStatus,
    id: string,
    nextTitle: string,
    nextDescription: string,
  ) => void
  onUpdateQuestion?: (id: string, nextQuestion: string) => void
  onUpdateBrief?: (nextBrief: ProjectBrief) => void
  onToggleDeliverable: (id: string) => void
  onResetEdits?: () => void
}

export function AnalysisResultsView({
  data,
  originalData,
  completedDeliverableIds,
  isPreviewFixture = false,
  onBackToInput,
  onUpdateRequirement,
  onUpdateQuestion,
  onUpdateBrief,
  onToggleDeliverable,
  onResetEdits,
}: AnalysisResultsViewProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetVersion, setResetVersion] = useState(0)
  const [statusMessage, setStatusMessage] = useState('')
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const edited = hasLocalEdits(originalData, data, completedDeliverableIds)

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current)
    }
  }, [])

  const handleConfirmReset = () => {
    setConfirmOpen(false)
    onResetEdits?.()
    setResetVersion((version) => version + 1)

    if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current)
    setStatusMessage('All edits and deliverable checkmarks have been reset.')
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage('')
    }, 4000)
  }

  const outlineItems: readonly OutlineSectionItem[] = [
    { id: 'analysis-overview', label: 'Overview' },
    {
      id: 'confirmed-requirements',
      label: 'Confirmed',
      count: data.requirements.confirmed.length,
      accentClass: 'bg-confirmed-accent',
    },
    {
      id: 'unclear-requirements',
      label: 'Unclear',
      count: data.requirements.unclear.length,
      accentClass: 'bg-unclear-accent',
    },
    {
      id: 'missing-information',
      label: 'Missing',
      count: data.requirements.missing.length,
      accentClass: 'bg-missing-accent',
    },
    {
      id: 'unsupported-assumptions',
      label: 'Assumptions',
      count: data.unsupported_assumptions.length,
      accentClass: 'bg-assumption-accent',
    },
    {
      id: 'clarification-questions',
      label: 'Questions',
      count: data.clarification_questions.length,
    },
    {
      id: 'deliverables-checklist',
      label: 'Deliverables',
      count: data.deliverables.length,
    },
    { id: 'project-brief', label: 'Project Brief' },
  ]

  return (
    <div className="flex flex-col">
      <header className="w-full border-b border-border-default bg-surface">
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          {isPreviewFixture && (
            <div
              role="note"
              className="mb-6 rounded-lg border border-border-strong bg-subtle px-4 py-3 text-sm text-ink-secondary"
            >
              <span className="font-semibold text-ink">Sample fixture preview.</span> Static
              placeholder data for reviewing the workflow — not generated from your input.
            </div>
          )}

          <div className="br-enter flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              {onBackToInput && (
                <button
                  type="button"
                  onClick={onBackToInput}
                  className="no-print mb-4 inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-sm text-ink-secondary transition-colors hover:text-ink"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to request input</span>
                </button>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="font-display text-3xl font-medium tracking-[-0.025em] text-ink outline-none sm:text-[2.25rem]"
                >
                  Your Project Analysis
                </h1>
                {edited && (
                  <span className="rounded-md border border-border-strong bg-subtle px-2.5 py-0.5 text-sm text-ink-secondary">
                    Edited locally
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-[62ch] text-base leading-relaxed text-ink-secondary">
                Evidence-checked requirements, gaps, assumption warnings, client questions,
                deliverables, and your editable project brief.
              </p>
            </div>

            {onResetEdits && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={!edited}
                className="no-print inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset edits</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-6 pb-16 sm:gap-8 sm:px-6 sm:pt-8 sm:pb-24">
        <div role="status" aria-live="polite" className={statusMessage ? '' : 'visually-hidden'}>
          {statusMessage && (
            <p className="rounded-lg border border-border-strong bg-surface px-4 py-3 text-sm text-ink">
              {statusMessage}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-10">
          <ResultsOutlineNav items={outlineItems} />

          <div className="flex min-w-0 flex-col gap-10 sm:gap-12">
            {/* Overview */}
            <AnalysisOverview
              confirmedCount={data.requirements.confirmed.length}
              unclearCount={data.requirements.unclear.length}
              missingCount={data.requirements.missing.length}
              assumptionsCount={data.unsupported_assumptions.length}
              questionsCount={data.clarification_questions.length}
              deliverablesCount={data.deliverables.length}
            />

            {/* Exact read-only original request from canonical analysis response */}
            <OriginalRequestSection originalRequest={originalData.original_request} />

            {/* Confirmed requirements */}
            <RevealOnScroll>
              <RequirementListSection
                key={`req-confirmed-${resetVersion}`}
                id="confirmed-requirements"
                title="Confirmed requirements"
                description="Explicitly stated in the client request, backed by verbatim quotes."
                status="confirmed"
                items={data.requirements.confirmed}
                originalItems={originalData.requirements.confirmed}
                emptyMessage="No confirmed requirements were identified."
                onUpdateRequirement={onUpdateRequirement}
              />
            </RevealOnScroll>

            {/* Unclear requirements */}
            <RevealOnScroll>
              <RequirementListSection
                key={`req-unclear-${resetVersion}`}
                id="unclear-requirements"
                title="Unclear requirements"
                description="Topics mentioned by the client where details or decisions remain undefined."
                status="unclear"
                items={data.requirements.unclear}
                originalItems={originalData.requirements.unclear}
                emptyMessage="No unclear requirements were flagged."
                onUpdateRequirement={onUpdateRequirement}
              />
            </RevealOnScroll>

            {/* Missing requirements */}
            <RevealOnScroll>
              <RequirementListSection
                key={`req-missing-${resetVersion}`}
                id="missing-information"
                title="Missing requirements"
                description="Relevant topics not mentioned in the client request — no original quotes exist."
                status="missing"
                items={data.requirements.missing}
                originalItems={originalData.requirements.missing}
                emptyMessage="No missing requirements were detected."
                onUpdateRequirement={onUpdateRequirement}
              />
            </RevealOnScroll>

            {/* Unsupported assumptions */}
            <RevealOnScroll>
              <UnsupportedAssumptionsSection items={data.unsupported_assumptions} />
            </RevealOnScroll>

            {/* Clarification questions */}
            <RevealOnScroll>
              <ClarificationQuestionsSection
                key={`questions-${resetVersion}`}
                items={data.clarification_questions}
                originalItems={originalData.clarification_questions}
                onUpdateQuestion={onUpdateQuestion}
              />
            </RevealOnScroll>

            {/* Deliverables checklist */}
            <RevealOnScroll>
              <DeliverablesChecklistSection
                items={data.deliverables}
                requirements={[
                  ...data.requirements.confirmed,
                  ...data.requirements.unclear,
                  ...data.requirements.missing,
                ]}
                clarificationQuestions={data.clarification_questions}
                unsupportedAssumptions={data.unsupported_assumptions}
                completedIds={completedDeliverableIds}
                onToggleComplete={onToggleDeliverable}
              />
            </RevealOnScroll>

            {/* Final Project Brief — client-facing centerpiece */}
            <RevealOnScroll>
              <ProjectBriefSection
                key={`brief-${resetVersion}`}
                brief={data.project_brief}
                originalBrief={originalData.project_brief}
                unsupportedAssumptions={data.unsupported_assumptions}
                onUpdateBrief={onUpdateBrief}
              />
            </RevealOnScroll>
          </div>
        </div>
      </div>

      <ResetConfirmDialog
        open={confirmOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
