import React, { useState } from 'react';
import { updateStock } from '../services/api';

export default function StockUpdateModal({ product, onClose, onUpdated }) {
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const val = Number(quantity);
    if (!quantity || isNaN(val) || !Number.isInteger(val) || val < 0) {
      setError('Please enter a valid non-negative integer');
      return;
    }
    setSaving(true);
    try {
      await updateStock(product.productId, val);
      onUpdated();
    } catch (err) {
      setError('Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <h3 style={styles.title}>Update Stock — {product.productName}</h3>
        <p style={styles.current}>Current stock: <strong>{product.currentStock}</strong></p>
        <form onSubmit={handleSubmit}>
          <input
            type="number"
            min="0"
            step="1"
            value={quantity}
            onChange={e => { setQuantity(e.target.value); setError(''); }}
            placeholder="Enter new stock quantity"
            style={styles.input}
            autoFocus
          />
          {error && <div style={styles.error}>{error}</div>}
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" style={styles.saveBtn} disabled={saving}>
              {saving ? 'Saving...' : 'Update Stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: '#111640', borderRadius: 12, padding: 24, width: 380, border: '1px solid #2a3070' },
  title: { margin: '0 0 8px', color: '#00d4ff', fontSize: 18 },
  current: { color: '#8892b0', fontSize: 14, marginBottom: 16 },
  input: { width: '100%', padding: 10, fontSize: 16, background: '#0a0e27', border: '1px solid #2a3070', borderRadius: 6, color: '#e0e0e0', boxSizing: 'border-box' },
  error: { color: '#ff5252', fontSize: 13, marginTop: 6 },
  actions: { display: 'flex', gap: 8, marginTop: 16 },
  cancelBtn: { flex: 1, padding: 10, background: 'transparent', border: '1px solid #2a3070', color: '#8892b0', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  saveBtn: { flex: 1, padding: 10, background: '#00d4ff', border: 'none', color: '#0a0e27', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
};
