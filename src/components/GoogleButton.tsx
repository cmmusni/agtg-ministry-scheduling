import { useEffect, useRef, useState } from 'react'

interface GoogleIdentity {
  initialize: (config: {
    client_id: string
    callback: (response: { credential: string }) => void
  }) => void
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let loading: Promise<GoogleIdentity> | null = null

const loadGoogle = () => {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () =>
      window.google ? resolve(window.google.accounts.id) : reject()
    script.onerror = () => {
      script.remove()
      reject()
    }
    document.head.append(script)
  }).catch((error) => {
    // Lets a later attempt load it again.
    loading = null
    throw error
  })
  return loading
}

interface Props {
  clientId: string
  onCredential: (credential: string) => void
}

export default function GoogleButton({ clientId, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let isCurrent = true
    loadGoogle()
      .then((google) => {
        if (!isCurrent || !container.current) return
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => callback.current(credential),
        })
        google.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
        })
      })
      .catch(() => isCurrent && setHasFailed(true))
    return () => {
      isCurrent = false
    }
  }, [clientId])

  return hasFailed ? (
    <p className="text-sm text-red-700">
      Google sign-in couldn't load. Check your connection and refresh the page.
    </p>
  ) : (
    <div ref={container} className="min-h-11" />
  )
}
