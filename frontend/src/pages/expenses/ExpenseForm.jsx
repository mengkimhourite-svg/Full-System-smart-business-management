import React, { useState } from 'react';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import { EXPENSE_CATEGORIES } from '../../services/expenseApi.js';
import { useTranslation } from 'react-i18next';

const CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((c) => ({
  value: c,
  label: c.charAt(0).toUpperCase() + c.slice(1),
}));

const EMPTY = { title: '', category: '', amount: '', date: '', note: '' };

export default function ExpenseForm({ initial = {}, submitting = false, onSubmit, onCancel }) {
  const { t } = useTranslation();
  const [values, setValues] = useState({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState({});

  const setField = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.title.trim()) next.title = 'Title is required.';
    if (!values.category) next.category = 'Category is required.';
    if (!values.amount || Number(values.amount) <= 0) next.amount = 'Enter a valid amount.';
    if (!values.date) next.date = 'Date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: values.title.trim(),
      category: values.category,
      amount: Number(values.amount),
      date: values.date,
      note: values.note.trim(),
    });
  };

  return (
    <form className="business-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <Input
          label={t('expenses.title_field')}
          required
          placeholder={t('expenses.form.titlePlaceholder')}
          value={values.title}
          error={errors.title}
          onChange={(e) => setField('title', e.target.value)}
        />
        <Select
          label={t('expenses.category')}
          required
          placeholder={t('expenses.form.categoryPlaceholder')}
          options={CATEGORY_OPTIONS}
          value={values.category}
          error={errors.category}
          onChange={(e) => setField('category', e.target.value)}
        />
        <Input
          label={t('expenses.amount')}
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={values.amount}
          error={errors.amount}
          onChange={(e) => setField('amount', e.target.value)}
        />
        <Input
          label={t('expenses.date')}
          required
          type="date"
          value={values.date}
          error={errors.date}
          onChange={(e) => setField('date', e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="expense-note">Note</label>
        <textarea
          id="expense-note"
          className="form-control"
          rows={3}
          placeholder={t('expenses.form.notesPlaceholder')}
          value={values.note}
          onChange={(e) => setField('note', e.target.value)}
        />
      </div>
      <div className="form-actions">
        <Button type="submit" loading={submitting}>
          {submitting ? t('expenses.saving') : t('expenses.saveExpense')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
