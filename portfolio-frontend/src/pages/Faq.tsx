import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import FaqSection from '../components/FaqSection'
import { Magnetic, Reveal, TextReveal } from '../motion'

export default function FaqPage() {
  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">HELP CENTER &amp; FAQ</p>
        <TextReveal
          text="Clear answers before we start building."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={3}
        />
        <Reveal delayMs={150} immediate>
          <p className="page-intro">
            Everything you need to know about our INR packages, domain and hosting transparency, 45-day post-deploy support, and project timelines.
          </p>
        </Reveal>
      </div>

      <FaqSection
        showCategoryFilter
        eyebrow="KNOWLEDGE BASE"
        titlePrefix="Browse by "
        titleAccent="topic."
      />

      <div className="cta-banner">
        <div>
          <h2>Still have a specific question?</h2>
          <p>Reach out to discuss your website or custom software goals directly.</p>
        </div>
        <div className="cta-banner-actions">
          <Magnetic strength={0.16}>
            <Link className="button primary" to="/request-quote">
              Request a Quote <ArrowUpRight size={16} />
            </Link>
          </Magnetic>
          <Link className="button secondary" to="/contact">
            Contact Us <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}
