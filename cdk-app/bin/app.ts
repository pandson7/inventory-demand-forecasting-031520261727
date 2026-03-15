#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { InventoryForecastStack } from '../lib/inventory-forecast-stack';

const app = new cdk.App();
new InventoryForecastStack(app, 'InventoryForecastStack031520261727', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});
