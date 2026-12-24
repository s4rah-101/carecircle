/** Messages raised by our own database functions are written for people; others are not. */
export function friendlyError(error: { code?: string; message: string }) {
  return error.code === 'P0001'
    ? error.message
    : 'Something went wrong and nothing was saved. Check your connection and try again.'
}
