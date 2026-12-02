import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import Home from './pages/Home'
import './pages.css'
import './motion.css'
import './redesign.css'

const AboutPage = lazy(() => import('./pages/About'))
const ServicesPage = lazy(() => import('./pages/Services'))
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetail'))
const PricingPage = lazy(() => import('./pages/Pricing'))
const OurWorkPage = lazy(() => import('./pages/OurWork'))
const RequestQuotePage = lazy(() => import('./pages/RequestQuote'))
const FaqPage = lazy(() => import('./pages/Faq'))
const ExperiencePage = lazy(() => import('./pages/Experience'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Resume = lazy(() => import('./pages/Resume'))
const Skills = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.Skills })))
const Contact = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.Contact })))
const Profile = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.Profile })))
const NotFound = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.NotFound })))
const PrivacyPolicy = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPolicy })))
const Terms = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.Terms })))

function RouteFallback() {
  return (
    <section className="page-section" aria-busy="true">
      <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ width: '40%', height: '32px' }} />
      <div className="skeleton-line skeleton-shimmer" style={{ width: '65%', height: '18px', marginTop: '14px' }} />
    </section>
  )
}

export default function App() {
  const location = useLocation()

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
          <Route path="/testimonials" element={<Navigate to="/our-work" replace />} />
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
