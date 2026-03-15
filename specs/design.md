# Technical Design Document

## Introduction

This document describes the technical architecture for the Inventory Demand Forecasting MVP for an electronics retail store. The system uses AWS serverless services (DynamoDB, Lambda, API Gateway) for the backend and a locally-hosted React application for the frontend. The forecasting logic uses a weighted moving average algorithm with seasonal multipliers, implemented in a Node.js Lambda function.

## Architecture Overview

```
┌─────────────────────┐       ┌──────────────┐       ┌──────────────────┐       ┌───────────┐
│   React Frontend    │──────▶│ API Gateway  │──────▶│  Lambda (Node.js)│──────▶│ DynamoDB  │
│   (localhost:3000)  │◀──────│  (REST API)  │◀──────│                  │◀──────│           │
└─────────────────────┘       └──────────────┘       └──────────────────┘       └───────────┘
```

### Components

1. **React Frontend** — Locally hosted SPA displaying the inventory dashboard, product cards, charts, and stock update forms.
2. **API Gateway** — REST API exposing endpoints for products, forecasts, sales history, and stock updates.
3. **Lambda Functions (Node.js)** — Backend logic for CRUD operations, forecast calculation, and data seeding.
4. **DynamoDB** — Data store for products, sales history, and forecast results.
5. **CDK** — Infrastructure as Code for deploying all AWS resources.

## DynamoDB Table Design

### Table: `Products`
| Attribute | Type | Description |
|-----------|------|-------------|
| productId (PK) | String | Unique product identifier |
| productName | String | Product display name |
| category | String | Product category (Accessories / Devices) |
| unitPrice | Number | Price per unit |
| currentStock | Number | Current inventory quantity |
| lastUpdated | String | ISO timestamp of last stock update |

### Table: `SalesHistory`
| Attribute | Type | Description |
|-----------|------|-------------|
| productId (PK) | String | Product identifier |
| salesDate (SK) | String | Date of sale (YYYY-MM-DD) |
| quantitySold | Number | Units sold on that date |
| dayOfWeek | String | Day name for weekend detection |

### Table: `Forecasts`
| Attribute | Type | Description |
|-----------|------|-------------|
| productId (PK) | String | Product identifier |
| forecastDate (SK) | String | Forecasted date (YYYY-MM-DD) |
| predictedDemand | Number | Predicted units to be sold |
| seasonalFactor | String | Applied seasonal factor label |

## API Design

### Base URL: `{API_GATEWAY_URL}/api`

| Method | Endpoint | Description | Lambda Handler |
|--------|----------|-------------|----------------|
| GET | /products | List all products with stock status | getProducts |
| GET | /products/{productId}/sales | Get sales history for a product | getSalesHistory |
| GET | /products/{productId}/forecast | Get 30-day forecast for a product | getForecast |
| PUT | /products/{productId}/stock | Update stock quantity | updateStock |
| POST | /seed | Seed sample data | seedData |

### API Request/Response Examples

#### GET /products
**Response:**
```json
{
  "products": [
    {
      "productId": "PROD-001",
      "productName": "iPhone Cases",
      "category": "Accessories",
      "unitPrice": 29.99,
      "currentStock": 150,
      "forecastDemand30Day": 120,
      "status": "In Stock"
    }
  ]
}
```

#### PUT /products/{productId}/stock
**Request:**
```json
{
  "currentStock": 200
}
```
**Response:**
```json
{
  "productId": "PROD-001",
  "currentStock": 200,
  "status": "In Stock",
  "lastUpdated": "2026-03-15T17:00:00Z"
}
```

#### GET /products/{productId}/forecast
**Response:**
```json
{
  "productId": "PROD-001",
  "forecasts": [
    { "forecastDate": "2026-03-16", "predictedDemand": 5, "seasonalFactor": "normal" },
    { "forecastDate": "2026-03-17", "predictedDemand": 4, "seasonalFactor": "normal" }
  ],
  "totalDemand30Day": 120
}
```

## Forecasting Algorithm

The MVP uses a **weighted moving average with seasonal multipliers** — a simple, deterministic approach suitable for a prototype.

### Algorithm Steps:
1. Calculate the average daily sales from the 60-day historical data.
2. Apply a 7-day weighted moving average giving more weight to recent days.
3. For each of the next 30 forecast days, apply seasonal multipliers:

### Seasonal Multipliers:
| Season | Months | Multiplier | Rationale |
|--------|--------|------------|-----------|
| Holiday Rush | Nov-Dec | 1.8x | Black Friday, Christmas shopping |
| Back-to-School | Aug | 1.4x | Student electronics purchases |
| iPhone Launch | Sep-Oct | 1.5x (accessories only) | Accessory sales spike with new iPhone |
| Weekend Peak | Sat-Sun | 1.25x | Higher weekend foot traffic |
| Normal | All other | 1.0x | Baseline demand |

