import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { AnalysisApiError, analyzeProjectRequest } from '../src/services/analysisApi.ts'
import type { AnalysisResponse } from '../src/types/analysis.ts'

const EXPECTED_ENDPOINT = 'http://127.0.0.1:8000/api/v1/analyze'

const BAKERY_REQUEST =
  'Build a bakery website where customers can browse cakes and submit custom order inquiries.'
const FITNESS_REQUEST =
  'Create a fitness mobile app with workout logging, daily goals, and push reminders.'

function makeAnalysisResponse(
  originalRequest: string,
  prefix: string,
  confirmedTitle: string,
  overview: string,
): AnalysisResponse {
  return {
    original_request: originalRequest,
    requirements: {
      confirmed: [
        {
          id: `${prefix}-c1`,
          title: confirmedTitle,
          description: `Confirmed capability: ${confirmedTitle}.`,
          status: 'confirmed',
          evidence: { quote: originalRequest },
          reason: 'Explicitly stated by the client.',
          category: 'functional',
        },
      ],
      unclear: [],
      missing: [],
    },
    unsupported_assumptions: [],
    clarification_questions: [],
    deliverables: [
      {
        id: `${prefix}-d1`,
        title: `${confirmedTitle} deliverable`,
        phase: 'Build',
      },
    ],
    project_brief: {
      overview,
      objectives: [confirmedTitle],
      confirmed_scope: [confirmedTitle],
      unresolved_decisions: [],
      acceptance_criteria: [`Verify ${confirmedTitle.toLowerCase()}.`],
    },
  }
}

function makeBakeryResponse(): AnalysisResponse {
  return makeAnalysisResponse(
    BAKERY_REQUEST,
    'bakery',
    'Cake browsing and custom order inquiries',
    'Build a bakery website for cake browsing and custom order inquiries.',
  )
}

function makeFitnessResponse(): AnalysisResponse {
  return makeAnalysisResponse(
    FITNESS_REQUEST,
    'fitness',
    'Workout logging and daily goals',
    'Create a fitness mobile app with workout logging, daily goals, and reminders.',
  )
}

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

interface CapturedCall {
  url: string
  init: RequestInit | undefined
  parsedBody: Record<string, unknown>
}

