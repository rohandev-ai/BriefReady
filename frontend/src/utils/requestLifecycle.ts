/**
 * Return true only while `controller` is still the active, non-aborted request.
 * Prevents cancelled or superseded async requests from overwriting newer UI state.
 */
export function isActiveRequest(
  controller: AbortController,
  activeController: AbortController | null,
): boolean {
  return !controller.signal.aborted && activeController === controller
}
