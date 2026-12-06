import { MessageCircle } from 'lucide-react'
import { buildWhatsAppUrl, getProjectDiscussionWhatsAppMessage } from '../utils/contact'

export default function FloatingWhatsApp() {
  return (
    <a
      href={buildWhatsAppUrl(getProjectDiscussionWhatsAppMessage())}
      target="_blank"
      rel="noopener noreferrer"
      className="floating-whatsapp-btn"
      aria-label="Chat with Velanure on WhatsApp"
      title="Chat on WhatsApp"
    >
      <MessageCircle size={22} aria-hidden="true" />
      <span className="floating-whatsapp-label">WhatsApp</span>
    </a>
  )
}
