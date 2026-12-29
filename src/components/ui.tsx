import { ReactNode } from 'react'

export const ErrorBox = ({ messages }: { messages: string[] }) =>
  messages.length > 0 && (
    <div
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      {messages.length === 1 ? (
        messages[0]
      ) : (
        <ul className="list-disc space-y-1 pl-4">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  )

export const Loading = ({ text = 'Loading…' }: { text?: string }) => (
  <p role="status" className="py-10 text-center text-sm text-slate-500">
    {text}
  </p>
)

export const Notice = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <div className="card px-6 py-10 text-center">
    <h1 className="text-lg font-semibold">{title}</h1>
    <div className="mt-2 text-sm text-slate-600">{children}</div>
  </div>
)
