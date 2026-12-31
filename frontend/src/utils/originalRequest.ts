export function getOriginalRequestToggleLabel(expanded: boolean): string {
  return expanded ? 'Hide full request' : 'Show full request'
}

export function getOriginalRequestCharacterLabel(text: string): string {
  const count = text.length
  return count === 1 ? '1 character' : `${count.toLocaleString()} characters`
}

export function hasOriginalRequestText(text: string): boolean {
  return text.trim().length > 0
}
