import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createFoodListing } from '../services/api'
import '../styles/donatefood.css'

export default function DonateFood() {
  const navigate = useNavigate()
  const [imageSrc, setImageSrc] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [fileName, setFileName] = useState('')
  const [foodType, setFoodType] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('portions')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('Vellore')
  const [prepared, setPrepared] = useState('')
  const [storage, setStorage] = useState('')
  const [checks, setChecks] = useState({
    hygienic: false,
    allergens: false,
    accurate: false,
    notSpoiled: false,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedData, setSubmittedData] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  const fileInputRef = useRef(null)
  const resultRef = useRef(null)

  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.')
      return
    }
    setImageFile(file)
    const url = URL.createObjectURL(file)
    setImageSrc(url)
    setFileName(file.name)
  }

  const handleRemoveImage = () => {
    if (imageSrc) {
      URL.revokeObjectURL(imageSrc)
    }
    setImageSrc('')
    setImageFile(null)
    setFileName('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCheckChange = (field) => {
    setChecks((prev) => ({ ...prev, [field]: !prev[field] }))
  }

  // Map user-friendly form choices to backend categories
  const mapCategory = (val) => {
    if (val.includes('meal') || val.includes('rice')) return 'Meals'
    if (val.includes('Vegetables') || val.includes('Fruits')) return 'Produce'
    if (val.includes('bakery') || val.includes('Bread')) return 'Bakery'
    if (val.includes('Snacks')) return 'Snacks'
    if (val.includes('Dairy')) return 'Dairy'
    return 'Other'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!foodType) {
      alert('Please select a food category.')
      return
    }

    const numQty = parseInt(String(quantity).replace(/\D/g, '') || '1', 10)
    const backendCategory = mapCategory(foodType)

    setIsSubmitting(true)
    setErrorMsg('')

    try {
      let result

      // If user uploaded a physical image file, send as FormData
      if (imageFile) {
        const fd = new FormData()
        fd.append('title', description.slice(0, 50) || `${foodType} Donation`)
        fd.append('category', backendCategory)
        fd.append('quantity', numQty)
        fd.append('unit', unit)
        fd.append('description', description)
        fd.append('storageInstructions', storage || 'Keep refrigerated or consume immediately')
        if (prepared) fd.append('preparedTime', new Date(prepared).toISOString())
        fd.append('pickupLocation', JSON.stringify({
          address: address || 'Community Center',
          city: city || 'Vellore',
        }))
        fd.append('safetyConfirmation', JSON.stringify(checks))
        fd.append('images', imageFile)

        result = await createFoodListing(fd)
      } else {
        // Send as clean JSON payload
        const payload = {
          title: description.slice(0, 50) || `${foodType} Donation`,
          category: backendCategory,
          quantity: numQty,
          unit,
          description,
          storageInstructions: storage || 'Keep refrigerated or consume immediately',
          preparedTime: prepared ? new Date(prepared).toISOString() : new Date().toISOString(),
          pickupLocation: {
            address: address || 'Community Center',
            city: city || 'Vellore',
          },
          safetyConfirmation: checks,
        }

        result = await createFoodListing(payload)
      }

      setSubmittedData({
        type: foodType,
        quantity: `${numQty} ${unit}`,
        description,
        prepared: prepared || 'Recently prepared',
        storage,
        city: city || 'Vellore',
        listingId: result?.data?.listing?._id,
      })

      setTimeout(() => {
        if (resultRef.current) {
          resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      }, 100)
    } catch (err) {
      console.error('Error creating food donation:', err)
      setErrorMsg(err.message || 'Failed to submit food donation. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const scrollToForm = () => {
    const formSection = document.getElementById('donation-form')
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="donate-page">
      <header className="donate-nav">
        <Link className="brand" to="/">
          SHARE<span>BITE</span>
        </Link>
        <div className="donate-nav-links">
          <Link className="back" to="/">
            ← Back to home
          </Link>
          <button className="pill" type="button" onClick={scrollToForm}>
            Start a donation
          </button>
        </div>
      </header>

      <main className="donate-main">
        <section className="donate-hero">
          <div>
            <div className="donate-eyebrow">A little food. A lot of hope.</div>
            <h1>
              Turn your extra food<br />
              into <em>someone's hope.</em>
            </h1>
            <p>
              Share food with your community in just a few clicks. Every listing connects directly with local beneficiaries, volunteers, and food rescue partners.
            </p>
          </div>
          <div className="donate-art" aria-hidden="true">
            <div className="donate-float donate-f1">🌱 Waste less</div>
            <div className="donate-bowl">🥗</div>
            <div className="donate-float donate-f2">❤️ Share more</div>
          </div>
        </section>

        <div className="donate-layout">
          <section className="donate-panel">
            <div className="donate-head">
              <div className="donate-ico">📷</div>
              <div>
                <h2>Scan or photograph food</h2>
                <p className="donate-sub">Take a photo or upload one to showcase your donation.</p>
              </div>
            </div>

            <div className={`donate-scanner ${imageSrc ? 'has-image' : ''}`}>
              {imageSrc && (
                <img className="donate-preview show" src={imageSrc} alt="Food photo preview" />
              )}
              <div className="donate-scan-icon">🥘</div>
              <strong className="donate-scan-title">Place your food in the frame</strong>
              <p className="donate-scan-hint">Choose a clear, well-lit photo of the food.</p>
              {fileName && <p className="donate-scan-hint">{fileName}</p>}
              <input
                ref={fileInputRef}
                className="donate-hidden-file"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
              />
            </div>

            <div className="donate-actions">
              <button
                className="donate-btn primary"
                type="button"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
              >
                ◎ Open camera / upload
              </button>
              {imageSrc && (
                <button className="donate-btn secondary" type="button" onClick={handleRemoveImage}>
                  Remove photo
                </button>
              )}
            </div>

            <div className="donate-divider" />

            <div className="donate-head">
              <div className="donate-ico">🔎</div>
              <div>
                <h2>What type of food is it?</h2>
                <p className="donate-sub">Choose the closest category.</p>
              </div>
            </div>

            <div className="donate-field">
              <label htmlFor="foodType">Food category *</label>
              <select
                id="foodType"
                required
                value={foodType}
                onChange={(e) => setFoodType(e.target.value)}
              >
                <option value="">Select a food category</option>
                <option value="Cooked meal / rice">Cooked meal / rice</option>
                <option value="Vegetables">Vegetables</option>
                <option value="Fruits">Fruits</option>
                <option value="Bread / bakery">Bread / bakery</option>
                <option value="Snacks">Snacks</option>
                <option value="Packaged food">Packaged food</option>
                <option value="Groceries / uncooked ingredients">Groceries / uncooked ingredients</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </section>

          <section className="donate-panel" id="donation-form">
            <div className="donate-head">
              <div className="donate-ico">✍️</div>
              <div>
                <h2>Describe your food</h2>
                <p className="donate-sub">Help recipients understand what you're sharing.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="donate-field">
                <label htmlFor="description">Tell us about the food *</label>
                <textarea
                  id="description"
                  required
                  placeholder="Example: Freshly prepared vegetable biryani, cooked at 11 AM today. Packed in clean containers. Mild spice."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <small>Include ingredients, preparation time, portion details and any known allergens.</small>
              </div>

              <div className="donate-two">
                <div className="donate-field">
                  <label htmlFor="quantity">Quantity (number) *</label>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 10"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <div className="donate-field">
                  <label htmlFor="unit">Unit</label>
                  <select
                    id="unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="portions">portions</option>
                    <option value="meals">meals</option>
                    <option value="boxes">boxes</option>
                    <option value="packets">packets</option>
                    <option value="items">items</option>
                    <option value="kg">kg</option>
                  </select>
                </div>
              </div>

              <div className="donate-two">
                <div className="donate-field">
                  <label htmlFor="address">Pickup Address / Landmark *</label>
                  <input
                    id="address"
                    required
                    placeholder="e.g. 14 Gandhi Road, Katpadi"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className="donate-field">
                  <label htmlFor="city">City *</label>
                  <input
                    id="city"
                    required
                    placeholder="e.g. Vellore"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>

              <div className="donate-field">
                <label htmlFor="prepared">Prepared / packed at</label>
                <input
                  id="prepared"
                  type="datetime-local"
                  value={prepared}
                  onChange={(e) => setPrepared(e.target.value)}
                />
              </div>

              <div className="donate-field">
                <label htmlFor="storage">How has it been stored? *</label>
                <select
                  id="storage"
                  required
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                >
                  <option value="">Choose storage</option>
                  <option value="Covered at room temperature">Covered at room temperature</option>
                  <option value="Refrigerated">Refrigerated</option>
                  <option value="Kept hot">Kept hot</option>
                  <option value="Sealed / packaged">Sealed / packaged</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="donate-field">
                <label>Before sharing, please confirm *</label>
                <div className="donate-checks">
                  <label className="donate-check">
                    <input
                      type="checkbox"
                      required
                      checked={checks.hygienic}
                      onChange={() => handleCheckChange('hygienic')}
                    />{' '}
                    Food has been handled hygienically.
                  </label>
                  <label className="donate-check">
                    <input
                      type="checkbox"
                      required
                      checked={checks.allergens}
                      onChange={() => handleCheckChange('allergens')}
                    />{' '}
                    I have mentioned known allergens.
                  </label>
                  <label className="donate-check">
                    <input
                      type="checkbox"
                      required
                      checked={checks.accurate}
                      onChange={() => handleCheckChange('accurate')}
                    />{' '}
                    Preparation and storage details are accurate.
                  </label>
                  <label className="donate-check">
                    <input
                      type="checkbox"
                      required
                      checked={checks.notSpoiled}
                      onChange={() => handleCheckChange('notSpoiled')}
                    />{' '}
                    I will not donate food I suspect is spoiled.
                  </label>
                </div>
              </div>

              <div className="donate-notice">
                <b>Food safety matters</b>
                Do not donate food with an unusual smell, visible mould, damaged packaging or uncertain storage history. Follow applicable local food-safety guidance.
              </div>

              {errorMsg && (
                <div style={{ padding: '12px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', marginBottom: '16px' }}>
                  {errorMsg}
                </div>
              )}

              <button className="donate-btn primary submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Publishing donation to MongoDB...' : 'Publish Food Donation Live →'}
              </button>
            </form>

            {submittedData && (
              <div ref={resultRef} className="donate-result show" aria-live="polite" style={{ background: '#ecfdf5', borderColor: '#10b981' }}>
                <h3 style={{ color: '#065f46' }}>🎉 Food Donation Published Live!</h3>
                <p style={{ color: '#047857', marginBottom: '12px' }}>
                  Your donation is now saved in the database and visible to community members on the Find Food page.
                </p>
                <b>Category:</b> {submittedData.type}
                <br />
                <b>Quantity:</b> {submittedData.quantity}
                <br />
                <b>Description:</b> {submittedData.description}
                <br />
                <b>Location:</b> {submittedData.city}
                <br />
                <b>Storage:</b> {submittedData.storage}
                <br />
                <br />
                <button
                  type="button"
                  className="donate-btn primary"
                  style={{ width: '100%', marginTop: '10px' }}
                  onClick={() => navigate('/find-food')}
                >
                  View on Find Food Page ↗
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="donate-footer">
        <b>SHAREBITE</b>
        <br />
        Waste less. Share more. Feed hope. 🌱
      </footer>
    </div>
  )
}
