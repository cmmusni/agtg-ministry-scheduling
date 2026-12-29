import { FormEvent, useRef, useState } from 'react'
import ReCAPTCHA from 'react-google-recaptcha'
import { Navigate, useLocation } from 'react-router-dom'
import { api, ApiError, errorMessages } from '../api'
import { useAuth } from '../auth'
import logo from '../assets/logo.png'
import { ErrorBox, Loading } from '../components/ui'

export default function Login() {
  const { profile, isLoading, login } = useAuth()
  const location = useLocation()
  const recaptcha = useRef<ReCAPTCHA>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isLoading) return <Loading />
  if (profile) return <Navigate to={location.state?.from ?? '/'} replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setErrors([])
    setIsSubmitting(true)
    try {
      const captcha = await recaptcha.current?.executeAsync()
      const { access_token } = await api<{ access_token: string }>(
        'auth/login',
        {
          method: 'POST',
          auth: false,
          body: {
            username: form.get('username'),
            password: form.get('password'),
            captcha,
          },
        },
      )
      await login(access_token)
    } catch (error) {
      setErrors(
        error instanceof ApiError && [401, 500].includes(error.status)
          ? ['Login failed. Check your username and password, then try again.']
          : errorMessages(error),
      )
      recaptcha.current?.reset()
      setIsSubmitting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <form onSubmit={submit} className="card space-y-4 p-6">
        <img src={logo} alt="All Glory to God Church" className="mx-auto h-24" />
        <div className="text-center">
          <h1 className="text-lg font-semibold">Ministry Scheduling</h1>
          <p className="text-sm text-slate-500">
            Log in with your membership admin account
          </p>
        </div>
        <ErrorBox messages={errors} />
        <div>
          <label className="label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            name="username"
            className="field"
            autoComplete="username"
            autoCapitalize="none"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="field"
            autoComplete="current-password"
            required
          />
        </div>
        <button className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
        <ReCAPTCHA
          ref={recaptcha}
          sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
          size="invisible"
        />
      </form>
    </main>
  )
}
