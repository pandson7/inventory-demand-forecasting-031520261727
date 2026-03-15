# Implementation Plan

- [ ] 1. Initialize CDK project and define DynamoDB tables
    - Create CDK TypeScript project in `cdk-app/` directory
    - Define `Products` table with `productId` as partition key
    - Define `SalesHistory` table with `productId` as partition key and `salesDate` as sort key
    - Define `Forecasts` table with `productId` as partition key and `forecastDate` as sort key
    - Configure on-demand billing for all tables
    - Verify CDK synth produces valid CloudFormation template
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 2. Implement seed data Lambda function
    - Create `lambda/seedData.mjs` with Node.js 20.x runtime
    - Define 5 electronics products (iPhone Cases, Wireless Earbuds, Laptop Chargers, Smart Watches, Bluetooth Speakers) with category, price, and initial stock
    - Generate 60 days of daily sales data per product (sampled to ~100 total records) with realistic patterns: holiday spikes (Nov-Dec 1.8x), back-to-school (Aug 1.4x), weekend peaks (1.25x), iPhone launch accessory boost (Sep-Oct 1.5x)
    - Write products and sales records to DynamoDB using BatchWriteItem
    - Add POST /seed endpoint to API Gateway in CDK stack
    - Test seed function populates all tables correctly
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 3. Implement getProducts Lambda and API endpoint
    - Create `lambda/getProducts.mjs` that scans Products table
    - For each product, query Forecasts table to compute 30-day total forecast demand
    - Calculate stock status: "In Stock" (stock > forecast), "Low Stock" (stock > 50% forecast), "Critical" (stock < 50% forecast)
    - Return products array with productId, productName, category, unitPrice, currentStock, forecastDemand30Day, status
    - Add GET /products endpoint to API Gateway in CDK stack
    - Test response includes all 5 products with correct status calculations
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 3.3_

- [ ] 4. Implement getSalesHistory Lambda and API endpoint
    - Create `lambda/getSalesHistory.mjs` that queries SalesHistory table by productId
    - Return sales records sorted by date ascending
    - Add GET /products/{productId}/sales endpoint to API Gateway in CDK stack
    - Test response returns correct sales data for a given product
    - _Requirements: 4.1_

- [ ] 5. Implement getForecast Lambda with seasonal algorithm
    - Create `lambda/getForecast.mjs` that queries SalesHistory for the product's 60-day data
    - Calculate weighted moving average from historical sales (recent days weighted higher)
    - Apply seasonal multipliers: holiday (Nov-Dec 1.8x), back-to-school (Aug 1.4x), iPhone launch (Sep-Oct 1.5x for accessories), weekend (Sat-Sun 1.25x)
    - Generate 30-day forecast, store results in Forecasts table, return forecast array with dates, predicted demand, and seasonal factors
    - Add GET /products/{productId}/forecast endpoint to API Gateway in CDK stack
    - Test forecast values reflect correct seasonal multipliers
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 4.2, 4.3_

- [ ] 6. Implement updateStock Lambda and API endpoint
    - Create `lambda/updateStock.mjs` that validates input (positive integer required)
    - Update currentStock and lastUpdated in Products table
    - Return updated product with recalculated stock status
    - Return 400 error for invalid input (negative, non-numeric)
    - Add PUT /products/{productId}/stock endpoint to API Gateway in CDK stack
    - Test valid and invalid stock update scenarios
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 7. Configure API Gateway with CORS in CDK stack
    - Define REST API in CDK with all Lambda integrations
    - Enable CORS for localhost:3000 origin on all endpoints
    - Deploy API and output the API URL
    - Test all endpoints are accessible and return correct CORS headers
    - _Requirements: 1.2_

- [ ] 8. Deploy CDK stack and seed data
    - Run `cdk deploy` to provision all AWS resources
    - Invoke POST /seed endpoint to populate DynamoDB with sample data
    - Verify all tables contain expected records
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 9. Initialize React frontend application
    - Create React app in `frontend/` directory
    - Install dependencies: recharts for charts, axios for API calls
    - Create `src/services/api.js` with API Gateway base URL and methods for all endpoints
    - Configure proxy or environment variable for API URL
    - Test API client connects to deployed backend
    - _Requirements: 1.1, 1.2_

- [ ] 10. Build Dashboard and ProductCard components
    - Create `src/components/Dashboard.js` that fetches products on mount and renders a grid of ProductCard components
    - Create `src/components/ProductCard.js` displaying product name, category, current stock, 30-day forecast, and status badge (green/yellow/red)
    - Sort products with Critical status first, then Low Stock, then In Stock
    - Apply electronics store theme styling
    - Test dashboard renders all 5 products with correct status indicators
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 3.3_

- [ ] 11. Build SalesChart component
    - Create `src/components/SalesChart.js` using Recharts line chart
    - Display historical sales (60 days) as one line and forecast (30 days) as a second line
    - Add visual annotations for seasonal periods (holiday, back-to-school)
    - Implement tooltip showing date and value on hover
    - Integrate chart into ProductCard or as expandable detail view
    - Test chart renders correct data points and tooltips
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 12. Build StockUpdateModal component
    - Create `src/components/StockUpdateModal.js` with input field for new stock quantity
    - Validate input is a positive integer before submission
    - Display validation error for invalid input
    - On successful update, close modal and refresh dashboard data
    - Add "Update Stock" button to each ProductCard that opens the modal
    - Test valid submission updates stock and invalid submission shows error
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 13. End-to-end testing and verification
    - Start React frontend on localhost:3000
    - Verify dashboard loads all 5 products with correct statuses
    - Verify clicking a product shows sales chart with historical and forecast lines
    - Verify stock update flow works end-to-end
    - Verify critical stock items appear at top of grid
    - Verify seasonal annotations appear on charts
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_
