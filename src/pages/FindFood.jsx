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
    fetchListings() // Refresh updated quantities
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
    <>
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
            <button type="submit" className="ff-search-btn">
              Search Food
            </button>
          </form>
        </div>
      </section>

      {/* CATEGORY BAR */}
      <section className="ff-cat-bar" aria-label="Food categories">
        <div className="ff-cat-scroll">
          {filters.map((f) => (
            <button
              key={f.category}
              type="button"
              className={`ff-cat-pill ${
                activeCategory === f.category ? 'active' : ''
              }`}
              onClick={() => setActiveCategory(f.category)}
            >
              <span className="ff-cat-sym" aria-hidden="true">
                {f.symbol}
              </span>
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* LISTINGS SECTION */}
      <main className="ff-content" id="availableFood">
        <div className="ff-toolbar">
          <div className="ff-count">
            {isLoading ? (
              <span>Checking fresh food listings...</span>
            ) : (
              <>
                Showing <strong>{filtered.length}</strong> available food {filtered.length === 1 ? 'item' : 'items'}
              </>
            )}
          </div>
          <div className="ff-sort">
            <label htmlFor="ffSortSelect">Sort by</label>
            <select
              id="ffSortSelect"
              className="ff-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="default">Recently Added</option>
              <option value="quantity">Largest Quantity</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🥗</div>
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
                className="ff-btn primary"
                onClick={() => {
                  setSearchQuery('')
                  setActiveCategory('All')
                }}
              >
                Clear all filters
              </button>
              <Link to="/donate-food" className="ff-btn secondary" style={{ textDecoration: 'none' }}>
                + Donate Surplus Food
              </Link>
            </div>
          </div>
        ) : (
          <div className="ff-grid">
            {filtered.map((item) => {
              const remaining = item.remainingQuantity !== undefined ? item.remainingQuantity : item.quantity
              const emoji = categoryEmojis[item.category] || '🍲'
              const imageUrl = item.images && item.images[0] ? item.images[0].url : null
              const city = item.pickupLocation?.city || 'Vellore'
              const address = item.pickupLocation?.address || 'Community Center'
              const donorName = item.donor?.name || item.donor?.organization || 'Community Donor'

              return (
                <article key={item._id || item.id} className="ff-card">
                  <div className="ff-card-media" style={{ height: '180px', overflow: 'hidden', position: 'relative', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.title || item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: '4rem' }}>{emoji}</span>
                    )}
                    <span
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        backdropFilter: 'blur(4px)',
                      }}
                    >
                      {item.category}
                    </span>
                  </div>

                  <div className="ff-card-body">
                    <h3 className="ff-card-title">{item.title || item.name}</h3>
                    <p className="ff-card-desc">{item.description}</p>

                    <div className="ff-card-meta">
                      <div className="ff-meta-row">
                        <span>📍 Location</span>
                        <strong>{city} ({address})</strong>
                      </div>
                      <div className="ff-meta-row">
                        <span>🤝 Donor</span>
                        <strong>{donorName}</strong>
                      </div>
                      <div className="ff-meta-row">
                        <span>📦 Available</span>
                        <strong style={{ color: remaining > 0 ? '#059669' : '#dc2626' }}>
                          {remaining} {item.unit || 'portions'} left
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="ff-card-btn"
                      disabled={remaining <= 0}
                      onClick={() => openModal(item)}
                    >
                      {remaining > 0 ? 'Claim / Reserve Portion →' : 'All Claimed'}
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
          className="ff-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ffModalTitle"
          onClick={closeModal}
        >
          <div
            className="ff-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ff-modal-head">
              <div>
                <span className="ff-modal-eyebrow">FOOD RESERVATION</span>
                <h2 id="ffModalTitle">{selectedItem.title || selectedItem.name}</h2>
              </div>
              <button
                type="button"
                className="ff-modal-close"
                aria-label="Close dialog"
                onClick={closeModal}
              >
                ✕
              </button>
            </div>

            {claimSuccessData ? (
              <div style={{ padding: '1.5rem', background: '#ecfdf5', borderRadius: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</div>
                <h3 style={{ color: '#065f46', marginBottom: '0.5rem' }}>Reservation Confirmed!</h3>
                <p style={{ color: '#047857', marginBottom: '1rem', lineHeight: '1.5' }}>
                  Your food reservation has been created in the database.
                </p>
                <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', textAlign: 'left', marginBottom: '1.5rem', border: '1px solid #a7f3d0' }}>
                  <p><strong>Claim ID:</strong> {claimSuccessData._id}</p>
                  <p><strong>Pickup Location:</strong> {selectedItem.pickupLocation?.address}, {selectedItem.pickupLocation?.city}</p>
                  <p><strong>Quantity:</strong> {servings} portions</p>
                  <p><strong>Status:</strong> {claimSuccessData.status || 'reserved'}</p>
                </div>
                <button
                  type="button"
                  className="ff-btn primary"
                  style={{ width: '100%' }}
                  onClick={closeModal}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="ff-modal-form">
                <div className="ff-modal-summary">
                  <span>Donor: {selectedItem.donor?.name || 'Community Donor'}</span>
                  <span>•</span>
                  <span>Available: {selectedItem.remainingQuantity || selectedItem.quantity} {selectedItem.unit || 'portions'}</span>
                </div>

                <div className="ff-field">
                  <label htmlFor="ffName">Your Name *</label>
                  <input
                    id="ffName"
                    type="text"
                    required
                    placeholder="e.g. Ronald Gabriel"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>

                <div className="ff-field">
                  <label htmlFor="ffPhone">Your Mobile Number *</label>
                  <input
                    id="ffPhone"
                    type="tel"
                    required
                    placeholder="e.g. +91 9876543210"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                  />
                  <small style={{ color: '#6b7280', marginTop: '4px' }}>
                    Used by donor to coordinate your pickup.
                  </small>
                </div>

                <div className="ff-field">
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
                </div>

                <div className="ff-field">
                  <label htmlFor="ffNote">Pickup Note (optional)</label>
                  <textarea
                    id="ffNote"
                    rows="2"
                    placeholder="e.g. Arriving around 2 PM by two-wheeler"
                    value={pickupNote}
                    onChange={(e) => setPickupNote(e.target.value)}
                  />
                </div>

                {formMessage.text && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: formMessage.type === 'error' ? '#fee2e2' : '#ecfdf5',
                      color: formMessage.type === 'error' ? '#991b1b' : '#065f46',
                      fontSize: '14px',
                    }}
                  >
                    {formMessage.text}
                  </div>
                )}

                <div className="ff-modal-actions">
                  <button
                    type="button"
                    className="ff-btn secondary"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="ff-btn primary"
                    disabled={isClaiming}
                  >
                    {isClaiming ? 'Reserving...' : 'Confirm Food Reservation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="ff-footer">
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
    </>
  )
}
