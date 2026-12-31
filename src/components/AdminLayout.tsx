import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { canManageMinistries, useAuth } from '../auth'
import logo from '../assets/logo.png'
import { Loading, Notice } from './ui'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-md px-3 py-2.5 text-sm font-medium sm:py-2 ${
    isActive ? 'bg-brand-light text-brand-dark' : 'hover:bg-slate-100'
  }`

export default function AdminLayout() {
  const { profile, isLoading, logout } = useAuth()
  const { pathname } = useLocation()

  if (isLoading) return <Loading />
  if (!profile) return <Navigate to="/login" state={{ from: pathname }} replace />

  const isAllowed = canManageMinistries(profile)
  return (
    <>
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="page flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
          <img src={logo} alt="All Glory to God Church" className="h-10 sm:h-11" />
          {isAllowed && (
            <nav className="no-scrollbar order-last -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:mx-0 md:w-auto">
              <NavLink to="/" end className={linkClass}>
                Calendar
              </NavLink>
              <NavLink to="/links" className={linkClass}>
                Monthly links
              </NavLink>
              <NavLink to="/availability" className={linkClass}>
                Availability
              </NavLink>
              <NavLink to="/secured-names" className={linkClass}>
                Secured names
              </NavLink>
            </nav>
          )}
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-slate-500 sm:inline">
              {profile.username}
            </span>
            <button type="button" className="btn-secondary !py-2" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="page py-4 sm:py-6">
        {isAllowed ? (
          <Outlet />
        ) : (
          <Notice title="You don't have access">
            Ask an owner to give your account admin access to “Ministry
            Management”, then log in again.
          </Notice>
        )}
      </main>
    </>
  )
}
