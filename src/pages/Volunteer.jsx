import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { sendVolunteerOtp, verifyVolunteerOtp, registerVolunteer } from '../services/api'
import {
  isFirebaseConfigured,
  sendFirebasePhoneOtp,
  confirmFirebaseOtp,
} from '../services/firebase'
import '../styles/volunteer.css'

export default function Volunteer() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    role: '',
    availability: '',
    reason: '',
    consent: false,
  })

  const [otpPhone, setOtpPhone] = useState(null)
  const [verifiedPhone, setVerifiedPhone] = useState(null)
  const [enteredOtp, setEnteredOtp] = useState('')
  const [showOtpField, setShowOtpField] = useState(false)
  const [devOtp, setDevOtp] = useState(null)
  const [status, setStatus] = useState({ message: '', type: '' })
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)
  const [countdown, setCountdown] = useState(0)

  // Countdown timer for OTP resend
  useEffect(() => {
    let timer
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    }
    return () => clearTimeout(timer)
  }, [countdown])

  const cleanPhone = (val) => val.trim().replace(/[\s()-]/g, '')
  const validPhone = (phone) => /^(?:[6-9]\d{9}|\+[1-9]\d{7,14})$/.test(phone)

  const showStatus = (message, type = 'info') => {
    setStatus({ message, type })
  }

  const clearStatus = () => {
    setStatus({ message: '', type: '' })
  }

  const resetVerification = () => {
    setOtpPhone(null)
    setVerifiedPhone(null)
    setEnteredOtp('')
    setShowOtpField(false)
    setDevOtp(null)
  }

  const handlePhoneChange = (e) => {
    const val = e.target.value
    setFormData((prev) => ({ ...prev, phone: val }))

    const cleaned = cleanPhone(val)
    if (verifiedPhone && cleaned !== verifiedPhone) {
      resetVerification()
      showStatus('Phone number changed. Please request a new verification OTP.', 'info')
    } else if (otpPhone && cleaned !== otpPhone) {
      resetVerification()
      showStatus('Phone number changed. Please request a new verification OTP.', 'info')
    }
  }

  const [confirmationResult, setConfirmationResult] = useState(null)

  const handleSendMobileOtp = async () => {
    const cleaned = cleanPhone(formData.phone)
    if (!validPhone(cleaned)) {
      showStatus(
        'Please enter a valid phone number. Enter a 10-digit mobile number (e.g. 9876543210) or with country code (+919876543210).',
        'error'
      )
      return
    }

    setIsSendingOtp(true)
    clearStatus()

    // Dispatch through server Fast2SMS service
    try {
      const response = await sendVolunteerOtp(cleaned)
      const data = response.data || {}

      setOtpPhone(data.phone || cleaned)
      setShowOtpField(true)
      setCountdown(60)

      if (data.devOtp) {
        // No SMS provider configured — show OTP directly in the UI
        setDevOtp(data.devOtp)
        setEnteredOtp(data.devOtp)
        showStatus(`⚡ Dev mode: SMS unavailable. Your OTP is auto-filled below — just click Verify.`, 'info')
      } else {
        setDevOtp(null)
        showStatus(`📱 A 6-digit verification code has been dispatched via SMS to ${data.phone || cleaned}. Please check your phone messages and enter it below.`, 'success')
      }
    } catch (err) {
      showStatus(err.message || 'Failed to dispatch verification SMS. Please check your network and try again.', 'error')
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleVerifyOtp = async () => {
    const cleaned = cleanPhone(formData.phone)
    if (!otpPhone) {
      showStatus('Please request an OTP first.', 'error')
      return
    }

    if (!/^\d{6}$/.test(enteredOtp.trim())) {
      showStatus('Please enter all 6 digits of the verification code.', 'error')
      return
    }

    setIsVerifyingOtp(true)
    clearStatus()

    // 1. Verify with Google Firebase if active
    if (isFirebaseConfigured() && confirmationResult) {
      try {
        await confirmFirebaseOtp(confirmationResult, enteredOtp.trim())
        setVerifiedPhone(cleaned)
        setShowOtpField(false)
        showStatus('✅ Mobile phone verified successfully via Google Firebase! You can now submit your application.', 'success')
      } catch (err) {
        showStatus(err.message || 'Incorrect verification code. Please check your SMS and try again.', 'error')
      } finally {
        setIsVerifyingOtp(false)
      }
      return
    }

    // 2. Otherwise verify with backend
    try {
      await verifyVolunteerOtp(cleaned, enteredOtp.trim())
      setVerifiedPhone(cleaned)
      setShowOtpField(false)
      showStatus('✅ Mobile phone verified successfully! You can now submit your application.', 'success')
    } catch (err) {
      showStatus(err.message || 'Incorrect or expired verification code. Please try again.', 'error')
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const handleOtpInput = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setEnteredOtp(val)
  }

  const isVerified = Boolean(verifiedPhone && cleanPhone(formData.phone) === verifiedPhone)

  const handleSubmit = async (e) => {
    e.preventDefault()

    const cleaned = cleanPhone(formData.phone)
    if (!verifiedPhone || verifiedPhone !== cleaned) {
      showStatus('Please complete real-time mobile verification before submitting.', 'error')
      return
    }

    setIsSubmitting(true)
    clearStatus()

    try {
      await registerVolunteer({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: verifiedPhone,
        location: formData.location.trim(),
        role: formData.role,
        availability: formData.availability,
        reason: formData.reason.trim(),
      })

      setSubmittedSuccess(true)
    } catch (err) {
      showStatus(err.message || 'Failed to register volunteer. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="vol-page">
      <header className="vol-navbar">
        <Link className="vol-brand" to="/">
          SHARE<span>BITE</span>
        </Link>
        <div className="vol-nav-links">
          <Link className="vol-nav-link" to="/">
            ← Back to Home
          </Link>
        </div>
      </header>

      <section className="vol-hero">
        <div className="vol-hero-content">
          <div className="vol-eyebrow">People • Purpose • Hope</div>
          <h1>A little of your time can change someone's day.</h1>
          <p>
            Join the SHAREBITE volunteer community. Help collect surplus food, coordinate donations and bring good food closer to people who need it.
          </p>
          <div className="vol-hero-note">🌱 Every helping hand matters</div>
        </div>
      </section>

      <main className="vol-main">
        <section className="vol-intro">
          <div className="vol-section-label">Be part of the change</div>
          <h2>Good things happen when we show up.</h2>
          <p>
            Whether you have an hour to spare or want to help regularly, there is a place for you in our mission to waste less and share more.
          </p>

          <div className="vol-role-list">
            <article className="vol-role">
              <div className="vol-role-icon">🥗</div>
              <div>
                <h3>Food collection</h3>
                <p>Coordinate surplus food pickups from local donors.</p>
              </div>
            </article>
            <article className="vol-role">
              <div className="vol-role-icon">🚲</div>
              <div>
                <h3>Meal delivery</h3>
                <p>Help coordinate and deliver fresh food to beneficiaries.</p>
              </div>
            </article>
            <article className="vol-role">
              <div className="vol-role-icon">🤝</div>
              <div>
                <h3>Community outreach</h3>
                <p>Connect shelters, community kitchens, and partners.</p>
              </div>
            </article>
            <article className="vol-role">
              <div className="vol-role-icon">🌿</div>
              <div>
                <h3>Quality check</h3>
                <p>Inspect packaging, hygiene and safe temperature handling.</p>
              </div>
            </article>
          </div>

          <div className="vol-quote">
            “Alone we can do so little; together we can do so much.”
          </div>
        </section>

        <section className="vol-form-card">
          <div className="vol-section-label">Volunteer registration</div>
          <h2>Let's get you started.</h2>
          <p className="vol-form-subtitle">Complete your details and verify your mobile number with real-time OTP.</p>

          {submittedSuccess ? (
            <div className="vol-success-box" style={{ padding: '2rem', textAlign: 'center', background: '#ecfdf5', borderRadius: '12px', border: '1px solid #10b981' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
              <h3 style={{ color: '#065f46', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Welcome to the ShareBite Team!</h3>
              <p style={{ color: '#047857', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                Thank you, <strong>{formData.name}</strong>. Your volunteer registration has been saved to the database. We have verified your mobile number (<strong>{verifiedPhone}</strong>). Our coordination team will reach out with nearby food rescue missions!
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <Link to="/find-food" className="vol-button primary" style={{ textDecoration: 'none' }}>
                  Explore Food Missions →
                </Link>
                <button
                  type="button"
                  className="vol-button secondary"
                  onClick={() => {
                    setSubmittedSuccess(false)
                    setFormData({
                      name: '',
                      email: '',
                      phone: '',
                      location: '',
                      role: '',
                      availability: '',
                      reason: '',
                      consent: false,
                    })
                    resetVerification()
                    clearStatus()
                  }}
                >
                  Register Another Volunteer
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="vol-field">
                <label htmlFor="name">Full name *</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your full name"
                  autoComplete="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="vol-field">
                <label htmlFor="email">Email address *</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="vol-field">
                <label htmlFor="phone">Mobile number *</label>
                <div className="vol-phone-row">
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+91 9876543210"
                    autoComplete="tel"
                    required
                    value={formData.phone}
                    onChange={handlePhoneChange}
                  />
                  <button
                    className="vol-button primary"
                    type="button"
                    disabled={isSendingOtp || countdown > 0 || isVerified}
                    onClick={handleSendMobileOtp}
                  >
                    {isSendingOtp
                      ? 'Sending SMS...'
                      : countdown > 0
                      ? `Resend in ${countdown}s`
                      : isVerified
                      ? '✓ Verified'
                      : 'Send Mobile OTP'}
                  </button>
                </div>
                <span className="vol-hint">
                  Enter an Indian 10-digit number or international format such as +919876543210.
                </span>
                <div id="recaptcha-container"></div>
              </div>

              <section className="vol-otp-panel" aria-label="Mobile phone verification">
                <h3>📱 Real-Time Mobile OTP Verification</h3>
                <p>Verify your phone number with a 6-digit one-time code sent directly to your device.</p>

                {showOtpField && !isVerified && (
                  <div className="vol-field" style={{ marginTop: '1rem' }}>
                    <label htmlFor="otp">Enter the six-digit code received on mobile *</label>
                    <input
                      id="otp"
                      className="vol-otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="••••••"
                      value={enteredOtp}
                      onChange={handleOtpInput}
                    />
                    {devOtp && (
                      <div style={{
                        marginTop: '0.6rem',
                        padding: '0.75rem 1rem',
                        background: '#fffbeb',
                        border: '1px solid #f59e0b',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        color: '#92400e',
                      }}>
                        ⚡ <strong>Dev Mode</strong> — SMS provider offline. Your OTP is{' '}
                        <strong style={{ fontSize: '1.1rem', letterSpacing: '3px', color: '#b45309' }}>
                          {devOtp}
                        </strong>{' '}
                        (auto-filled above).
                      </div>
                    )}
                    <div className="vol-otp-actions">
                      <button
                        className="vol-button secondary full"
                        type="button"
                        disabled={isVerifyingOtp || enteredOtp.length !== 6}
                        onClick={handleVerifyOtp}
                      >
                        {isVerifyingOtp ? 'Verifying...' : 'Verify OTP Code'}
                      </button>
                      <button
                        className="vol-button secondary full"
                        type="button"
                        disabled={isSendingOtp || countdown > 0}
                        onClick={handleSendMobileOtp}
                      >
                        {countdown > 0 ? `Resend code (${countdown}s)` : 'Request New OTP'}
                      </button>
                    </div>
                  </div>
                )}

                {isVerified && (
                  <div className="vol-verified-badge" style={{ background: '#d1fae5', color: '#065f46', border: '1px solid #10b981' }}>
                    ✓ Phone number {verifiedPhone} verified successfully!
                  </div>
                )}

                {status.message && (
                  <div className={`vol-status ${status.type}`} role="status" aria-live="polite">
                    {status.message}
                  </div>
                )}
              </section>

              <div className="vol-field">
                <label htmlFor="location">Your city / area *</label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  placeholder="e.g. Katpadi, Vellore"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>

              <div className="vol-field">
                <label htmlFor="role">How would you like to help? *</label>
                <select
                  id="role"
                  name="role"
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <option value="">Choose a volunteer role</option>
                  <option value="Food Pickup & Delivery">Food Pickup & Delivery</option>
                  <option value="Community Kitchen Helper">Community Kitchen Helper</option>
                  <option value="Quality Check & Packaging">Quality Check & Packaging</option>
                  <option value="Event Coordinator">Event Coordinator</option>
                  <option value="General Volunteer">General Volunteer</option>
                </select>
              </div>

              <div className="vol-field">
                <label htmlFor="availability">Your availability *</label>
                <select
                  id="availability"
                  name="availability"
                  required
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                >
                  <option value="">Select availability</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="Weekends">Weekends</option>
                  <option value="Evenings">Evenings</option>
                  <option value="Flexible / On-call">Flexible / On-call</option>
                  <option value="Full-time volunteer">Full-time volunteer</option>
                </select>
              </div>

              <div className="vol-field">
                <label htmlFor="reason">Why would you like to volunteer? (optional)</label>
                <textarea
                  id="reason"
                  name="reason"
                  placeholder="Tell us a little about your motivation or past volunteer experience..."
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>

              <label className="vol-consent">
                <input
                  id="consent"
                  type="checkbox"
                  required
                  checked={formData.consent}
                  onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                />
                <span>I agree to be contacted by SHAREBITE regarding community food rescue activities.</span>
              </label>

              <button
                className="vol-button primary full"
                type="submit"
                disabled={!isVerified || isSubmitting}
              >
                {isSubmitting
                  ? 'Submitting Application...'
                  : isVerified
                  ? 'Submit Volunteer Application'
                  : 'Verify Phone Number to Continue'}
              </button>

              <p className="vol-privacy-note">
                🔒 Your phone number is verified via real-time mobile OTP and securely stored in the ShareBite platform.
              </p>
            </form>
          )}
        </section>
      </main>

      <footer className="vol-footer">
        <strong>SHAREBITE</strong>
        <p>Waste less. Share more. Feed hope. 🌱</p>
      </footer>
    </div>
  )
}
