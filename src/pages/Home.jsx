import { Link } from 'react-router-dom'
import '../styles/home.css'

const steps = [
  { number: '01', title: 'Donate', desc: 'List your surplus food.' },
  { number: '02', title: 'Verify', desc: 'Food details are checked.' },
  { number: '03', title: 'Match', desc: 'Connect with nearby need.' },
  { number: '04', title: 'Deliver', desc: 'Volunteers help move the food.' },
  { number: '05', title: 'Confirm', desc: 'Complete the food rescue.' },
]

const stats = [
  { value: '0', label: 'Meals Rescued' },
  { value: '0 kg', label: 'Food Saved' },
  { value: '0', label: 'People Helped' },
]

const cards = [
  {
    icon: '🍱',
    title: 'Donate Food',
    desc: 'Have extra food? List it on SHAREBITE and help make sure good food reaches someone who needs it.',
    to: '/donate-food',
  },
  {
    icon: '📍',
    title: 'Find Food',
    desc: 'Discover available food nearby through location-based food rescue and sharing.',
    to: '/find-food',
  },
  {
    icon: '🤝',
    title: 'Volunteer',
    desc: 'Help collect and deliver surplus food, connect communities and create real-world impact.',
    to: '/volunteer',
  },
]

export default function Home() {
  return (
    <>
      {/* NAVIGATION */}
      <nav className="home-nav">
        <div className="logo">
          SHARE<span>BITE</span>
        </div>
        <ul className="home-nav-links">
          <li><a href="#mission">Mission</a></li>
          <li><a href="#how">How It Works</a></li>
          <li><a href="#impact">Impact</a></li>
          <li><a href="#founders">Founders</a></li>
          <li><Link to="/contact-us">Contact</Link></li>
        </ul>
        <Link to="/contact-us" className="nav-btn">
          Join SHAREBITE
        </Link>
        {/* Mobile menu button */}
        <button
          className="mobile-menu-btn"
          aria-label="Open navigation menu"
          onClick={() => {
            document.querySelector('.home-nav-links').classList.toggle('open')
          }}
        >
          ☰
        </button>
      </nav>

      {/* HERO */}
      <header className="home-hero">
        <div className="hero-content">
          <div className="eyebrow">FOOD • PEOPLE • HOPE</div>
          <h1>
            SHARE<span>BITE</span>
          </h1>
          <p>
            A simple idea with a powerful purpose — connecting surplus food with
            people who need it, while helping communities waste less.
          </p>
          <div className="motive">"Waste less. Share more. Feed hope."</div>
          <div className="hero-buttons">
            <a href="#mission" className="primary-btn">
              Our Mission
            </a>
            <a href="#founders" className="secondary-btn">
              Meet the Founders
            </a>
          </div>
        </div>
      </header>

      {/* MISSION */}
      <section className="mission" id="mission">
        <h2>
          Food should feed people,<br />not become waste.
        </h2>
        <p>
          SHAREBITE is built to create a bridge between people who have surplus
          food and people who need it. Through donors, volunteers, restaurants,
          hotels, events and communities, we aim to turn excess food into
          meaningful help.
        </p>
        <div className="mission-motive">Waste less. Share more. Feed hope.</div>
      </section>

      {/* WHAT WE DO */}
      <section>
        <div className="section-title">
          <small>What we do</small>
          <h2>
            One platform.<br />Three ways to make a difference.
          </h2>
          <p>
            SHAREBITE brings together donors, people in need and volunteers
            through one simple platform.
          </p>
        </div>

        <div className="cards">
          {cards.map((card) => (
            <Link to={card.to} className="card" key={card.title}>
              <div className="card-icon">{card.icon}</div>
              <h3>{card.title}</h3>
              <p>{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how">
        <div className="section-title">
          <small>Simple process</small>
          <h2>From surplus to someone who needs it.</h2>
          <p>
            A simple five-step journey designed around food rescue and community
            support.
          </p>
        </div>

        <div className="steps">
          {steps.map((step) => (
            <div className="step" key={step.number}>
              <div className="step-number">{step.number}</div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* IMPACT */}
      <section className="impact" id="impact">
        <div className="section-title">
          <small>Our vision</small>
          <h2>Every meal matters.</h2>
          <p>
            SHAREBITE aims to measure real-world impact instead of simply
            counting downloads.
          </p>
        </div>

        <div className="stats">
          {stats.map((stat) => (
            <div className="stat" key={stat.label}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FOUNDERS */}
      <section className="founders" id="founders">
        <div className="section-title">
          <small>The people behind SHAREBITE</small>
          <h2>
            Built with purpose.<br />Driven by people.
          </h2>
          <p>
            Two founders working towards one simple idea: making surplus food
            useful again.
          </p>
        </div>

        <div className="founder-grid">
          <div className="founder-card">
            <div className="founder-avatar">RG</div>
            <h3>RONALD GABRIEL</h3>
            <div className="founder-role">Founder & CEO</div>
            <div className="founder-motive">
              "Waste less. Share more. Feed hope."
            </div>
          </div>

          <div className="founder-card">
            <div className="founder-avatar">A</div>
            <h3>ANBARASAN</h3>
            <div className="founder-role">Co-Founder</div>
            <div className="founder-motive">
              "Waste less. Share more. Feed hope."
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta">
        <h2>
          Let's feed hope,<br />not waste.
        </h2>
        <p>
          Join SHAREBITE and become part of a community that believes every good
          meal deserves a chance to reach someone who needs it.
        </p>
        <Link to="/contact-us" className="cta-button">
          Connect With Us
        </Link>
      </section>

      {/* CONTACT */}
      <section id="contact">
        <div className="section-title">
          <small>Get in touch</small>
          <h2>Let's build SHAREBITE together.</h2>
          <p>
            For partnerships, volunteering, food donations, collaborations and
            enquiries.
          </p>
        </div>

        <div className="contact-box">
          <div className="contact-item">
            <small>Email</small>
            <a href="mailto:rgabri143@gmail.com">rgabri143@gmail.com</a>
          </div>
          <div className="contact-item">
            <small>Mobile</small>
            <a href="tel:+919486976405">+91 9486976405</a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="home-footer">
        <div>
          <strong>SHAREBITE</strong>
          <p>Waste less. Share more. Feed hope.</p>
        </div>
        <p>© 2026 SHAREBITE. Built with purpose.</p>
      </footer>
    </>
  )
}
