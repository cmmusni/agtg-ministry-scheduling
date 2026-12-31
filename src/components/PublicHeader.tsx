import logo from '../assets/logo.png'
import { formatMonth } from '../dates'

export default function PublicHeader({
  title,
  month,
}: {
  title: string
  month?: string
}) {
  return (
    <header className="mb-4 text-center sm:mb-5 print:hidden">
      <img src={logo} alt="All Glory to God Church" className="mx-auto h-16 sm:h-20" />
      <h1 className="mt-2 text-xl font-semibold">{title}</h1>
      {month && <p className="text-slate-600">{formatMonth(month)}</p>}
    </header>
  )
}
