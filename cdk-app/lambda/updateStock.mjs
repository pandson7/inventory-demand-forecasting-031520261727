import { DynamoDBClient, UpdateItemCommand, QueryCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({});
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const FORECASTS_TABLE = process.env.FORECASTS_TABLE;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
};

export const handler = async (event) => {
  try {
    const productId = event.pathParameters?.productId;
    if (!productId) return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'productId required' }) };

    const body = JSON.parse(event.body || '{}');
    const newStock = body.currentStock;

    if (newStock === undefined || newStock === null || isNaN(newStock) || !Number.isInteger(Number(newStock)) || Number(newStock) < 0) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'currentStock must be a non-negative integer' }) };
    }

    const now = new Date().toISOString();
    const result = await client.send(new UpdateItemCommand({
      TableName: PRODUCTS_TABLE,
      Key: { productId: { S: productId } },
      UpdateExpression: 'SET currentStock = :stock, lastUpdated = :ts',
      ExpressionAttributeValues: { ':stock': { N: String(Number(newStock)) }, ':ts': { S: now } },
      ReturnValues: 'ALL_NEW',
    }));

    const updated = unmarshall(result.Attributes);

    // Get forecast to recalculate status
    const forecasts = await client.send(new QueryCommand({
      TableName: FORECASTS_TABLE,
      KeyConditionExpression: 'productId = :pid',
      ExpressionAttributeValues: { ':pid': { S: productId } },
    }));
    const forecastDemand = (forecasts.Items || []).map(i => unmarshall(i)).reduce((s, f) => s + (f.predictedDemand || 0), 0);

    let status = 'In Stock';
    if (updated.currentStock < forecastDemand * 0.5) status = 'Critical';
    else if (updated.currentStock < forecastDemand) status = 'Low Stock';

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ...updated, forecastDemand30Day: forecastDemand, status }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
