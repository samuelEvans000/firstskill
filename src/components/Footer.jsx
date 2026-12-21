import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { site } from '../config/site.js';
import { Logo } from './Header.jsx';

export function PolicyLink({ policy }) {
  const { label, href } = site.policies[policy];
  return href ? <a href={href} target="_blank" rel="noreferrer">{label}</a> : label;
}

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="auto-grid" style={{ '--min': '200px', '--gap': '32px' }}>
          <div className="footer__col">
            <Logo />
            <p style={{ lineHeight: 1.6 }}>Psychological care for children, teenagers and young adults aged 10–25 — with parents as partners at every step.</p>
          </div>
          <div className="footer__col">
            <p className="footer__heading">Explore</p>
            <Link to="/programs">Programs &amp; packages</Link>
            <Link to="/psychologists">Our psychologists</Link>
            <Link to="/#promise">Our promise</Link>
          </div>
          <div className="footer__col">
            <p className="footer__heading">For parents</p>
            <Link to="/book">Book first session · ₹{site.firstSessionPrice}</Link>
            <Link to="/#faq">Questions parents ask</Link>
            {user ? <Link to="/account">My account</Link> : <Link to="/login?mode=login">Parent login</Link>}
          </div>
          <div className="footer__col">
            <p className="footer__heading">Visit or call</p>
            <span>{site.address}</span>
            <span>{site.phone} · {site.whatsapp}</span>
            <span>{site.email}</span>
            <span>{site.hours}</span>
          </div>
        </div>
        <div className="footer__emergency">
          If a child is in immediate danger, call <a href="tel:112">112</a>. Childline: <a href="tel:1098">1098</a> · Tele-MANAS (24×7): <a href="tel:14416">14416</a>. first skill is not an emergency service.
        </div>
        <div className="footer__legal">
          <span>© {new Date().getFullYear()} first skill · All rights reserved</span>
          <span><PolicyLink policy="privacy" /> · <PolicyLink policy="terms" /> · <PolicyLink policy="refunds" /></span>
        </div>
      </div>
    </footer>
  );
}
