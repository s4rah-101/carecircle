import { Navigate, Outlet, Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { NeedsCircle } from './components/NeedsCircle'
import { useAuth } from './lib/auth'
import { CircleProvider } from './lib/circle'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { AuthPage } from './pages/AuthPage'
import { CirclePage } from './pages/CirclePage'
import { CreateCirclePage } from './pages/CreateCirclePage'
import { HomePage } from './pages/HomePage'
import { JoinCirclePage } from './pages/JoinCirclePage'
import { JournalPage } from './pages/JournalPage'
import { StoriesPage } from './pages/StoriesPage'
import { TasksPage } from './pages/TasksPage'
import { TogetherPage } from './pages/TogetherPage'

function LoggedInOnly() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  // Keyed by person so nothing carries over when someone else logs in.
  return (
    <CircleProvider key={user.id}>
      <Outlet />
    </CircleProvider>
  )
}

function LoggedOutOnly() {
  return useAuth().user ? <Navigate to="/" replace /> : <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route element={<LoggedOutOnly />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
      </Route>
      <Route element={<LoggedInOnly />}>
        <Route path="together" element={<NeedsCircle>{(current) => <TogetherPage key={current.circle.id} current={current} />}</NeedsCircle>} />
        <Route element={<AppShell />}>
          <Route index element={<NeedsCircle>{(current) => <HomePage current={current} />}</NeedsCircle>} />
          <Route path="tasks" element={<NeedsCircle>{(current) => <TasksPage key={current.circle.id} current={current} />}</NeedsCircle>} />
          <Route path="appointments" element={<NeedsCircle>{(current) => <AppointmentsPage key={current.circle.id} current={current} />}</NeedsCircle>} />
          <Route path="journal" element={<NeedsCircle>{(current) => <JournalPage key={current.circle.id} current={current} />}</NeedsCircle>} />
          <Route path="stories" element={<NeedsCircle>{(current) => <StoriesPage key={current.circle.id} current={current} />}</NeedsCircle>} />
          <Route path="circle" element={<NeedsCircle>{(current) => <CirclePage key={current.circle.id} current={current} />}</NeedsCircle>} />
          <Route path="circle/new" element={<CreateCirclePage />} />
          <Route path="circle/join" element={<JoinCirclePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
