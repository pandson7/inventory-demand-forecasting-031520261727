import { DynamoDBClient, BatchWriteItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({});
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const SALES_TABLE = process.env.SALES_TABLE;

const PRODUCTS = [
  { productId: 'PROD-001', productName: 'iPhone Cases', category: 'Accessories', unitPrice: 29.99, currentStock: 150 },
  { productId: 'PROD-002', productName: 'Wireless Earbuds', category: 'Devices', unitPrice: 79.99, currentStock: 80 },
  { productId: 'PROD-003', productName: 'Laptop Chargers', category: 'Accessories', unitPrice: 49.99, currentStock: 100 },
  { productId: 'PROD-004', productName: 'Smart Watches', category: 'Devices', unitPrice: 249.99, currentStock: 40 },
  { productId: 'PROD-005', productName: 'Bluetooth Speakers', category: 'Devices', unitPrice: 59.99, currentStock: 60 },
];

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
};

function getSeasonalMultiplier(date, category) {
  const month = date.getMonth();
  const day = date.getDay();
  let multiplier = 1.0;
  if (month === 10 || month === 11) multiplier = 1.8; // Nov-Dec holiday
  else if (month === 7) multiplier = 1.4; // Aug back-to-school
  else if ((month === 8 || month === 9) && category === 'Accessories') multiplier = 1.5; // Sep-Oct iPhone launch
  if (day === 0 || day === 6) multiplier *= 1.25; // weekend
  return multiplier;
}

function generateSalesData(product) {
  const records = [];
  const now = new Date();
  const baseSales = product.category === 'Accessories' ? 7 : 3;
  // 60 days, sample 20 per product to stay under 100 total
  const allDays = [];
  for (let i = 60; i >= 1; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    allDays.push(d);
  }
  // Pick 20 evenly spaced days
  const step = Math.floor(allDays.length / 20);
  for (let j = 0; j < 20; j++) {
    const d = allDays[j * step] || allDays[allDays.length - 1];
    const mult = getSeasonalMultiplier(d, product.category);
    const noise = 0.7 + Math.random() * 0.6;
    const qty = Math.max(1, Math.round(baseSales * mult * noise));
    const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    records.push({
      productId: product.productId,
      salesDate: d.toISOString().split('T')[0],
      quantitySold: qty,
      dayOfWeek: dayNames[d.getDay()],
    });
  }
  return records;
}

export const handler = async () => {
  try {
    // Check if already seeded
    const existing = await client.send(new ScanCommand({ TableName: PRODUCTS_TABLE, Limit: 1 }));
    if (existing.Items && existing.Items.length > 0) {
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ message: 'Data already seeded' }) };
    }

    // Write products in batch (5 items)
    const productItems = PRODUCTS.map(p => ({
      PutRequest: { Item: marshall({ ...p, lastUpdated: new Date().toISOString() }) }
    }));
    await client.send(new BatchWriteItemCommand({ RequestItems: { [PRODUCTS_TABLE]: productItems } }));

    // Generate and write sales data
    let allSales = [];
    for (const p of PRODUCTS) {
      allSales = allSales.concat(generateSalesData(p));
    }

    // BatchWrite in chunks of 25
    for (let i = 0; i < allSales.length; i += 25) {
      const batch = allSales.slice(i, i + 25).map(s => ({
        PutRequest: { Item: marshall(s) }
      }));
      await client.send(new BatchWriteItemCommand({ RequestItems: { [SALES_TABLE]: batch } }));
    }

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ message: 'Seeded successfully', products: PRODUCTS.length, salesRecords: allSales.length }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
