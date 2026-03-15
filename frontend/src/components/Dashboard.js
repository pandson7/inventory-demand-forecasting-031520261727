import React, { useState, useEffect } from 'react';
import ProductCard from './ProductCard';
import SalesChart from './SalesChart';
import StockUpdateModal from './StockUpdateModal';
import { getProducts, getSalesHistory, getForecast } from '../services/api';

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [stockModal, setStockModal] = useState(null);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data);
      setError(null);
    } catch (e) {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const handleViewChart = async (product) => {
    setSelectedProduct(product);
    try {
      const [sales, forecast] = await Promise.all([
        getSalesHistory(product.productId),
        getForecast(product.productId),
      ]);
      setChartData({ sales, forecasts: forecast.forecasts });
    } catch (e) {
      setError('Failed to load chart data');
    }
  };

  const handleStockUpdated = () => {
    setStockModal(null);
    loadProducts();
  };

  if (loading) return <div style={styles.loading}>Loading inventory data...</div>;
  if (error) return <div style={styles.error}>{error}</div>;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>⚡ Electronics Inventory Dashboard</h1>
        <p style={styles.subtitle}>Demand Forecasting & Stock Management</p>
      </header>

      <div style={styles.alertBar}>
        {products.filter(p => p.status === 'Critical').length > 0 && (
          <div style={styles.alertText}>
            ⚠️ {products.filter(p => p.status === 'Critical').length} product(s) at critical stock levels
          </div>
        )}
      </div>

      <div style={styles.grid}>
        {products.map(p => (
          <ProductCard
            key={p.productId}
            product={p}
            onViewChart={() => handleViewChart(p)}
            onUpdateStock={() => setStockModal(p)}
          />
        ))}
      </div>

      {selectedProduct && chartData && (
        <div style={styles.chartSection}>
          <div style={styles.chartHeader}>
            <h2 style={styles.chartTitle}>
              📊 {selectedProduct.productName} — Sales & Forecast
            </h2>
            <button style={styles.closeBtn} onClick={() => { setSelectedProduct(null); setChartData(null); }}>✕</button>
          </div>
          <SalesChart sales={chartData.sales} forecasts={chartData.forecasts} />
        </div>
      )}

      {stockModal && (
        <StockUpdateModal
          product={stockModal}
          onClose={() => setStockModal(null)}
          onUpdated={handleStockUpdated}
        />
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: 1200, margin: '0 auto', padding: 20, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: '#0a0e27', minHeight: '100vh', color: '#e0e0e0' },
  header: { textAlign: 'center', marginBottom: 24, padding: '20px 0', borderBottom: '2px solid #1a1f4e' },
  title: { fontSize: 28, margin: 0, color: '#00d4ff', fontWeight: 700 },
  subtitle: { fontSize: 14, color: '#8892b0', marginTop: 4 },
  alertBar: { marginBottom: 16 },
  alertText: { background: '#2d1b1b', border: '1px solid #ff4444', borderRadius: 8, padding: '10px 16px', color: '#ff6b6b', fontWeight: 600 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340, 1fr))', gap: 16, marginBottom: 24 },
  chartSection: { background: '#111640', borderRadius: 12, padding: 20, marginBottom: 24, border: '1px solid #1a1f4e' },
  chartHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  chartTitle: { fontSize: 18, margin: 0, color: '#00d4ff' },
  closeBtn: { background: 'none', border: '1px solid #333', color: '#888', fontSize: 18, cursor: 'pointer', borderRadius: 4, padding: '4px 10px' },
  loading: { textAlign: 'center', padding: 60, fontSize: 18, color: '#8892b0', background: '#0a0e27', minHeight: '100vh' },
  error: { textAlign: 'center', padding: 60, fontSize: 18, color: '#ff6b6b', background: '#0a0e27', minHeight: '100vh' },
};
