import type { AnalysisResponse } from '../types/analysis.ts'

const REQUEST_TIMEOUT_MS = 55_000

export class AnalysisApiError extends Error {
  readonly status?: number
  readonly isNetworkError: boolean
  readonly isTimeout: boolean
  readonly isAborted: boolean

  constructor(
    message: string,
    options: {
      status?: number
      isNetworkError?: boolean
      isTimeout?: boolean
      isAborted?: boolean
    } = {},
  ) {
    super(message)
    this.name = 'AnalysisApiError'
    this.status = options.status
    this.isNetworkError = options.isNetworkError ?? false
    this.isTimeout = options.isTimeout ?? false
    this.isAborted = options.isAborted ?? false
  }
}

function getApiBaseUrl(): string {
  const configured = import.meta.env?.VITE_API_BASE_URL
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '')
  }
  // Default to same-origin relative URLs (Vercel Services rewrites & Vite dev proxy).
  return ''
}

function extractSafeDetail(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const detail = (payload as { detail?: unknown }).detail

  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim()
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    if (first && typeof first === 'object' && typeof (first as { msg?: unknown }).msg === 'string') {
      return (first as { msg: string }).msg.trim()
    }
  }

  return null
}

function getErrorMessageForStatus(status: number, serverDetail: string | null): string {
  switch (status) {
    case 422:
      return (
        serverDetail ||
        'Please check your request text (20 to 5,000 characters) and try again.'
      )
    case 429:
      return 'The analysis service has hit its rate limit or quota. Please wait a moment and try again.'
    case 503:
      return 'The analysis service is currently unavailable or not configured.'
    case 504:
      return 'The analysis request timed out. Please try again.'
    case 502:
      return (
        serverDetail ||
        'The analysis provider returned an unexpected response. Please try again.'
      )
    default:
      return 'Could not complete the analysis due to a server error. Please try again.'
  }
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isRequirementItemShape(value: unknown, expectedStatus: string): boolean {
  if (!isRecord(value)) return false
  if (
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.description !== 'string' ||
    value.status !== expectedStatus
  ) {
    return false
  }
  if (value.evidence !== null) {
    if (!isRecord(value.evidence) || typeof value.evidence.quote !== 'string') {
      return false
    }
  }
  if (value.reason !== null && typeof value.reason !== 'string') {
    return false
  }
  return true
}

function isPriorityLevel(value: unknown): boolean {
  return value === 'high' || value === 'medium' || value === 'low'
}

function isAssumptionItemShape(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.statement === 'string' &&
    isPriorityLevel(value.risk)
  )
}

function isQuestionItemShape(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.question === 'string' &&
    isPriorityLevel(value.priority)
  )
}

function isDeliverableItemShape(value: unknown): boolean {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return false
  }
  if (value.depends_on !== undefined && value.depends_on !== null && !isStringArray(value.depends_on)) {
    return false
  }
  return true
}

function isAnalysisResponseShape(value: unknown): value is AnalysisResponse {
  if (!isRecord(value)) return false
  if (typeof value.original_request !== 'string') return false

  const reqs = value.requirements
  if (!isRecord(reqs)) return false
  if (
    !Array.isArray(reqs.confirmed) ||
    !reqs.confirmed.every((item) => isRequirementItemShape(item, 'confirmed')) ||
    !Array.isArray(reqs.unclear) ||
    !reqs.unclear.every((item) => isRequirementItemShape(item, 'unclear')) ||
    !Array.isArray(reqs.missing) ||
    !reqs.missing.every((item) => isRequirementItemShape(item, 'missing'))
  ) {
    return false
  }

  if (
    !Array.isArray(value.unsupported_assumptions) ||
    !value.unsupported_assumptions.every(isAssumptionItemShape) ||
    !Array.isArray(value.clarification_questions) ||
    !value.clarification_questions.every(isQuestionItemShape) ||
    !Array.isArray(value.deliverables) ||
    !value.deliverables.every(isDeliverableItemShape)
  ) {
    return false
  }

  const brief = value.project_brief
  if (!isRecord(brief)) return false
  if (
    typeof brief.overview !== 'string' ||
    !isStringArray(brief.objectives) ||
    !isStringArray(brief.confirmed_scope) ||
    !isStringArray(brief.unresolved_decisions) ||
    !isStringArray(brief.acceptance_criteria)
  ) {
    return false
  }

  return true
}

export async function analyzeProjectRequest(
  projectRequest: string,
  options: { signal?: AbortSignal } = {},
): Promise<AnalysisResponse> {
  const controller = new AbortController()
  let timedOut = false

  const onExternalAbort = () => {
    controller.abort(options.signal?.reason)
  }

  if (options.signal) {
    if (options.signal.aborted) {
      throw new AnalysisApiError('Request was cancelled.', { isAborted: true })
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  const timeoutId = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  const url = `${getApiBaseUrl()}/api/v1/analyze`

  try {
    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_request: projectRequest }),
        cache: 'no-store',
        signal: controller.signal,
      })
    } catch (error) {
      if (timedOut) {
        throw new AnalysisApiError(
          'The analysis request took too long and timed out. Please try again.',
          { isTimeout: true },
        )
      }
      if (options.signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        throw new AnalysisApiError('Request was cancelled.', { isAborted: true })
      }
      throw new AnalysisApiError(
        'Could not reach the BriefReady backend. Make sure the server is running and try again.',
        { isNetworkError: true },
      )
    }

    if (!response.ok) {
      let errorPayload: unknown = null
      try {
        errorPayload = await response.json()
      } catch {
        errorPayload = null
      }
      const detail = extractSafeDetail(errorPayload)
      throw new AnalysisApiError(getErrorMessageForStatus(response.status, detail), {
        status: response.status,
      })
    }

    let data: unknown
    try {
      data = await response.json()
    } catch {
      throw new AnalysisApiError(
        'Received a malformed response from the analysis server. Please try again.',
        { status: response.status },
      )
    }

    if (!isAnalysisResponseShape(data)) {
      throw new AnalysisApiError(
        'The server response did not match the expected analysis format. Please try again.',
        { status: response.status },
      )
    }

    return data
  } finally {
    window.clearTimeout(timeoutId)
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort)
    }
  }
}