### Forecast Calculation (Pseudocode):
```
baselineDemand = weightedMovingAverage(last60DaysSales)
for each forecastDay in next30Days:
    multiplier = getSeasonalMultiplier(forecastDay, productCategory)
    predictedDemand = round(baselineDemand * multiplier)
    store(productId, forecastDay, predictedDemand)
```

## Sequence Diagrams

### Dashboard Load
```
User          React App       API Gateway      Lambda         DynamoDB
 │                │                │              │               │
 │  Open Dashboard│                │              │               │
 │───────────────▶│                │              │               │
 │                │  GET /products │              │               │
 │                │───────────────▶│              │               │
 │                │                │  invoke      │               │
 │                │                │─────────────▶│               │
 │                │                │              │  Scan Products│
 │                │                │              │──────────────▶│
 │                │                │              │  products     │
 │                │                │              │◀──────────────│
 │                │                │              │  Query each   │
 │                │                │              │  forecast     │
 │                │                │              │──────────────▶│
 │                │                │              │  forecasts    │
 │                │                │              │◀──────────────│
 │                │                │  response    │               │
 │                │◀──────────────────────────────│               │
 │  Render Grid   │                │              │               │
 │◀──────────────│                │              │               │
```

### Stock Update
```
User          React App       API Gateway      Lambda         DynamoDB
 │                │                │              │               │
 │  Update Stock  │                │              │               │
 │───────────────▶│                │              │               │
 │                │ PUT /products/ │              │               │
 │                │ {id}/stock     │              │               │
 │                │───────────────▶│              │               │
 │                │                │  invoke      │               │
 │                │                │─────────────▶│               │
 │                │                │              │  Update Item  │
 │                │                │              │──────────────▶│
 │                │                │              │  success      │
 │                │                │              │◀──────────────│
 │                │                │  response    │               │
 │                │◀──────────────────────────────│               │
 │  Refresh Card  │                │              │               │
 │◀──────────────│                │              │               │
```

## Sample Data

### 5 Electronics Products:
| ID | Product | Category | Unit Price | Initial Stock |
|----|---------|----------|------------|---------------|
| PROD-001 | iPhone Cases | Accessories | $29.99 | 150 |
| PROD-002 | Wireless Earbuds | Devices | $79.99 | 80 |
| PROD-003 | Laptop Chargers | Accessories | $49.99 | 100 |
| PROD-004 | Smart Watches | Devices | $249.99 | 40 |
| PROD-005 | Bluetooth Speakers | Devices | $59.99 | 60 |

### Sales Data Generation Rules:
- 60 days of daily sales per product, capped at ~100 total records (20 records per product sampled from the 60-day window)
- Base daily sales: Accessories 5-10 units, Devices 2-5 units
- Apply seasonal patterns: holiday spikes (Nov-Dec), back-to-school (Aug), weekend peaks
- iPhone launch period (Sep-Oct) boosts accessory sales

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React (locally hosted, port 3000) |
| Charts | Recharts library |
| API | AWS API Gateway (REST) |
| Backend | AWS Lambda (Node.js 20.x runtime) |
| Database | AWS DynamoDB |
| IaC | AWS CDK (TypeScript) |

## CDK Stack Structure

```
cdk-app/
├── bin/
│   └── app.ts
├── lib/
│   └── inventory-forecast-stack.ts    # DynamoDB tables, Lambda functions, API Gateway
├── lambda/
│   ├── getProducts.mjs
│   ├── getSalesHistory.mjs
│   ├── getForecast.mjs
│   ├── updateStock.mjs
│   └── seedData.mjs
├── cdk.json
├── package.json
└── tsconfig.json
```

## Frontend Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── App.js
│   ├── components/
│   │   ├── Dashboard.js          # Main dashboard grid
│   │   ├── ProductCard.js        # Individual product card
│   │   ├── SalesChart.js         # Line chart component
│   │   └── StockUpdateModal.js   # Stock update form
│   ├── services/
│   │   └── api.js                # API client
│   └── index.js
├── package.json
└── README.md
```

## Non-Functional Considerations

- **Performance**: API responses under 3 seconds. DynamoDB on-demand capacity.
- **Error Handling**: Lambda functions return appropriate HTTP status codes. Frontend displays user-friendly error messages.
- **CORS**: API Gateway configured with CORS to allow localhost:3000 origin.
- **No Authentication**: This is a prototype; no auth is required.
