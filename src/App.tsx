import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AdminLayout from './components/AdminLayout'
import AuthProvider from './components/AuthProvider'
import { Loading } from './components/ui'

// Split so leaders on mobile data don't download the admin calendar.
const Availability = lazy(() => import('./pages/Availability'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Links = lazy(() => import('./pages/Links'))
const Login = lazy(() => import('./pages/Login'))
const MemberAvailability = lazy(() => import('./pages/MemberAvailability'))
const Schedule = lazy(() => import('./pages/Schedule'))
const SecuredNames = lazy(() => import('./pages/SecuredNames'))

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/schedule/:token" element={<Schedule />} />
        <Route path="/availability/:token" element={<MemberAvailability />} />
        <Route
          element={
            <AuthProvider>
              <Outlet />
            </AuthProvider>
          }
        >
          <Route path="/login" element={<Login />} />
          <Route element={<AdminLayout />}>
            <Route index element={<Calendar />} />
            <Route path="/links" element={<Links />} />
            <Route path="/availability" element={<Availability />} />
            <Route path="/secured-names" element={<SecuredNames />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
