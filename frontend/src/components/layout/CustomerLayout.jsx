import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import Icon from '../../components/common/Icon.jsx';
import ThemeToggle from '../../components/common/ThemeToggle.jsx';

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [search, setSearch] = useState('');

  const onSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/store/products?search=${encodeURIComponent(q)}` : '/store/products');
    setMenuOpen(false);
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/store', { replace: true });
  };

  return (
    <div className="store-shell">
      <a href="#store-main" className="skip-link">
        Skip to content
      </a>
      <header className="store-header">
        <button
          type="button"
          className="store-burger"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <Icon name="menu" size={22} />
        </button>

        <NavLink to="/store" className="store-logo" onClick={() => setMenuOpen(false)}>
          <span className="store-logo-mark">
            <Icon name="ai" size={22} />
          </span>
          Smart Business
        </NavLink>

        <form className="store-search" onSubmit={onSearch} role="search">
          <Icon name="search" size={18} className="store-search-icon" />
          <input
            type="search"
            className="store-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
          />
        </form>

        <nav className={`store-links ${menuOpen ? 'open' : ''}`} aria-label="Store navigation">
          <NavLink to="/store/products" onClick={() => setMenuOpen(false)}>
            Products
          </NavLink>
          <NavLink to="/store/cart" onClick={() => setMenuOpen(false)}>
            Cart
          </NavLink>
          {user && (
            <NavLink to="/store/orders" onClick={() => setMenuOpen(false)}>
              My Orders
            </NavLink>
          )}
          {user && (
            <NavLink to="/store/profile" onClick={() => setMenuOpen(false)}>
              Profile
            </NavLink>
          )}
          {!user && (
            <NavLink to="/store/login" onClick={() => setMenuOpen(false)}>
              Sign in
            </NavLink>
          )}
        </nav>

        <div className="store-actions">
          <ThemeToggle />

          <NavLink to="/store/cart" className="store-cart" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
            <Icon name="cart" size={22} />
            {count > 0 && <span className="store-cart-count">{count}</span>}
          </NavLink>

          {user ? (
            <div className="store-account">
              <button
                type="button"
                className="store-account-trigger"
                aria-haspopup="true"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
              >
                <Icon name="customers" size={20} />
                <span className="store-account-name">{user.name?.split(' ')[0] || 'Account'}</span>
              </button>
              {accountOpen && (
                <div className="store-account-menu" role="menu">
                  <NavLink to="/store/profile" role="menuitem" onClick={() => setAccountOpen(false)}>
                    Profile
                  </NavLink>
                  <NavLink to="/store/orders" role="menuitem" onClick={() => setAccountOpen(false)}>
                    My Orders
                  </NavLink>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <NavLink to="/store/login" className="store-login-btn">
              Sign in
            </NavLink>
          )}
        </div>
      </header>

      <main id="store-main" className="store-main">
        <Outlet />
      </main>

      <footer className="store-footer">
        <div className="store-footer-inner">
          <span>© {new Date().getFullYear()} Smart Business System</span>
          <span className="store-footer-tag">Powered by Smart Business</span>
        </div>
      </footer>
    </div>
  );
}
