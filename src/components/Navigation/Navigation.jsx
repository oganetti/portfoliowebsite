// components/Navigation/Navigation.jsx
import { Link, useLocation } from 'react-router-dom';
import './Navigation.css';

const Navigation = () => {
  const location = useLocation();

  return (
    <nav className="navigation">
      <div className="nav-brand">
       
      </div>
      
      <div className="nav-links">
        <Link 
          to="/" 
          className={location.pathname === '/' ? 'active' : ''}
        >
          home
        </Link>
        <Link
          to="/contact"
          className={location.pathname === '/contact' ? 'active' : ''}
        >
          contact
        </Link>
        <Link
          to="/cekilis"
          className={location.pathname.startsWith('/cekilis') ? 'active' : ''}
        >
          çekiliş
        </Link>
      </div>
    </nav>
  );
};

export default Navigation;