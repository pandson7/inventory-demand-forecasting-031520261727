import { DynamoDBClient, QueryCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({});
const SALES_TABLE = process.env.SALES_TABLE;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
};

export const handler = async (event) => {
  try {
    const productId = event.pathParameters?.productId;
    if (!productId) return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'productId required' }) };

    const result = await client.send(new QueryCommand({
      TableName: SALES_TABLE,
      KeyConditionExpression: 'productId = :pid',
      ExpressionAttributeValues: { ':pid': { S: productId } },
    }));

    const sales = (result.Items || []).map(i => unmarshall(i)).sort((a, b) => a.salesDate.localeCompare(b.salesDate));
    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ productId, sales }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
