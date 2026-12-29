import { ApiError, errorMessages } from '../api'
import { Notice } from './ui'

/** Shown when a public link cannot be opened. */
export default function LinkError({ error }: { error: unknown }) {
  const isClosed =
    error instanceof ApiError && [404, 410].includes(error.status)
  return isClosed ? (
    <Notice title="This link isn't available">
      It may have expired or been turned off. Ask your church admin for the
      latest link.
    </Notice>
  ) : (
    <Notice title="Couldn't open the form">{errorMessages(error)}</Notice>
  )
}
