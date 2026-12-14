import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { getPublishedFaqs } from '../content'
import { Reveal } from '../motion'

interface FaqSectionProps {
  limit?: number
  showAllLink?: boolean
  showCategoryFilter?: boolean
  eyebrow?: string
  titlePrefix?: string
  titleAccent?: string
}

export default function FaqSection({
  limit,
  showAllLink = false,
  showCategoryFilter = false,
  eyebrow = 'FREQUENTLY ASKED QUESTIONS',
  titlePrefix = 'Answers to common ',
  titleAccent = 'questions.',
}: FaqSectionProps) {
  const sourceList = getPublishedFaqs()
  const [openId, setOpenId] = useState<string>(() => sourceList[0]?.id || '')
  const [category, setCategory] = useState<string>('ALL')
  const categories = ['ALL', ...Array.from(new Set(sourceList.map((f) => f.category || 'General')))]

  const filtered =
    showCategoryFilter && category !== 'ALL'
      ? sourceList.filter((item) => (item.category || 'General') === category)
      : sourceList

  const visibleFaqs = typeof limit === 'number' ? filtered.slice(0, limit) : filtered

  return (
    <section className="faq-section">
      <div className="section-subhead">
        <p className="eyebrow">{eyebrow}</p>
        <h2>
          {titlePrefix}
          <span>{titleAccent}</span>
        </h2>
      </div>

      {showCategoryFilter && categories.length > 2 && (
        <div className="filter-pills faq-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'ALL' ? 'All topics' : cat}
            </button>
          ))}
        </div>
      )}

      <div className="faq-list">
        {visibleFaqs.map((item, idx) => {
          const isOpen = openId === item.id
          return (
            <Reveal key={item.id} delayMs={idx * 45}>
              <article className={`faq-item ${isOpen ? 'open' : ''}`}>
                <h3 className="faq-heading" style={{ margin: 0, fontSize: 'inherit' }}>
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${item.id}`}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                  >
                    <div className="faq-trigger-text">
                      <span className="faq-category-chip">{item.category || 'General'}</span>
                      <span className="faq-question">{item.question}</span>
                    </div>
                    <ChevronDown size={18} className="faq-chevron" aria-hidden="true" />
                  </button>
                </h3>
                <div
                  id={`faq-answer-${item.id}`}
                  className={`faq-collapse ${isOpen ? 'is-open' : ''}`}
                  aria-hidden={!isOpen}
                >
                  <div className="faq-collapse-inner">
                    <div className="faq-answer">{item.answer}</div>
                  </div>
                </div>
              </article>
            </Reveal>
          )
        })}
      </div>

      {showAllLink && (
        <div className="faq-footer-link">
          <Link className="text-link" to="/faq">
            View all frequently asked questions <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </section>
  )
}
