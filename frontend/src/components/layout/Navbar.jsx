import React from 'react';
import Icon from '../common/Icon.jsx';
import GlobalSearch from './GlobalSearch.jsx';
import NotificationsMenu from './NotificationsMenu.jsx';
import UserProfileMenu from './UserProfileMenu.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

export default function Navbar({ onToggleSidebar, onToggleCollapse }) {
  return (
    <header className="navbar">
      <button
        type="button"
        className="navbar-hamburger"
        aria-label="Open menu"
        onClick={onToggleSidebar}
      >
        <Icon name="menu" size={22} />
      </button>

      <button
        type="button"
        className="navbar-collapse"
        aria-label="Toggle sidebar"
        onClick={onToggleCollapse}
      >
        <Icon name="menu" size={20} />
      </button>

      <div className="navbar-title">Smart Business</div>

      <GlobalSearch />

      <div className="navbar-spacer" />

      <LanguageSwitcher />
      <ThemeToggle />
      <NotificationsMenu />
      <UserProfileMenu />
    </header>
  );
}
