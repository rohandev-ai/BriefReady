import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import { isActiveRequest } from '../src/utils/requestLifecycle.ts'

const APP_PATH = resolve(import.meta.dirname, '../src/App.tsx')

describe('Stale analysis request guard (Task A9.3)', () => {
  it('accepts only the current non-aborted controller', () => {
    const controllerA = new AbortController()
    assert.equal(isActiveRequest(controllerA, controllerA), true)
  })

  it('rejects a controller once aborted even if still referenced', () => {
    const controllerA = new AbortController()
    controllerA.abort()
    assert.equal(isActiveRequest(controllerA, controllerA), false)
  })

  it('rejects a controller after cancellation clears the active ref to null', () => {
    const controllerA = new AbortController()
    assert.equal(isActiveRequest(controllerA, null), false)
  })

  it('rejects request A after request B supersedes it and prevents late overwrite', async () => {
    const state: {
      activeController: AbortController | null
      result: string | null
      apiError: string | null
      isLoading: boolean
    } = {
      activeController: null,
      result: null,
      apiError: null,
      isLoading: false,
    }

    let resolveA!: (value: string) => void
    const pendingA = new Promise<string>((res) => {
      resolveA = res
    })

    let resolveB!: (value: string) => void
    const pendingB = new Promise<string>((res) => {
      resolveB = res
    })

    const runRequest = async (work: Promise<string>, controller: AbortController) => {
      state.activeController = controller
      state.isLoading = true
      try {
        const value = await work
        if (!isActiveRequest(controller, state.activeController)) return
        state.result = value
        state.apiError = null
      } catch (err) {
        if (!isActiveRequest(controller, state.activeController)) return
        state.apiError = err instanceof Error ? err.message : 'Error'
      } finally {
        if (state.activeController === controller) {
          state.activeController = null
          state.isLoading = false
        }
      }
    }

    // Start A, then abort and supersede with B before A settles.
    const controllerA = new AbortController()
    const runA = runRequest(pendingA, controllerA)
    controllerA.abort()
    state.activeController = null
    state.isLoading = false

    const controllerB = new AbortController()
    const runB = runRequest(pendingB, controllerB)
    assert.equal(state.isLoading, true)

    // Late resolution of A must not alter B's loading state or result.
    resolveA('Result A')
    await runA
    assert.equal(state.result, null)
    assert.equal(state.apiError, null)
    assert.equal(state.isLoading, true)
    assert.equal(state.activeController, controllerB)

    // Late rejection from an aborted stale request must not alter B's error state.
    const controllerLateErr = new AbortController()
    const runLateErr = (async () => {
      try {
        await pendingA.then(() => {
          throw new Error('Stale error from A')
        })
      } catch (err) {
        if (!isActiveRequest(controllerLateErr, state.activeController)) return
        state.apiError = err instanceof Error ? err.message : 'Error'
      } finally {
        if (state.activeController === controllerLateErr) {
          state.activeController = null
          state.isLoading = false
        }
      }
    })()
    controllerLateErr.abort()
    await runLateErr
    assert.equal(state.apiError, null)
    assert.equal(state.isLoading, true)

    // B finishes cleanly and owns the final state.
    resolveB('Result B')
    await runB
    assert.equal(state.result, 'Result B')
    assert.equal(state.apiError, null)
    assert.equal(state.isLoading, false)
    assert.equal(state.activeController, null)
  })

  it('wires App.tsx success, catch, and finally blocks with active-controller guards', () => {
    const source = readFileSync(APP_PATH, 'utf-8')

    const tryIdx = source.indexOf('const response = await analyzeProjectRequest(')
    const catchIdx = source.indexOf('} catch (caught) {', tryIdx)
    const finallyIdx = source.indexOf('} finally {', catchIdx)
    const setOriginalIdx = source.indexOf('setOriginalAnalysis(response)', tryIdx)
    const setErrorIdx = source.indexOf('setApiError(message)', catchIdx)

    assert.ok(tryIdx >= 0 && catchIdx > tryIdx && finallyIdx > catchIdx)

    const successGuardIdx = source.indexOf(
      'if (!isActiveRequest(controller, abortControllerRef.current))',
      tryIdx,
    )
    assert.ok(
      successGuardIdx > tryIdx && successGuardIdx < setOriginalIdx,
      'Expected isActiveRequest guard after await and before setOriginalAnalysis',
    )

    const catchGuardIdx = source.indexOf(
      'if (!isActiveRequest(controller, abortControllerRef.current))',
      catchIdx,
    )
    assert.ok(
      catchGuardIdx > catchIdx && catchGuardIdx < setErrorIdx,
      'Expected isActiveRequest guard in catch block before setApiError',
    )

    const finallyBlock = source.slice(finallyIdx, source.indexOf('const handleOpenFixturePreview'))
    assert.ok(finallyBlock.includes('if (abortControllerRef.current === controller)'))
    assert.ok(finallyBlock.includes('abortControllerRef.current = null'))
    assert.ok(finallyBlock.includes('inFlightRef.current = false'))
    assert.ok(finallyBlock.includes('setIsAnalyzing(false)'))
  })
})
