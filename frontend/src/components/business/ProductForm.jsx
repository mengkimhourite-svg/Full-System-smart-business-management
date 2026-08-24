import React, { useState } from 'react';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import Alert from '../common/Alert.jsx';
import FileDropzone from '../common/FileDropzone.jsx';
import { validateRequired, validateNumber } from '../../utils/validation.js';
import { CATEGORIES, PRODUCT_STATUSES } from '../../services/reference.js';

const EMPTY = {
  name: '',
  sku: '',
  category: '',
  description: '',
  price: '',
  cost: '',
  stock: '',
  min: '',
  status: 'In Stock',
};

export default function ProductForm({ initialValues, onSubmit, onCancel, submitting = false }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [image, setImage] = useState(null);

  const setField = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setMessage(null);
  };

  const validate = () => {
    const e = {};
    e.name = validateRequired(values.name, 'Product name');
    e.sku = validateRequired(values.sku, 'SKU');
    e.category = validateRequired(values.category, 'Category');
    e.price =
      validateRequired(values.price, 'Selling price') ||
      validateNumber(values.price, { min: 0, label: 'Selling price' });
    e.cost = validateNumber(values.cost, { min: 0, label: 'Cost price' });
    e.stock = validateNumber(values.stock, { min: 0, label: 'Stock' });
    e.min = validateNumber(values.min, { min: 0, label: 'Minimum stock' });
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage({ type: 'danger', text: 'Please correct the highlighted fields.' });
      return;
    }
    setMessage({ type: 'success', text: 'Product form validated successfully.' });
    onSubmit?.(values);
  };

  const handleReset = () => {
    setValues({ ...EMPTY, ...initialValues });
    setErrors({});
    setMessage(null);
  };

  return (
    <form className="business-form" onSubmit={handleSubmit} noValidate>
      {message && (
        <Alert variant={message.type} className="form-alert">
          {message.text}
        </Alert>
      )}

      <div className="form-grid">
        <Input
          label="Product Name"
          required
          value={values.name}
          onChange={(e) => setField('name', e.target.value)}
          error={errors.name}
          placeholder="e.g. Premium Rice 25kg"
        />
        <Input
          label="SKU"
          required
          value={values.sku}
          onChange={(e) => setField('sku', e.target.value)}
          error={errors.sku}
          placeholder="e.g. PR-25"
        />
        <Select
          label="Category"
          required
          options={CATEGORIES}
          value={values.category}
          onChange={(e) => setField('category', e.target.value)}
          error={errors.category}
        />
        <Select
          label="Status"
          options={PRODUCT_STATUSES}
          value={values.status}
          onChange={(e) => setField('status', e.target.value)}
        />
        <Input
          label="Selling Price"
          required
          type="number"
          value={values.price}
          onChange={(e) => setField('price', e.target.value)}
          error={errors.price}
          placeholder="0.00"
        />
        <Input
          label="Cost Price"
          type="number"
          value={values.cost}
          onChange={(e) => setField('cost', e.target.value)}
          error={errors.cost}
          placeholder="0.00"
        />
        <Input
          label="Current Stock"
          type="number"
          value={values.stock}
          onChange={(e) => setField('stock', e.target.value)}
          error={errors.stock}
          placeholder="0"
        />
        <Input
          label="Minimum Stock"
          type="number"
          value={values.min}
          onChange={(e) => setField('min', e.target.value)}
          error={errors.min}
          placeholder="0"
        />
      </div>

      <div className="field field-full">
        <label className="field-label">Product Image (optional)</label>
        <FileDropzone
          accept="image/*"
          multiple={false}
          maxSizeMB={5}
          onChange={(files) => setImage(files?.[0] || null)}
        />
      </div>

      <div className="field field-full">
        <label className="field-label" htmlFor="product-description">
          Description
        </label>
        <textarea
          id="product-description"
          className="form-control"
          rows={4}
          value={values.description}
          onChange={(e) => setField('description', e.target.value)}
          placeholder="Short product description"
        />
      </div>

      <div className="form-actions">
        <Button type="submit" loading={submitting}>
          Save
        </Button>
        <Button type="button" variant="ghost" onClick={handleReset}>
          Reset
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
