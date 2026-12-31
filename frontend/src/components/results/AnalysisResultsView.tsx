import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import type { AnalysisResponse, ProjectBrief, RequirementStatus } from '../../types/analysis.ts'
import { hasLocalEdits } from '../../utils/formatBrief.ts'
import { buildProjectChecklistItems } from '../../utils/projectChecklist.ts'
import { DEFAULT_SIDEBAR_WIDTH } from '../../utils/sidebarLayout.ts'
import { AnalysisOverview } from './AnalysisOverview.tsx'
import {
  ClarificationQuestionsSection,
  type NewQuestionInput,
} from './ClarificationQuestionsSection.tsx'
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
  /** Local checklist completion keys kept strictly separate from AnalysisResponse. */
  completedChecklistIds: ReadonlySet<string>
  /** When true, displays a clear banner stating the data is a static dev fixture. */
  isPreviewFixture?: boolean
  sidebarCollapsed?: boolean
  onBackToInput?: () => void
  onUpdateRequirement?: (
    status: RequirementStatus,
    id: string,
    nextTitle: string,
    nextDescription: string,
  ) => void
  onUpdateQuestion?: (id: string, nextQuestion: string) => void
  onAddQuestion?: (input: NewQuestionInput) => void
  onRemoveQuestion?: (id: string) => void
  onUpdateBrief?: (nextBrief: ProjectBrief) => void
  onToggleChecklistItem: (key: string) => void
  onResetEdits?: () => void
}

export function AnalysisResultsView({
  data,
  originalData,
  completedChecklistIds,
  isPreviewFixture = false,
  sidebarCollapsed = false,
  onBackToInput,
  onUpdateRequirement,
  onUpdateQuestion,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateBrief,
  onToggleChecklistItem,
  onResetEdits,
}: AnalysisResultsViewProps) {
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetVersion, setResetVersion] = useState(0)
  const [statusMessage, setStatusMessage] = useState('')
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const edited = hasLocalEdits(originalData, data, completedChecklistIds)

  const checklistItems = useMemo(() => buildProjectChecklistItems(data), [data])
  const checklistCompletedCount = useMemo(
    () =>
      checklistItems.reduce(
        (count, item) => (completedChecklistIds.has(item.key) ? count + 1 : count),
        0,
      ),
    [checklistItems, completedChecklistIds],
  )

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
    setStatusMessage('All edits, added questions, and checklist marks have been reset.')
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage('')
    }, 4000)
  }

  const outlineItems: readonly OutlineSectionItem[] = [
    { id: 'analysis-overview', label: 'Overview' },
    { id: 'original-request', label: 'Original request' },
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
    { id: 'project-brief', label: 'Project Brief' },
    {
      id: 'project-checklist',
      label: 'Checklist',
      countDisplay: `${checklistCompletedCount}/${checklistItems.length}`,
      accentClass: 'bg-confirmed-accent',
    },
  ]

  return (
    <div className="flex min-h-[calc(100svh-3.5rem)] w-full flex-col lg:flex-row">
      {/* Left docked, resizable sidebar (mobile sticky bar + desktop draggable pane) */}
      <ResultsOutlineNav
        items={outlineItems}
        width={sidebarWidth}
        collapsed={sidebarCollapsed}
        onWidthChange={setSidebarWidth}
        onBackToInput={onBackToInput}
      />

      {/* Full-width main workspace — covers 100% of remaining viewport width */}
      <div className="flex min-w-0 flex-1 flex-col bg-canvas">
        <header className="w-full border-b border-border-default bg-canvas">
          <div className="w-full px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
            {isPreviewFixture && (
              <div
                role="note"
                className="mb-5 rounded-xl border border-border-strong bg-sidebar px-4 py-3 text-sm text-ink-secondary"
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
                    className="no-print mb-3 inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-sm text-ink-secondary transition-colors hover:text-ink lg:hidden"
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
                    <span className="rounded-full border border-border-strong bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                      Edited locally
                    </span>
                  )}
                </div>
                <p className="mt-1.5 max-w-[74ch] text-base leading-relaxed text-ink-secondary">
                  Evidence-checked requirements, gaps, assumption warnings, editable client
                  questions, structured project brief, and complete sign-off checklist.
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

        <div className="flex w-full flex-col gap-10 px-4 pt-6 pb-16 sm:gap-12 sm:px-8 sm:pt-8 sm:pb-20 lg:px-10">
          <div role="status" aria-live="polite" className={statusMessage ? '' : 'visually-hidden'}>
            {statusMessage && (
              <p className="rounded-xl border border-confirmed-border bg-confirmed-bg px-4 py-3 text-sm text-confirmed">
                {statusMessage}
              </p>
            )}
          </div>

          {/* 1. Overview */}
          <AnalysisOverview
            confirmedCount={data.requirements.confirmed.length}
            unclearCount={data.requirements.unclear.length}
            missingCount={data.requirements.missing.length}
            assumptionsCount={data.unsupported_assumptions.length}
            questionsCount={data.clarification_questions.length}
            checklistCompletedCount={checklistCompletedCount}
            checklistTotalCount={checklistItems.length}
          />

          {/* 2. Exact read-only original request from canonical analysis response */}
          <OriginalRequestSection originalRequest={originalData.original_request} />

          {/* 3. Confirmed requirements */}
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

          {/* 4. Unclear requirements */}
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

          {/* 5. Missing requirements */}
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

          {/* 6. Unsupported assumptions */}
          <RevealOnScroll>
            <UnsupportedAssumptionsSection items={data.unsupported_assumptions} />
          </RevealOnScroll>

          {/* 7. Clarification questions (editable + user can add custom questions) */}
          <RevealOnScroll>
            <ClarificationQuestionsSection
              key={`questions-${resetVersion}`}
              items={data.clarification_questions}
              originalItems={originalData.clarification_questions}
              onUpdateQuestion={onUpdateQuestion}
              onAddQuestion={onAddQuestion}
              onRemoveQuestion={onRemoveQuestion}
            />
          </RevealOnScroll>

          {/* 8. Structured Project Brief */}
          <RevealOnScroll>
            <ProjectBriefSection
              key={`brief-${resetVersion}`}
              brief={data.project_brief}
              originalBrief={originalData.project_brief}
              unsupportedAssumptions={data.unsupported_assumptions}
              onUpdateBrief={onUpdateBrief}
            />
          </RevealOnScroll>

          {/* 9. Complete Project Checklist — at the very end, green checks on completion */}
          <RevealOnScroll>
            <DeliverablesChecklistSection
              analysis={data}
              completedIds={completedChecklistIds}
              onToggleComplete={onToggleChecklistItem}
            />
          </RevealOnScroll>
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
