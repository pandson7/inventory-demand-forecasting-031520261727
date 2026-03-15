import { DynamoDBClient, QueryCommand, BatchWriteItemCommand, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall, marshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({});
const SALES_TABLE = process.env.SALES_TABLE;
const FORECASTS_TABLE = process.env.FORECASTS_TABLE;
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
};

function getSeasonalMultiplier(date, category) {
  const month = date.getMonth();
  const day = date.getDay();
  let multiplier = 1.0;
  let factor = 'normal';
  if (month === 10 || month === 11) { multiplier = 1.8; factor = 'holiday'; }
  else if (month === 7) { multiplier = 1.4; factor = 'back-to-school'; }
  else if ((month === 8 || month === 9) && category === 'Accessories') { multiplier = 1.5; factor = 'iphone-launch'; }
  if (day === 0 || day === 6) { multiplier *= 1.25; factor = factor === 'normal' ? 'weekend' : factor + '+weekend'; }
  return { multiplier, factor };
}

export const handler = async (event) => {
  try {
    const productId = event.pathParameters?.productId;
    if (!productId) return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'productId required' }) };

    // Get product category
    const prodResult = await client.send(new GetItemCommand({
      TableName: PRODUCTS_TABLE,
      Key: { productId: { S: productId } },
    }));
    const product = prodResult.Item ? unmarshall(prodResult.Item) : null;
    const category = product?.category || 'Devices';

    // Get sales history
    const salesResult = await client.send(new QueryCommand({
      TableName: SALES_TABLE,
      KeyConditionExpression: 'productId = :pid',
      ExpressionAttributeValues: { ':pid': { S: productId } },
    }));
    const sales = (salesResult.Items || []).map(i => unmarshall(i)).sort((a, b) => a.salesDate.localeCompare(b.salesDate));

    // Weighted moving average - recent days weighted more
    let weightedSum = 0, weightTotal = 0;
    sales.forEach((s, idx) => {
      const weight = idx + 1;
      weightedSum += s.quantitySold * weight;
      weightTotal += weight;
    });
    const baseline = weightTotal > 0 ? weightedSum / weightTotal : 3;

    // Generate 30-day forecast
    const forecasts = [];
    const now = new Date();
    for (let i = 1; i <= 30; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const { multiplier, factor } = getSeasonalMultiplier(d, category);
      const predicted = Math.max(1, Math.round(baseline * multiplier));
      forecasts.push({
        productId,
        forecastDate: d.toISOString().split('T')[0],
        predictedDemand: predicted,
        seasonalFactor: factor,
      });
    }

    // Store forecasts in DynamoDB (batch write, chunks of 25)
    for (let i = 0; i < forecasts.length; i += 25) {
      const batch = forecasts.slice(i, i + 25).map(f => ({
        PutRequest: { Item: marshall(f) }
      }));
      await client.send(new BatchWriteItemCommand({ RequestItems: { [FORECASTS_TABLE]: batch } }));
    }

    const totalDemand30Day = forecasts.reduce((s, f) => s + f.predictedDemand, 0);
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ productId, forecasts, totalDemand30Day }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
