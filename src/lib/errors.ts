import { t } from './language'

/** Our own database functions raise code P0001. A wrong circle code is the one people can meet. */
export function friendlyError(error: { code?: string; message: string }) {
  return t(error.code === 'P0001' && error.message.startsWith('That code') ? 'badCode' : 'somethingWrong')
}
