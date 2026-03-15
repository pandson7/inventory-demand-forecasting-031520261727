const API_BASE = 'https://axyj3itjp1.execute-api.us-east-1.amazonaws.com/prod/api';

export async function getProducts() {
  const res = await fetch(`${API_BASE}/products`);
  const data = await res.json();
  return data.products;
}

export async function getSalesHistory(productId) {
  const res = await fetch(`${API_BASE}/products/${productId}/sales`);
  const data = await res.json();
  return data.sales;
}

export async function getForecast(productId) {
  const res = await fetch(`${API_BASE}/products/${productId}/forecast`);
  const data = await res.json();
  return data;
}

export async function updateStock(productId, currentStock) {
  const res = await fetch(`${API_BASE}/products/${productId}/stock`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentStock: parseInt(currentStock, 10) }),
  });
  return res.json();
}
