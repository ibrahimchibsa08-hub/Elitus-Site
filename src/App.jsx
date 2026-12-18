import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import AppShell from './components/AppShell'
import SplashLoader from './components/SplashLoader'
import Offline from './pages/Offline'
import Section from './pages/Section'
import Home from './pages/Home'
import Academics from './pages/Academics'
import Community from './pages/Community'
import StudySpace from './pages/StudySpace'
import ClassLife from './pages/ClassLife'
import Tutor from './pages/Tutor'
import Admin from './pages/Admin'
import Quiz from './pages/Quiz'
const Anatomy = lazy(() => import('./pages/Anatomy'))
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import { AuthProvider, useAuth } from './lib/auth'
import { Welcome, Register, Login, Forgot, Reset, Pending, Onboarding, Legal } from './pages/Auth'
const sections = []
function Protected() {
  const { session, profile, loading, recovery } = useAuth()
  if (loading) return <SplashLoader />
  if (!session) return <Navigate to="/welcome" replace />
  if (recovery) return <Navigate to="/reset" replace />
  if (profile?.status !== 'approved') return <Navigate to="/pending" replace />
  if (!profile.onboarded) return <Navigate to="/onboarding" replace />
  return <AppShell />
}
function AdminOnly() {
  const { profile } = useAuth()
  return profile?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />
}
function PublicOnly() {
  const { session, loading } = useAuth()
  if (loading) return <SplashLoader />
  return session ? <Navigate to="/" replace /> : <Outlet />
}
function ApprovedOnly() {
  const { session, profile, loading } = useAuth()
  if (loading) return <SplashLoader />
  if (!session) return <Navigate to="/login" replace />
  return profile?.status === 'approved' ? <Outlet /> : <Navigate to="/pending" replace />
}
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicOnly />}>
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot" element={<Forgot />} />
          </Route>
          <Route path="/reset" element={<Reset />} />
          <Route path="/pending" element={<Pending />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/offline" element={<Offline />} />
          <Route element={<ApprovedOnly />}><Route path="/onboarding" element={<Onboarding />} /></Route>
          <Route element={<Protected />}>
            <Route path="/" element={<Home />} />
            <Route path="/academics" element={<Academics />} />
            <Route path="/community" element={<Community />} />
            <Route path="/study" element={<StudySpace />} />
            <Route path="/class-life" element={<ClassLife />} />
            <Route path="/tutor" element={<Tutor />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/anatomy" element={<Suspense fallback={<SplashLoader />}><Anatomy /></Suspense>} />
            <Route element={<AdminOnly />}><Route path="/admin" element={<Admin />} /></Route>
            <Route path="/profile" element={<Profile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
            {sections.map(([path, title, phase]) => <Route key={path} path={path} element={<Section title={title} phase={phase} />} />)}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
