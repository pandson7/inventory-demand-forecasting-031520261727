import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import { Construct } from 'constructs';
import * as path from 'path';

const SUFFIX = '031520261727';

export class InventoryForecastStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Tables - Provisioned with auto scaling
    const productsTable = new dynamodb.Table(this, `Products${SUFFIX}`, {
      tableName: `Products-${SUFFIX}`,
      partitionKey: { name: 'productId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    productsTable.autoScaleReadCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });
    productsTable.autoScaleWriteCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });

    const salesTable = new dynamodb.Table(this, `SalesHistory${SUFFIX}`, {
      tableName: `SalesHistory-${SUFFIX}`,
      partitionKey: { name: 'productId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'salesDate', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    salesTable.autoScaleReadCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });
    salesTable.autoScaleWriteCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });

    const forecastsTable = new dynamodb.Table(this, `Forecasts${SUFFIX}`, {
      tableName: `Forecasts-${SUFFIX}`,
      partitionKey: { name: 'productId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'forecastDate', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    forecastsTable.autoScaleReadCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });
    forecastsTable.autoScaleWriteCapacity({ minCapacity: 5, maxCapacity: 25 }).scaleOnUtilization({ targetUtilizationPercent: 70 });

    const envVars = {
      PRODUCTS_TABLE: productsTable.tableName,
      SALES_TABLE: salesTable.tableName,
      FORECASTS_TABLE: forecastsTable.tableName,
    };

    // Lambda functions
    const seedFn = new lambda.Function(this, `SeedData${SUFFIX}`, {
      functionName: `seedData-${SUFFIX}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'seedData.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: envVars,
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
    });

    const getProductsFn = new lambda.Function(this, `GetProducts${SUFFIX}`, {
      functionName: `getProducts-${SUFFIX}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getProducts.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: envVars,
      timeout: cdk.Duration.seconds(15),
    });

    const getSalesHistoryFn = new lambda.Function(this, `GetSalesHistory${SUFFIX}`, {
      functionName: `getSalesHistory-${SUFFIX}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getSalesHistory.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: envVars,
      timeout: cdk.Duration.seconds(15),
    });

    const getForecastFn = new lambda.Function(this, `GetForecast${SUFFIX}`, {
      functionName: `getForecast-${SUFFIX}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'getForecast.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: envVars,
      timeout: cdk.Duration.seconds(15),
    });

    const updateStockFn = new lambda.Function(this, `UpdateStock${SUFFIX}`, {
      functionName: `updateStock-${SUFFIX}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'updateStock.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: envVars,
      timeout: cdk.Duration.seconds(15),
    });

    // Grant permissions
    [seedFn, getProductsFn, getSalesHistoryFn, getForecastFn, updateStockFn].forEach(fn => {
      productsTable.grantReadWriteData(fn);
      salesTable.grantReadWriteData(fn);
      forecastsTable.grantReadWriteData(fn);
    });

    // API Gateway
    const api = new apigateway.RestApi(this, `InventoryApi${SUFFIX}`, {
      restApiName: `inventory-forecast-api-${SUFFIX}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      },
    });

    const apiResource = api.root.addResource('api');

    // POST /api/seed
    apiResource.addResource('seed').addMethod('POST', new apigateway.LambdaIntegration(seedFn));

    // GET /api/products
    const productsResource = apiResource.addResource('products');
    productsResource.addMethod('GET', new apigateway.LambdaIntegration(getProductsFn));

    // /api/products/{productId}
    const productIdResource = productsResource.addResource('{productId}');

    // GET /api/products/{productId}/sales
    productIdResource.addResource('sales').addMethod('GET', new apigateway.LambdaIntegration(getSalesHistoryFn));

    // GET /api/products/{productId}/forecast
    productIdResource.addResource('forecast').addMethod('GET', new apigateway.LambdaIntegration(getForecastFn));

    // PUT /api/products/{productId}/stock
    productIdResource.addResource('stock').addMethod('PUT', new apigateway.LambdaIntegration(updateStockFn));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url, description: 'API Gateway URL' });
  }
}