describe('analyzeProjectRequest multi-request regression (Task A9.2)', () => {
  let originalFetch: typeof globalThis.fetch
  let originalWindowDescriptor: PropertyDescriptor | undefined
  let activeTimerIds: Set<ReturnType<typeof globalThis.setTimeout>>

  beforeEach(() => {
    originalFetch = globalThis.fetch
    originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window')
    activeTimerIds = new Set()

    const windowShim = {
      setTimeout: (handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
        const id = globalThis.setTimeout(
          () => {
            activeTimerIds.delete(id)
            if (typeof handler === 'function') {
              handler(...args)
            }
          },
          timeout,
        )
        activeTimerIds.add(id)
        return id
      },
      clearTimeout: (id?: ReturnType<typeof globalThis.setTimeout>) => {
        if (id !== undefined) {
          activeTimerIds.delete(id)
          globalThis.clearTimeout(id)
        }
      },
    }

    Object.defineProperty(globalThis, 'window', {
      value: windowShim,
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch

    for (const id of activeTimerIds) {
      globalThis.clearTimeout(id)
    }
    activeTimerIds.clear()

    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor)
    } else {
      Reflect.deleteProperty(globalThis, 'window')
    }
  })

  it('sends sequential distinct requests and returns their corresponding responses', async () => {
    const calls: CapturedCall[] = []
    const bakeryResponse = makeBakeryResponse()
    const fitnessResponse = makeFitnessResponse()

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      calls.push({ url, init, parsedBody })

      if (parsedBody.project_request === BAKERY_REQUEST) {
        return makeJsonResponse(bakeryResponse)
      }
      if (parsedBody.project_request === FITNESS_REQUEST) {
        return makeJsonResponse(fitnessResponse)
      }
      throw new Error(`Unexpected request payload: ${String(parsedBody.project_request)}`)
    }) as typeof globalThis.fetch

    const resultA = await analyzeProjectRequest(BAKERY_REQUEST)
    const resultB = await analyzeProjectRequest(FITNESS_REQUEST)

    assert.equal(calls.length, 2)

    assert.equal(calls[0].url, EXPECTED_ENDPOINT)
    assert.equal(calls[0].init?.method, 'POST')
    assert.equal(calls[0].init?.cache, 'no-store')
    assert.deepEqual(calls[0].init?.headers, { 'Content-Type': 'application/json' })
    assert.deepEqual(calls[0].parsedBody, { project_request: BAKERY_REQUEST })

    assert.equal(calls[1].url, EXPECTED_ENDPOINT)
    assert.equal(calls[1].init?.method, 'POST')
    assert.equal(calls[1].init?.cache, 'no-store')
    assert.deepEqual(calls[1].init?.headers, { 'Content-Type': 'application/json' })
    assert.deepEqual(calls[1].parsedBody, { project_request: FITNESS_REQUEST })

    assert.equal(resultA.original_request, BAKERY_REQUEST)
    assert.deepEqual(resultA.project_brief.confirmed_scope, [
      'Cake browsing and custom order inquiries',
    ])
    assert.ok(!JSON.stringify(resultA).toLowerCase().includes('fitness'))

    assert.equal(resultB.original_request, FITNESS_REQUEST)
    assert.deepEqual(resultB.project_brief.confirmed_scope, ['Workout logging and daily goals'])
    assert.ok(!JSON.stringify(resultB).toLowerCase().includes('bakery'))

    assert.equal(activeTimerIds.size, 0)
  })

  it('rejects a failed second request with AnalysisApiError without reusing the first response', async () => {
    const bakeryResponse = makeBakeryResponse()
    let callCount = 0

    globalThis.fetch = (async () => {
      callCount += 1
      if (callCount === 1) {
        return makeJsonResponse(bakeryResponse, 200)
      }
      return makeJsonResponse({ detail: 'Analysis provider error occurred.' }, 502)
    }) as typeof globalThis.fetch

    const firstResult = await analyzeProjectRequest(BAKERY_REQUEST)
    assert.equal(firstResult.original_request, BAKERY_REQUEST)

    let caughtError: unknown = null
    try {
      await analyzeProjectRequest(FITNESS_REQUEST)
    } catch (error) {
      caughtError = error
    }

    assert.equal(callCount, 2)
    assert.ok(caughtError instanceof AnalysisApiError)
    assert.equal(caughtError.status, 502)
    assert.equal(caughtError.isAborted, false)
    assert.equal(caughtError.isTimeout, false)
    assert.equal(caughtError.isNetworkError, false)
    assert.equal(caughtError.message, 'Analysis provider error occurred.')
    assert.ok(!caughtError.message.toLowerCase().includes('bakery'))
    assert.equal(activeTimerIds.size, 0)
  })

  it('keeps concurrent distinct requests isolated when B resolves before A', async () => {
    const deferredA = createDeferred<Response>()
    const deferredB = createDeferred<Response>()
    const signals = new Map<string, AbortSignal | null | undefined>()
    const completionOrder: string[] = []

    globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => {
      const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      if (parsedBody.project_request === BAKERY_REQUEST) {
        signals.set('A', init?.signal)
        return deferredA.promise
      }
      if (parsedBody.project_request === FITNESS_REQUEST) {
        signals.set('B', init?.signal)
        return deferredB.promise
      }
      throw new Error(`Unexpected request payload: ${String(parsedBody.project_request)}`)
    }) as typeof globalThis.fetch

    const promiseA = analyzeProjectRequest(BAKERY_REQUEST).then((res) => {
      completionOrder.push('A')
      return res
    })
    const promiseB = analyzeProjectRequest(FITNESS_REQUEST).then((res) => {
      completionOrder.push('B')
      return res
    })

    const signalA = signals.get('A')
    const signalB = signals.get('B')
    assert.ok(signalA instanceof AbortSignal)
    assert.ok(signalB instanceof AbortSignal)
    assert.notEqual(signalA, signalB)

    // Resolve B first while A is still pending.
    deferredB.resolve(makeJsonResponse(makeFitnessResponse()))
    const resultB = await promiseB
    assert.deepEqual(completionOrder, ['B'])

    deferredA.resolve(makeJsonResponse(makeBakeryResponse()))
    const resultA = await promiseA
    assert.deepEqual(completionOrder, ['B', 'A'])

    assert.equal(resultA.original_request, BAKERY_REQUEST)
    assert.deepEqual(resultA.project_brief.confirmed_scope, [
      'Cake browsing and custom order inquiries',
    ])
    assert.ok(!JSON.stringify(resultA).toLowerCase().includes('fitness'))

    assert.equal(resultB.original_request, FITNESS_REQUEST)
    assert.deepEqual(resultB.project_brief.confirmed_scope, ['Workout logging and daily goals'])
    assert.ok(!JSON.stringify(resultB).toLowerCase().includes('bakery'))

    assert.equal(activeTimerIds.size, 0)
  })

  it('aborts request A independently while request B resolves successfully', async () => {
    const controllerA = new AbortController()
    const controllerB = new AbortController()
    const deferredB = createDeferred<Response>()

    globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => {
      const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      const signal = init?.signal

      if (parsedBody.project_request === BAKERY_REQUEST) {
        return new Promise<Response>((_resolve, reject) => {
          const onAbort = () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          }
          if (signal?.aborted) {
            onAbort()
            return
          }
          signal?.addEventListener('abort', onAbort, { once: true })
        })
      }

      if (parsedBody.project_request === FITNESS_REQUEST) {
        return new Promise<Response>((resolve, reject) => {
          const onAbort = () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          }
          if (signal?.aborted) {
            onAbort()
            return
          }
          signal?.addEventListener('abort', onAbort, { once: true })
          deferredB.promise.then(
            (response) => {
              signal?.removeEventListener('abort', onAbort)
              resolve(response)
            },
            (error) => {
              signal?.removeEventListener('abort', onAbort)
              reject(error)
            },
          )
        })
      }

      throw new Error(`Unexpected request payload: ${String(parsedBody.project_request)}`)
    }) as typeof globalThis.fetch

    const promiseA = analyzeProjectRequest(BAKERY_REQUEST, { signal: controllerA.signal })
    const promiseB = analyzeProjectRequest(FITNESS_REQUEST, { signal: controllerB.signal })

    controllerA.abort()

    let errorA: unknown = null
    try {
      await promiseA
    } catch (error) {
      errorA = error
    }

    assert.ok(errorA instanceof AnalysisApiError)
    assert.equal(errorA.isAborted, true)
    assert.equal(errorA.isTimeout, false)
    assert.equal(errorA.isNetworkError, false)
    assert.equal(controllerB.signal.aborted, false)

    deferredB.resolve(makeJsonResponse(makeFitnessResponse()))
    const resultB = await promiseB

    assert.equal(resultB.original_request, FITNESS_REQUEST)
    assert.deepEqual(resultB.project_brief.confirmed_scope, ['Workout logging and daily goals'])
    assert.equal(activeTimerIds.size, 0)
  })

  it('rejects malformed nested array items before they can crash rendering', async () => {
    const base = makeBakeryResponse()
    const malformedPayloads: unknown[] = [
      { ...base, requirements: { ...base.requirements, confirmed: [null] } },
      { ...base, deliverables: [{ id: 123, title: 'Bad deliverable' }] },
      { ...base, project_brief: { ...base.project_brief, objectives: ['Valid', 42] } },
      {
        ...base,
        requirements: {
          ...base.requirements,
          confirmed: [{ ...base.requirements.confirmed[0], status: 'missing' }],
        },
      },
    ]

    for (const payload of malformedPayloads) {
      globalThis.fetch = (async () => makeJsonResponse(payload, 200)) as typeof globalThis.fetch
      let caught: unknown = null
      try {
        await analyzeProjectRequest(BAKERY_REQUEST)
      } catch (err) {
        caught = err
      }
      assert.ok(caught instanceof AnalysisApiError)
      assert.match(caught.message, /did not match the expected analysis format/i)
    }

    assert.equal(activeTimerIds.size, 0)
  })
})
