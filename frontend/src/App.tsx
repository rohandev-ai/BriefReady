import { useEffect, useRef, useState } from 'react'
import { Footer } from './components/Footer.tsx'
import { HeroSection } from './components/HeroSection.tsx'
import { Navbar } from './components/Navbar.tsx'
import { OutputOverview } from './components/OutputOverview.tsx'
import { RequestInputCard } from './components/RequestInputCard.tsx'
import { AnalysisResultsView } from './components/results/AnalysisResultsView.tsx'
import type { NewQuestionInput } from './components/results/ClarificationQuestionsSection.tsx'
import { SAMPLE_ANALYSIS_FIXTURE } from './fixtures/sampleAnalysisFixture.ts'
import { AnalysisApiError, analyzeProjectRequest } from './services/analysisApi.ts'
import type {
  AnalysisResponse,
  ClarificationQuestion,
  ProjectBrief,
  RequirementStatus,
} from './types/analysis.ts'
import { isActiveRequest } from './utils/requestLifecycle.ts'

const MIN_REQUEST_LENGTH = 20
const MAX_REQUEST_LENGTH = 5000

function App() {
  const [requestText, setRequestText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Keep canonical analysis payload strictly separate from local user edits and UI checklist state.
  const [originalAnalysis, setOriginalAnalysis] = useState<AnalysisResponse | null>(null)
  const [editedAnalysis, setEditedAnalysis] = useState<AnalysisResponse | null>(null)
  const [completedChecklistIds, setCompletedChecklistIds] = useState<Set<string>>(() => new Set())
  const [isPreviewFixture, setIsPreviewFixture] = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const inFlightRef = useRef(false)
  const customQuestionSeqRef = useRef(1)

  const activeView = originalAnalysis && editedAnalysis ? 'results' : 'input'

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [activeView])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const handleRequestChange = (nextValue: string) => {
    setRequestText(nextValue)
    if (notice) {
      setNotice(null)
    }
    if (apiError) {
      setApiError(null)
    }
    if (error && nextValue.trim().length >= MIN_REQUEST_LENGTH) {
      setError(null)
    }
  }

  const handleClear = () => {
    if (inFlightRef.current) return
    setRequestText('')
    setError(null)
    setApiError(null)
    setNotice(null)
    textareaRef.current?.focus()
  }

  const handleSubmit = async () => {
    if (inFlightRef.current) return

    const trimmedLength = requestText.trim().length

    if (trimmedLength === 0) {
      setNotice(null)
      setApiError(null)
      setError('Enter a client request before continuing.')
      textareaRef.current?.focus()
      return
    }

    if (trimmedLength < MIN_REQUEST_LENGTH) {
      setNotice(null)
      setApiError(null)
      setError(
        `Please add a bit more detail (at least ${MIN_REQUEST_LENGTH} non-space characters) so a request can be analyzed.`,
      )
      textareaRef.current?.focus()
      return
    }

    setError(null)
    setApiError(null)
    setNotice(null)

    const controller = new AbortController()
    abortControllerRef.current = controller
    inFlightRef.current = true
    setIsAnalyzing(true)

    try {
      const response = await analyzeProjectRequest(requestText, {
        signal: controller.signal,
      })
      if (!isActiveRequest(controller, abortControllerRef.current)) {
        return
      }
      setOriginalAnalysis(response)
      setEditedAnalysis(structuredClone(response))
      setCompletedChecklistIds(new Set())
      setIsPreviewFixture(false)
    } catch (caught) {
      if (!isActiveRequest(controller, abortControllerRef.current)) {
        return
      }
      if (caught instanceof AnalysisApiError && caught.isAborted) {
        return
      }
      const message =
        caught instanceof AnalysisApiError
          ? caught.message
          : 'Could not analyze the request. Please try again.'
      setApiError(message)
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
        inFlightRef.current = false
        setIsAnalyzing(false)
      }
    }
  }

  const handleOpenFixturePreview = () => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    inFlightRef.current = false
    setIsAnalyzing(false)
    setApiError(null)
    setNotice(null)

    const freshCopy = structuredClone(SAMPLE_ANALYSIS_FIXTURE)
    setOriginalAnalysis(freshCopy)
    setEditedAnalysis(structuredClone(freshCopy))
    setCompletedChecklistIds(new Set())
    setIsPreviewFixture(true)
  }

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    inFlightRef.current = false
    setIsAnalyzing(false)
    setApiError(null)
    setNotice('Analysis canceled. Edit your request or submit again whenever you are ready.')
    textareaRef.current?.focus()
  }

  const handleBackToInput = () => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    inFlightRef.current = false
    setIsAnalyzing(false)
    setOriginalAnalysis(null)
    setEditedAnalysis(null)
    setCompletedChecklistIds(new Set())
    setIsPreviewFixture(false)
  }

  const handleUpdateRequirement = (
    status: RequirementStatus,
    id: string,
    nextTitle: string,
    nextDescription: string,
  ) => {
    setEditedAnalysis((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        requirements: {
          ...previous.requirements,
          [status]: previous.requirements[status].map((item) =>
            item.id === id
              ? { ...item, title: nextTitle, description: nextDescription }
              : item,
          ),
        },
      }
    })
  }

  const handleUpdateQuestion = (id: string, nextQuestion: string) => {
    setEditedAnalysis((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        clarification_questions: previous.clarification_questions.map((item) =>
          item.id === id ? { ...item, question: nextQuestion } : item,
        ),
      }
    })
  }

  const handleAddQuestion = (input: NewQuestionInput) => {
    const newId = `q-custom-${customQuestionSeqRef.current}`
    customQuestionSeqRef.current += 1

    const nextQuestion: ClarificationQuestion = {
      id: newId,
      question: input.question,
      priority: input.priority,
      related_area: input.related_area ?? null,
      context: input.context ?? null,
    }

    setEditedAnalysis((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        clarification_questions: [...previous.clarification_questions, nextQuestion],
      }
    })
  }

  const handleRemoveQuestion = (id: string) => {
    setEditedAnalysis((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        clarification_questions: previous.clarification_questions.filter((item) => item.id !== id),
      }
    })
    setCompletedChecklistIds((previous) => {
      const checklistKey = `q:${id}`
      if (!previous.has(checklistKey)) return previous
      const next = new Set(previous)
      next.delete(checklistKey)
      return next
    })
  }

  const handleUpdateBrief = (nextBrief: ProjectBrief) => {
    setEditedAnalysis((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        project_brief: {
          overview: nextBrief.overview,
          objectives: [...nextBrief.objectives],
          confirmed_scope: [...nextBrief.confirmed_scope],
          unresolved_decisions: [...nextBrief.unresolved_decisions],
          acceptance_criteria: [...nextBrief.acceptance_criteria],
        },
      }
    })
  }

  const handleToggleChecklistItem = (key: string) => {
    setCompletedChecklistIds((previous) => {
      const next = new Set(previous)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const handleResetEdits = () => {
    if (!originalAnalysis) return
    setEditedAnalysis(structuredClone(originalAnalysis))
    setCompletedChecklistIds(new Set())
  }

  return (
    <div id="top" className="flex min-h-svh w-full flex-col bg-canvas text-ink">
      <a
        href="#main-heading"
        className="skip-link visually-hidden fixed left-4 top-4 z-50 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg shadow-sm"
      >
        Skip to main content
      </a>

      <Navbar
        activeView={activeView}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onNavigateHome={handleBackToInput}
        onPreviewFixture={handleOpenFixturePreview}
      />

      <main className="flex-1 w-full">
        {originalAnalysis && editedAnalysis ? (
          <AnalysisResultsView
            data={editedAnalysis}
            originalData={originalAnalysis}
            completedChecklistIds={completedChecklistIds}
            isPreviewFixture={isPreviewFixture}
            sidebarCollapsed={sidebarCollapsed}
            onBackToInput={handleBackToInput}
            onUpdateRequirement={handleUpdateRequirement}
            onUpdateQuestion={handleUpdateQuestion}
            onAddQuestion={handleAddQuestion}
            onRemoveQuestion={handleRemoveQuestion}
            onUpdateBrief={handleUpdateBrief}
            onToggleChecklistItem={handleToggleChecklistItem}
            onResetEdits={handleResetEdits}
          />
        ) : (
          <div className="flex w-full flex-col">
            <HeroSection />

            <RequestInputCard
              value={requestText}
              maxLength={MAX_REQUEST_LENGTH}
              minLength={MIN_REQUEST_LENGTH}
              error={error}
              apiError={apiError}
              notice={notice}
              isLoading={isAnalyzing}
              textareaRef={textareaRef}
              onChange={handleRequestChange}
              onClear={handleClear}
              onSubmit={handleSubmit}
              onCancel={handleCancelAnalysis}
              onPreviewFixture={handleOpenFixturePreview}
            />

            <OutputOverview />
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App
