import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { USE_MOCK } from '../api/client.js';
import Footer from './Footer.jsx';
import Header, { PromoBar } from './Header.jsx';

/** Page frame. `promo` shows the ₹99 bar for visitors who haven't booked yet. */
export default function Layout({ promo = false }) {
  return (
    <div className="app">
      {promo && <PromoBar />}
      <Header />
      <main><Outlet /></main>
      <Footer />
    </div>
  );
}

export function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    // Home sections load data, so wait for the page to settle before jumping.
    const timer = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 60);
    return () => clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}

/** Makes it obvious when the site is running without a real backend. */
export function DemoBadge() {
  const [open, setOpen] = useState(true);
  if (!USE_MOCK || !open) return null;
  return (
    <aside className="demo-badge" aria-label="Sample mode">
      <span><strong>Sample mode.</strong> No real bookings or payments. Log in with priya@example.com and any password.</span>
      <button aria-label="Hide this message" onClick={() => setOpen(false)}>✕</button>
    </aside>
  );
}
