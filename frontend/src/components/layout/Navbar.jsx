import React from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import GlobalSearch from './GlobalSearch.jsx';
import NotificationsMenu from './NotificationsMenu.jsx';
import UserProfileMenu from './UserProfileMenu.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

export default function Navbar({ onToggleSidebar, onToggleCollapse }) {
  const { t } = useTranslation();

  return (
    <header className="navbar">
      <button
        type="button"
        className="navbar-hamburger"
        aria-label={t('nav.openMenu')}
        onClick={onToggleSidebar}
      >
        <Icon name="menu" size={22} />
      </button>

      <button
        type="button"
        className="navbar-collapse"
        aria-label={t('nav.expandSidebar')}
        onClick={onToggleCollapse}
      >
        <Icon name="menu" size={20} />
      </button>

      <div className="navbar-title">{t('nav.brand')}</div>

      <GlobalSearch />

      <div className="navbar-spacer" />

      <LanguageSwitcher />
      <ThemeToggle />
      <NotificationsMenu />
      <UserProfileMenu />
    </header>
  );
}
