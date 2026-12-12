import { MessageCircle } from 'lucide-react'
import { SITE_CONFIG } from '../content'
import { buildWhatsAppUrl, getProjectDiscussionWhatsAppMessage } from '../utils/contact'

export default function FloatingWhatsApp() {
  return (
    <a
      href={buildWhatsAppUrl(getProjectDiscussionWhatsAppMessage())}
      target="_blank"
      rel="noopener noreferrer"
      className="floating-whatsapp-btn"
      aria-label={`Chat with Velanture on WhatsApp (${SITE_CONFIG.whatsappDisplay})`}
      title={`Chat on WhatsApp · ${SITE_CONFIG.whatsappDisplay}`}
    >
      <MessageCircle size={22} aria-hidden="true" />
      <span className="floating-whatsapp-label">WhatsApp</span>
    </a>
  )
}
