import { DynamoDBClient, ScanCommand, QueryCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({});
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const FORECASTS_TABLE = process.env.FORECASTS_TABLE;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
};

function getStatus(currentStock, forecastDemand) {
  if (currentStock >= forecastDemand) return 'In Stock';
  if (currentStock >= forecastDemand * 0.5) return 'Low Stock';
  return 'Critical';
}

export const handler = async () => {
  try {
    const result = await client.send(new ScanCommand({ TableName: PRODUCTS_TABLE }));
    const products = (result.Items || []).map(i => unmarshall(i));

    const enriched = await Promise.all(products.map(async (p) => {
      const forecasts = await client.send(new QueryCommand({
        TableName: FORECASTS_TABLE,
        KeyConditionExpression: 'productId = :pid',
        ExpressionAttributeValues: { ':pid': { S: p.productId } },
      }));
      const forecastItems = (forecasts.Items || []).map(i => unmarshall(i));
      const forecastDemand30Day = forecastItems.reduce((sum, f) => sum + (f.predictedDemand || 0), 0);
      return { ...p, forecastDemand30Day, status: getStatus(p.currentStock, forecastDemand30Day) };
    }));

    // Sort: Critical first, then Low Stock, then In Stock
    const order = { 'Critical': 0, 'Low Stock': 1, 'In Stock': 2 };
    enriched.sort((a, b) => (order[a.status] ?? 2) - (order[b.status] ?? 2));

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ products: enriched }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
