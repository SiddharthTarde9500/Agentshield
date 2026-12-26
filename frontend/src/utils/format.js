export function formatTimestamp(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatRelativeTime(value) {
  if (!value) return 'Not updated'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not updated'
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function getErrorMessage(error) {
  if (error?.response?.status) {
    return `Backend request failed (${error.response.status}).`
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The backend did not respond before the request timed out.'
  }
  if (error?.request) {
    return 'Unable to reach the backend. Check that the API is running and the URL is correct.'
  }
  return error?.message || 'An unexpected request error occurred.'
}
