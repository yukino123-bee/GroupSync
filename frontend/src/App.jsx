import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import AppShell from './components/AppShell'
import AnnouncementsPage from './pages/AnnouncementsPage'
import AssignmentsPage from './pages/AssignmentsPage'
import ClassPage from './pages/ClassPage'
import GroupPage from './pages/GroupPage'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import MobileGoogleAuth from './pages/MobileGoogleAuth'
import MyTasks from './pages/MyTasks'
import NotFound from './pages/NotFound'
import Notifications from './pages/Notifications'
import Register from './pages/Register'
import StudentClasses from './pages/StudentClasses'
import StudentDashboard from './pages/StudentDashboard'
import StudentHome from './pages/StudentHome'
import StudentSubmissions from './pages/StudentSubmissions'
import SubmissionReview from './pages/SubmissionReview'
import TeacherClasses from './pages/TeacherClasses'
import TeacherDashboard from './pages/TeacherDashboard'
import TeacherGroups from './pages/TeacherGroups'
import TeacherReports from './pages/TeacherReports'
import TeacherSubmissions from './pages/TeacherSubmissions'

function Home() {
  const { user, loading } = useAuth()
  if (loading) return null
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />
}

// Routes for one role, all inside the shared shell (sidebar + top bar)
const guard = (role, el) => <ProtectedRoute role={role}>{el}</ProtectedRoute>

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="/mobile-google-auth" element={<MobileGoogleAuth />} />
          <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/student" element={guard('student', <StudentDashboard />)} />
            <Route path="/student/classes" element={guard('student', <StudentClasses />)} />
            <Route path="/student/groups" element={guard('student', <StudentHome />)} />
            <Route path="/student/groups/:id" element={guard('student', <GroupPage />)} />
            <Route path="/student/tasks" element={guard('student', <MyTasks />)} />
            <Route path="/student/assignments" element={guard('student', <AssignmentsPage />)} />
            <Route path="/student/submissions" element={guard('student', <StudentSubmissions />)} />
            <Route path="/student/announcements" element={guard('student', <AnnouncementsPage />)} />
            <Route path="/teacher" element={guard('teacher', <TeacherDashboard />)} />
            <Route path="/teacher/classes" element={guard('teacher', <TeacherClasses />)} />
            <Route path="/teacher/classes/:id" element={guard('teacher', <ClassPage />)} />
            <Route path="/teacher/groups" element={guard('teacher', <TeacherGroups />)} />
            <Route path="/teacher/assignments" element={guard('teacher', <AssignmentsPage />)} />
            <Route path="/teacher/submissions" element={guard('teacher', <TeacherSubmissions />)} />
            <Route path="/teacher/submissions/:id" element={guard('teacher', <SubmissionReview />)} />
            <Route path="/teacher/announcements" element={guard('teacher', <AnnouncementsPage />)} />
            <Route path="/teacher/reports" element={guard('teacher', <TeacherReports />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
