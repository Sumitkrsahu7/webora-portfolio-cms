import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import Home from './pages/Home'
import AboutPage from './pages/About'
import ServicesPage from './pages/Services'
import ServiceDetailPage from './pages/ServiceDetail'
import PricingPage from './pages/Pricing'
import OurWorkPage from './pages/OurWork'
import RequestQuotePage from './pages/RequestQuote'
import FaqPage from './pages/Faq'
import ExperiencePage from './pages/Experience'
import ProjectDetail from './pages/ProjectDetail'
import { Contact, NotFound, Skills } from './pages/StaticPages'
import { PrivacyPolicy, Terms } from './pages/LegalPages'
import './pages.css'
import './motion.css'
import './redesign.css'

export default function App() {
  const location = useLocation()

  // Always scroll to top on route navigation (including footer links)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  return (
    <SiteLayout>
      <div key={location.pathname} className="route-stage">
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
          <Route path="/reviews" element={<Navigate to="/our-work" replace />} />
          <Route path="/testimonials" element={<Navigate to="/our-work" replace />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/profile" element={<Navigate to="/about" replace />} />
          <Route path="/resume" element={<Navigate to="/about" replace />} />
          <Route path="/cv" element={<Navigate to="/about" replace />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </SiteLayout>
  )
}
