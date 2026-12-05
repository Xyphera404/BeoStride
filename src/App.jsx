import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AboutPage from './pages/public/AboutPage.jsx'
import ContactPage from './pages/public/ContactPage.jsx'
import HomePage from './pages/public/HomePage.jsx'
import LivePage from './pages/public/LivePage.jsx'
import LoginPage from './pages/public/LoginPage.jsx'
import { NewsPage, PostPage } from './pages/public/NewsPage.jsx'
import RacesPage from './pages/public/RacesPage.jsx'
import RegisterPage from './pages/public/RegisterPage.jsx'
import ResultsPage from './pages/public/ResultsPage.jsx'
import RoutePage from './pages/public/RoutePage.jsx'
import SchedulePage from './pages/public/SchedulePage.jsx'
import RunnerLivePage from './pages/runner/RunnerLivePage.jsx'
import RunnerStatsPage from './pages/runner/RunnerStatsPage.jsx'
import VolunteerLivePage from './pages/volunteer/VolunteerLivePage.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import OverviewPage from './pages/admin/OverviewPage.jsx'
import { RunnersPage, UsersPage, VolunteersPage } from './pages/admin/PeoplePages.jsx'
import RaceInfoPage from './pages/admin/RaceInfoPage.jsx'
import RouteAdminPage from './pages/admin/RouteAdminPage.jsx'
import { EmergenciesPage, MessagesPage, PostsPage } from './pages/admin/ContentPages.jsx'

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const app = /^\/(runner|volunteer|live)/.test(pathname)

  return (
    <>
      <a className="skip-link" href="#content">Preskoči na sadržaj</a>
      <Navbar />
      <main id="content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/races" element={<RacesPage />} />
          <Route path="/route" element={<RoutePage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/live" element={<LivePage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/news/:slug" element={<PostPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute roles={['runner']} />}>
            <Route path="/runner/live" element={<RunnerLivePage />} />
            <Route path="/runner/stats" element={<RunnerStatsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['volunteer']} />}>
            <Route path="/volunteer/live" element={<VolunteerLivePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="runners" element={<RunnersPage />} />
              <Route path="volunteers" element={<VolunteersPage />} />
              <Route path="race" element={<RaceInfoPage />} />
              <Route path="route" element={<RouteAdminPage />} />
              <Route path="posts" element={<PostsPage />} />
              <Route path="emergencies" element={<EmergenciesPage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>
          </Route>
          <Route path="*" element={<section className="section container center"><h1>Stranica nije pronađena</h1><Link className="btn" to="/">Na početnu</Link></section>} />
        </Routes>
      </main>
      {!app && !pathname.startsWith('/admin') && <Footer />}
    </>
  )
}
