import { Routes, Route } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import FindFood from './pages/FindFood'
import DonateFood from './pages/DonateFood'
import Volunteer from './pages/Volunteer'
import ContactUs from './pages/ContactUs'

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/find-food" element={<FindFood />} />
        <Route path="/donate-food" element={<DonateFood />} />
        <Route path="/volunteer" element={<Volunteer />} />
        <Route path="/contact-us" element={<ContactUs />} />
      </Routes>
    </>
  )
}

export default App
