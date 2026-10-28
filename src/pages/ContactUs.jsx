import { useState } from 'react'
import { Link } from 'react-router-dom'
import { submitContactForm } from '../services/api'
import '../styles/contactus.css'

export default function ContactUs() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })
  const [submittedMessage, setSubmittedMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isError, setIsError] = useState(false)

  const currentYear = new Date().getFullYear()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setIsError(false)

    try {
      const res = await submitContactForm({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
      })

      setSubmittedMessage(
        res.message || `Thank you, ${formData.name}! Your message has been received and saved. Our team will get back to you shortly.`
      )

      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
      })
    } catch (err) {
      setIsError(true)
      setSubmittedMessage(err.message || 'Failed to send message. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="contact-page">
      {/* NAVIGATION */}
      <header className="contact-navbar">
        <Link to="/" className="contact-logo">
          SHARE<span>BITE.</span>
        </Link>

        <nav className="contact-nav-links" aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/find-food">Find Food</Link>
          <Link to="/volunteer">Volunteer</Link>
          <a href="#contact-form" className="contact-nav-cta">
            Contact Us ↗
          </a>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="contact-hero">
        <div className="contact-eyebrow">Food · People · Hope</div>

        <h1>
          Let's make the world<br />
          a little more <em>kind.</em>
        </h1>

        <p className="contact-hero-description">
          Have a question, a brilliant idea, or a heart that wants to help? We'd love to hear from you. Every conversation is another step towards reducing food waste and feeding hope.
        </p>

        <div className="contact-hero-tagline">
          🌱 Waste less. Share more. Feed hope.
        </div>
      </section>

      {/* MAIN CONTACT SECTION */}
      <main className="contact-section">
        {/* LEFT: FOUNDER CONTACT DETAILS */}
        <section className="contact-panel">
          <div className="contact-panel-label">Get to know us</div>

          <h2>People behind<br />the purpose.</h2>

          <p className="contact-panel-description">
            SHAREBITE is built on a simple belief: food should feed people, not become waste. Reach out to our founders for questions, collaborations, or ideas that can make a difference.
          </p>

          <div className="contact-panel-divider" />

          {/* FOUNDER 1 */}
          <div className="contact-detail">
            <div className="contact-detail-icon">✦</div>
            <div className="contact-detail-text">
              <h3>Ronald Gabriel</h3>
              <p>Founder · SHAREBITE</p>
              <p>📞 <a href="tel:+919486976405">+91 94869 76405</a></p>
              <p>✉ <a href="mailto:rgabri143@gmail.com">rgabri143@gmail.com</a></p>
            </div>
          </div>

          {/* FOUNDER 2 */}
          <div className="contact-detail">
            <div className="contact-detail-icon">✧</div>
            <div className="contact-detail-text">
              <h3>Anbarasan</h3>
              <p>Co-Founder · SHAREBITE</p>
              <p>📞 <a href="tel:+918248476519">+91 82484 76519</a></p>
              <p>✉ <a href="mailto:anbarasan3232l@gmail.com">anbarasan3232l@gmail.com</a></p>
            </div>
          </div>

          <div className="contact-panel-divider" />

          <div className="contact-detail">
            <div className="contact-detail-icon">⌖</div>
            <div className="contact-detail-text">
              <h3>Our community</h3>
              <p>Vellore, Tamil Nadu, India</p>
              <p>Starting local. Sharing hope everywhere.</p>
            </div>
          </div>

          <div className="contact-panel-note">
            <strong>A little kindness goes a long way.</strong>
            <br />
            Whether you're a food donor, volunteer, restaurant, or someone looking for help, you're welcome here.
          </div>
        </section>

        {/* RIGHT: CONTACT FORM */}
        <section className="contact-form-panel" id="contact-form">
          <div className="contact-form-heading">
            <div className="mini-label">Your voice matters</div>
            <h2>Send us a message.</h2>
            <p>
              Tell us how we can help, what you'd like to share, or how we can work together.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="contact-form-row">
              <div className="contact-form-group">
                <label htmlFor="name">Full name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  placeholder="Your name"
                  autoComplete="name"
                  maxLength={100}
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="contact-form-group">
                <label htmlFor="email">Email address *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={150}
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="contact-form-group">
              <label htmlFor="phone">Phone number (optional)</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                placeholder="+91"
                autoComplete="tel"
                maxLength={20}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="contact-form-group">
              <label htmlFor="subject">How can we help? *</label>
              <select
                id="subject"
                name="subject"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              >
                <option value="" disabled>Choose a topic</option>
                <option value="Food donation">I want to donate food</option>
                <option value="Find food">I need food assistance</option>
                <option value="Volunteer">I want to volunteer</option>
                <option value="Restaurant partnership">Restaurant partnership</option>
                <option value="Business collaboration">Business collaboration</option>
                <option value="Technical support">Technical support</option>
                <option value="Feedback">Feedback or suggestions</option>
                <option value="Other">Something else</option>
              </select>
            </div>

            <div className="contact-form-group">
              <label htmlFor="message">Your message *</label>
              <textarea
                id="message"
                name="message"
                placeholder="Write your message here..."
                maxLength={3000}
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              />
            </div>

            <button type="submit" className="contact-submit-button" disabled={isSubmitting}>
              {isSubmitting ? 'Sending message...' : <>Send your message <span>↗</span></>}
            </button>

            <p className="contact-privacy-note">
              🌿 Please don't include passwords or sensitive personal information.
            </p>

            {submittedMessage && (
              <div
                className={`contact-status ${isError ? 'error' : 'success'} show`}
                style={{
                  background: isError ? '#fee2e2' : '#ecfdf5',
                  color: isError ? '#991b1b' : '#065f46',
                  borderColor: isError ? '#ef4444' : '#10b981',
                }}
                role="status"
                aria-live="polite"
              >
                {submittedMessage}
              </div>
            )}
          </form>
        </section>
      </main>

      {/* BOTTOM CALL TO ACTION */}
      <section className="contact-bottom-cta">
        <div className="contact-cta-symbol">❧</div>

        <h2>
          One shared meal.<br />
          A thousand reasons to hope.
        </h2>

        <p>
          Be part of a community that believes no good food should go to waste. Together, we can turn surplus food into shared hope.
        </p>

        <Link to="/volunteer" className="contact-cta-button">
          Join our mission ↗
        </Link>
      </section>

      {/* FOOTER */}
      <footer className="contact-footer">
        <div className="contact-footer-brand">
          <Link to="/" className="contact-logo">
            SHARE<span>BITE.</span>
          </Link>
          <p>Waste less. Share more. Feed hope. 🌱</p>
        </div>

        <div className="contact-footer-copy">
          © {currentYear} SHAREBITE. Made with ♡ for a better world.
        </div>

        <div className="contact-footer-links">
          <Link to="/">Home</Link>
          <Link to="/find-food">Find Food</Link>
          <Link to="/volunteer">Volunteer</Link>
        </div>
      </footer>
    </div>
  )
}
