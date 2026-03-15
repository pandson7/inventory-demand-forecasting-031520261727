import React from 'react';

const STATUS_COLORS = {
  'In Stock': { bg: '#0d2818', border: '#00c853', text: '#00e676', badge: '#00c853' },
  'Low Stock': { bg: '#2d2400', border: '#ffab00', text: '#ffd740', badge: '#ffab00' },
  'Critical': { bg: '#2d0a0a', border: '#ff1744', text: '#ff5252', badge: '#ff1744' },
};

export default function ProductCard({ product, onViewChart, onUpdateStock }) {
  const colors = STATUS_COLORS[product.status] || STATUS_COLORS['In Stock'];

  return (
    <div style={{ ...styles.card, borderColor: colors.border, background: colors.bg }}>
      <div style={styles.topRow}>
        <span style={styles.category}>{product.category}</span>
        <span style={{ ...styles.badge, background: colors.badge }}>{product.status}</span>
      </div>
      <h3 style={styles.name}>{product.productName}</h3>
      <div style={styles.price}>${product.unitPrice?.toFixed(2)}</div>
      <div style={styles.stats}>
        <div style={styles.stat}>
          <span style={styles.statLabel}>Current Stock</span>
          <span style={{ ...styles.statValue, color: colors.text }}>{product.currentStock}</span>
        </div>
        <div style={styles.stat}>
          <span style={styles.statLabel}>30-Day Forecast</span>
          <span style={styles.statValue}>{product.forecastDemand30Day}</span>
        </div>
      </div>
      <div style={styles.actions}>
        <button style={styles.chartBtn} onClick={onViewChart}>📊 View Chart</button>
        <button style={styles.stockBtn} onClick={onUpdateStock}>✏️ Update Stock</button>
      </div>
    </div>
  );
}

const styles = {
  card: { borderRadius: 12, border: '1px solid', padding: 20, transition: 'transform 0.2s' },
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  category: { fontSize: 12, color: '#8892b0', textTransform: 'uppercase', letterSpacing: 1 },
  badge: { fontSize: 11, color: '#fff', padding: '3px 10px', borderRadius: 12, fontWeight: 600 },
  name: { fontSize: 18, margin: '4px 0', color: '#e0e0e0' },
  price: { fontSize: 14, color: '#8892b0', marginBottom: 12 },
  stats: { display: 'flex', gap: 20, marginBottom: 16 },
  stat: { display: 'flex', flexDirection: 'column' },
  statLabel: { fontSize: 11, color: '#6b7394', textTransform: 'uppercase' },
  statValue: { fontSize: 22, fontWeight: 700, color: '#e0e0e0' },
  actions: { display: 'flex', gap: 8 },
  chartBtn: { flex: 1, padding: '8px 0', background: '#1a1f4e', border: '1px solid #2a3070', color: '#00d4ff', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500 },
  stockBtn: { flex: 1, padding: '8px 0', background: '#1a1f4e', border: '1px solid #2a3070', color: '#ffd740', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500 },
};
