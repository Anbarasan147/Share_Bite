import { useState, useCallback, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getFoodListings, claimFood } from '../services/api'
import '../styles/findfood.css'

const categoryEmojis = {
  Meals: '🍱',
  Rice: '🍛',
  Produce: '🍌',
  Bakery: '🥖',
  Snacks: '🥪',
  Dairy: '🥛',
  Beverages: '🥤',
  Other: '🥘',
}

const filters = [
  { category: 'All', symbol: '✳', label: 'All food' },
  { category: 'Meals', symbol: '🍱', label: 'Meals' },
  { category: 'Rice', symbol: '🍚', label: 'Rice & Biryani' },
  { category: 'Snacks', symbol: '🥪', label: 'Snacks' },
  { category: 'Produce', symbol: '🍎', label: 'Fresh produce' },
  { category: 'Bakery', symbol: '🥖', label: 'Bakery' },
]

export default function FindFood() {
  const [foodItems, setFoodItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [sortBy, setSortBy] = useState('default')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [formMessage, setFormMessage] = useState({ text: '', type: '' })
  const [recipientName, setRecipientName] = useState('')
  const [recipientPhone, setRecipientPhone] = useState('')
  const [servings, setServings] = useState('1')
  const [pickupNote, setPickupNote] = useState('')
  const [isClaiming, setIsClaiming] = useState(false)
  const [claimSuccessData, setClaimSuccessData] = useState(null)

  // Ensure scroll lock is always restored on mount / unmount
  useEffect(() => {
    document.body.style.overflow = ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  // Fetch food listings from backend
  const fetchListings = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await getFoodListings({
        search: searchQuery,
        category: activeCategory !== 'All' ? activeCategory : undefined,
      })
      if (res && res.data && Array.isArray(res.data.listings)) {
        setFoodItems(res.data.listings)
      } else {
        setFoodItems([])
      }
    } catch (err) {
      console.error('Failed to load listings from backend:', err)
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery, activeCategory])

  useEffect(() => {
    fetchListings()
  }, [fetchListings])

  const filtered = useMemo(() => {
    let items = [...foodItems]
    if (sortBy === 'quantity') {
      items.sort((a, b) => (b.remainingQuantity || b.quantity) - (a.remainingQuantity || a.quantity))
    }
    return items
  }, [foodItems, sortBy])

  const handleSearch = useCallback(
    (e) => {
      e.preventDefault()
      fetchListings()
      document
        .getElementById('availableFood')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    [fetchListings]
  )

  const openModal = useCallback((item) => {
    setSelectedItem(item)
    setFormMessage({ text: '', type: '' })
    setRecipientName('')
    setRecipientPhone('')
    setServings('1')
    setPickupNote('')
    setClaimSuccessData(null)
    setModalOpen(true)
    document.body.style.overflow = 'hidden'
  }, [])

  const closeModal = useCallback(() => {
    setModalOpen(false)
    document.body.style.overflow = ''
    fetchListings()
  }, [fetchListings])

  const handleRequestSubmit = async (e) => {
    e.preventDefault()
    if (!selectedItem) return

    setIsClaiming(true)
    setFormMessage({ text: '', type: '' })

    try {
      const res = await claimFood({
        foodListingId: selectedItem._id,
        quantity: Math.max(1, parseInt(servings, 10)),
        notes: `${pickupNote.trim()} | Contact: ${recipientName.trim()} (${recipientPhone.trim()})`,
      })

      setClaimSuccessData(res.data?.claim || {})
      setFormMessage({
        text: 'Food reserved successfully in the database!',
        type: 'success',
      })
      fetchListings()
    } catch (err) {
      setFormMessage({
        text: err.message || 'Failed to claim food. Please try again.',
        type: 'error',
      })
    } finally {
      setIsClaiming(false)
    }
  }

  return (
    <div className="ff-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* NAV */}
      <nav className="ff-nav">
        <Link className="ff-brand" to="/" aria-label="SHAREBITE home">
          <span className="ff-brand-mark">✳</span>
          <span className="ff-logo">
            SHARE<span>BITE</span>
          </span>
        </Link>
        <div className="ff-nav-right">
          <span className="ff-nav-note">A little food. A lot of hope.</span>
          <Link className="ff-back" to="/">
            ← Home
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="ff-hero">
        <div className="ff-hero-inner">
          <div className="ff-eyebrow">GOOD FOOD. SHARED WITH LOVE.</div>
          <h1>
            Find food.<br />
            Find <em>hope.</em>
          </h1>
          <p className="ff-hero-copy">
            Every meal deserves a purpose. Discover food shared live by community
            donors, local kitchens, and partners — and help turn surplus into something
            meaningful.
          </p>
          <form className="ff-search-area" onSubmit={handleSearch}>
            <span className="ff-search-icon" aria-hidden="true">
              🔍
            </span>
            <input
              type="search"
              className="ff-search-input"
              placeholder="Search by food name, dish, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search food listings"
            />
            <button type="submit" className="ff-primary-btn">
              Search Food
            </button>
          </form>
          <div className="ff-hero-bottom">
            <span>Live Community Food Rescue</span>
            <span className="ff-hero-dot" aria-hidden="true">•</span>
            <strong>Zero Waste Mission</strong>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT AREA */}
      <main className="ff-main" id="availableFood" style={{ flex: 1 }}>
        <div className="ff-intro-row">
          <div>
            <div className="ff-section-eyebrow">FRESH DONATIONS</div>
            <h2>Available Food Near You</h2>
            <p className="ff-section-subtitle">
              Browse current listings and reserve a portion directly before pickup.
            </p>
          </div>
          <div className="ff-sort-wrap">
            <label htmlFor="ffSortSelect">Sort by:</label>
            <select
              id="ffSortSelect"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="default">Recently Added</option>
              <option value="quantity">Largest Quantity</option>
            </select>
          </div>
        </div>

        {/* FILTERS */}
        <div className="ff-filter-bar" aria-label="Food categories">
          {filters.map((f) => (
            <button
              key={f.category}
              type="button"
              className={`ff-filter ${activeCategory === f.category ? 'active' : ''}`}
              onClick={() => setActiveCategory(f.category)}
            >
              <span className="ff-filter-symbol" aria-hidden="true">
                {f.symbol}
              </span>
              <span>{f.label}</span>
            </button>
          ))}
        </div>

        {/* LISTING META */}
        <div className="ff-listing-meta">
          <div>
            Showing <strong>{filtered.length}</strong> available food {filtered.length === 1 ? 'item' : 'items'}
          </div>
          <div>
            <Link to="/donate-food" style={{ color: '#246b45', fontWeight: 600 }}>
              + Donate Surplus Food
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🥗</div>
            <p>Loading real-time food listings from database...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="ff-empty">
            <span className="ff-empty-icon" aria-hidden="true">
              🍲
            </span>
            <h3>No food items found</h3>
            <p>
              There are no available listings matching "{searchQuery}" under {activeCategory}. Check back shortly or share surplus food!
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="ff-request-btn"
                style={{ width: 'auto', padding: '12px 24px' }}
                onClick={() => {
                  setSearchQuery('')
                  setActiveCategory('All')
                }}
              >
                Clear all filters
              </button>
            </div>
          </div>
        ) : (
          <div className="ff-food-grid">
            {filtered.map((item) => {
              const remaining = item.remainingQuantity !== undefined ? item.remainingQuantity : item.quantity
              const emoji = categoryEmojis[item.category] || '🍲'
              const imageUrl = item.images && item.images[0] ? item.images[0].url : null
              const city = item.pickupLocation?.city || 'Vellore'
              const address = item.pickupLocation?.address || 'Community Center'
              const donorName = item.donor?.name || item.donor?.organization || 'Community Donor'

              return (
                <article key={item._id || item.id} className="ff-food-card">
                  <div className="ff-food-image">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.title || item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span className="ff-food-emoji">{emoji}</span>
                    )}
                    <span className="ff-available-pill">
                      {remaining > 0 ? `${remaining} ${item.unit || 'portions'} left` : 'All claimed'}
                    </span>
                  </div>

                  <div className="ff-food-content">
                    <div className="ff-card-topline">
                      <span className="ff-tag">{item.category}</span>
                      <span className="ff-demo-label">{city}</span>
                    </div>

                    <h3>{item.title || item.name}</h3>
                    <p className="ff-description">{item.description}</p>

                    <div className="ff-details">
                      <div className="ff-detail-row">
                        <span className="ff-detail-icon">📍</span>
                        <span>Location: <strong>{address}, {city}</strong></span>
                      </div>
                      <div className="ff-detail-row">
                        <span className="ff-detail-icon">🤝</span>
                        <span>Donor: <strong>{donorName}</strong></span>
                      </div>
                      <div className="ff-detail-row">
                        <span className="ff-detail-icon">📦</span>
                        <span>Available: <strong style={{ color: remaining > 0 ? '#1f6b45' : '#dc2626' }}>{remaining} {item.unit || 'portions'}</strong></span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="ff-request-btn"
                      disabled={remaining <= 0}
                      onClick={() => openModal(item)}
                    >
                      {remaining > 0 ? (
                        <>Claim / Reserve Portion <span>→</span></>
                      ) : (
                        'All Claimed'
                      )}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      {/* CLAIM FOOD MODAL */}
      {modalOpen && selectedItem && (
        <div
          className="ff-modal"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="ff-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ff-modal-heading">
              <div>
                <div className="ff-modal-kicker">FOOD RESERVATION</div>
                <h2>{selectedItem.title || selectedItem.name}</h2>
              </div>
              <button
                type="button"
                className="ff-close-modal"
                aria-label="Close dialog"
                onClick={closeModal}
              >
                ✕
              </button>
            </div>

            {claimSuccessData ? (
              <div style={{ padding: '1rem 0', textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</div>
                <h3 style={{ color: '#153b2b', marginBottom: '0.5rem' }}>Reservation Confirmed!</h3>
                <p style={{ color: '#4b5563', marginBottom: '1rem', fontSize: '13px', lineHeight: '1.6' }}>
                  Your food reservation is saved in the database.
                </p>
                <div style={{ background: '#eaf1e5', padding: '1rem', borderRadius: '12px', textAlign: 'left', marginBottom: '1.5rem', color: '#153b2b', fontSize: '13px' }}>
                  <p><strong>Claim ID:</strong> {claimSuccessData._id}</p>
                  <p><strong>Pickup Location:</strong> {selectedItem.pickupLocation?.address}, {selectedItem.pickupLocation?.city}</p>
                  <p><strong>Quantity Reserved:</strong> {servings} portions</p>
                  <p><strong>Status:</strong> {claimSuccessData.status || 'reserved'}</p>
                </div>
                <button
                  type="button"
                  className="ff-submit-request"
                  style={{ width: '100%' }}
                  onClick={closeModal}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit}>
                <div className="ff-selected-food">
                  {selectedItem.title || selectedItem.name} • {selectedItem.remainingQuantity || selectedItem.quantity} {selectedItem.unit || 'portions'} left
                </div>

                <label htmlFor="ffName">Your Name *</label>
                <input
                  id="ffName"
                  type="text"
                  required
                  placeholder="e.g. Ronald Gabriel"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />

                <label htmlFor="ffPhone">Your Mobile Number *</label>
                <input
                  id="ffPhone"
                  type="tel"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                />

                <label htmlFor="ffServings">Number of Portions *</label>
                <input
                  id="ffServings"
                  type="number"
                  min="1"
                  max={selectedItem.remainingQuantity || selectedItem.quantity || 10}
                  required
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                />

                <label htmlFor="ffNote">Pickup Note (optional)</label>
                <input
                  id="ffNote"
                  type="text"
                  placeholder="e.g. Arriving around 12:30 PM"
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                />

                {formMessage.text && (
                  <div
                    className="ff-form-message"
                    style={{
                      color: formMessage.type === 'error' ? '#dc2626' : '#246b45',
                    }}
                  >
                    {formMessage.text}
                  </div>
                )}

                <div className="ff-modal-actions">
                  <button
                    type="button"
                    className="ff-cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="ff-submit-request"
                    disabled={isClaiming}
                  >
                    {isClaiming ? 'Reserving...' : 'Confirm Reservation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="ff-footer" style={{ marginTop: 'auto' }}>
        <div className="ff-footer-top">
          <span className="ff-footer-logo">
            SHARE<span>BITE</span>
          </span>
          <p className="ff-footer-tagline">
            Connecting surplus food with community need. 
          </p>
        </div>
        <div className="ff-footer-bottom">
          <span>&copy; {new Date().getFullYear()} SHAREBITE Platform. Built with purpose.</span>
        </div>
      </footer>
    </div>
  )
}
