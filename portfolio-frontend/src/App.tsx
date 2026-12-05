import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import Home from './pages/Home'
import './pages.css'
import './motion.css'
import './redesign.css'

const loadAbout = () => import('./pages/About')
const loadServices = () => import('./pages/Services')
const loadServiceDetail = () => import('./pages/ServiceDetail')
const loadPricing = () => import('./pages/Pricing')
const loadOurWork = () => import('./pages/OurWork')
const loadRequestQuote = () => import('./pages/RequestQuote')
const loadReviews = () => import('./pages/Reviews')
const loadFaq = () => import('./pages/Faq')
const loadExperience = () => import('./pages/Experience')
const loadProjectDetail = () => import('./pages/ProjectDetail')
const loadResume = () => import('./pages/Resume')
const loadStaticPages = () => import('./pages/StaticPages')
const loadLegalPages = () => import('./pages/LegalPages')

const AboutPage = lazy(loadAbout)
const ServicesPage = lazy(loadServices)
const ServiceDetailPage = lazy(loadServiceDetail)
const PricingPage = lazy(loadPricing)
const OurWorkPage = lazy(loadOurWork)
const RequestQuotePage = lazy(loadRequestQuote)
const ReviewsPage = lazy(loadReviews)
const FaqPage = lazy(loadFaq)
const ExperiencePage = lazy(loadExperience)
const ProjectDetail = lazy(loadProjectDetail)
const Resume = lazy(loadResume)
const Skills = lazy(() => loadStaticPages().then((m) => ({ default: m.Skills })))
const Contact = lazy(() => loadStaticPages().then((m) => ({ default: m.Contact })))
const Profile = lazy(() => loadStaticPages().then((m) => ({ default: m.Profile })))
const NotFound = lazy(() => loadStaticPages().then((m) => ({ default: m.NotFound })))
const PrivacyPolicy = lazy(() => loadLegalPages().then((m) => ({ default: m.PrivacyPolicy })))
const Terms = lazy(() => loadLegalPages().then((m) => ({ default: m.Terms })))

function RouteFallback() {
  return (
    <section className="page-section" style={{ minHeight: '60vh', padding: '48px 20px' }} aria-busy="true">
      <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ width: '40%', height: '32px' }} />
      <div className="skeleton-line skeleton-shimmer" style={{ width: '65%', height: '18px', marginTop: '14px' }} />
    </section>
  )
}

export default function App() {
  const location = useLocation()

  // Always scroll to top on route navigation (including footer links)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  // Quietly warm lazy route chunks during idle time so navigation feels instant
  useEffect(() => {
    const warmChunks = () => {
      void loadServices()
      void loadOurWork()
      void loadPricing()
      void loadAbout()
      void loadRequestQuote()
      void loadFaq()
      void loadStaticPages()
      void loadLegalPages()
    }
    const timer = window.setTimeout(warmChunks, 2500)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <SiteLayout>
      <div key={location.pathname} className="route-stage">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/our-work" element={<OurWorkPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/request-quote" element={<RequestQuotePage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/experience" element={<ExperiencePage />} />
            <Route path="/careers" element={<Navigate to="/experience" replace />} />
            <Route path="/projects" element={<Navigate to="/our-work" replace />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/testimonials" element={<ReviewsPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="/cv" element={<Navigate to="/resume" replace />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </SiteLayout>
  )
}
