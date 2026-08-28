import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getSettings, updateSetting, SETTING_TYPES } from '../../services/settingApi.js';

export default function Settings() {
  const { t } = useTranslation();
  const { data: settings = [], loading, error: loadError, refetch } = useAsync(() => getSettings(), []);
  const [drafts, setDrafts] = useState({});
  const [savingKey, setSavingKey] = useState(null);
  const [savedKey, setSavedKey] = useState(null);
  const [error, setError] = useState(null);

  const draftFor = (s) => (drafts[s.key] !== undefined ? drafts[s.key] : s.value);

  const update = (key) => (e) => {
    setDrafts((d) => ({ ...d, [key]: e.target.value }));
    setSavedKey(null);
  };

  const handleSave = async (setting) => {
    setError(null);
    setSavedKey(null);
    setSavingKey(setting.key);
    try {
      await updateSetting(setting.key, { value: draftFor(setting) });
      setSavedKey(setting.key);
      refetch();
    } catch (err) {
      setError(err.message || t('settings.saveError'));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={t('settings.title')}
        
        actions={<Button variant="outline" onClick={refetch}>{t('settings.refresh')}</Button>}
      />

      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}

      <Card title={t('settings.generalSettings')} description={t('settings.generalDesc')}>
        {loading ? (
          <Loading text={t('settings.loading')} />
        ) : settings.length === 0 ? (
          <EmptyState
            icon={<Icon name="settings" size={36} />}
            title={t('settings.noSettings')}
            description={t('settings.noSettingsDesc')}
          />
        ) : (
          <div className="settings-list">
            {settings.map((s) => {
              const type = SETTING_TYPES[s.key] || 'text';
              return (
                <div className="setting-row" key={s.key}>
                  <div className="setting-meta">
                    <span className="setting-label">{s.label}</span>
                    <span className="setting-key">{s.key}</span>
                  </div>
                  <div className="setting-control">
                    <Input
                      type={type}
                      value={draftFor(s)}
                      onChange={update(s.key)}
                      aria-label={s.label}
                    />
                    <Button
                      size="sm"
                      loading={savingKey === s.key}
                      onClick={() => handleSave(s)}
                      leftIcon={<Icon name="check" size={16} />}
                    >
                      {t('settings.save')}
                    </Button>
                  </div>
                  {savedKey === s.key && (
                    <span className="setting-saved">
                      <Icon name="check" size={14} /> {t('settings.saved')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
