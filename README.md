# Inventory Demand Forecasting System

A comprehensive inventory management system with demand forecasting capabilities built on AWS using CDK infrastructure and React frontend.

## Overview

This system provides intelligent inventory management with predictive analytics to help businesses optimize their stock levels and reduce costs through accurate demand forecasting.

## Architecture

The system consists of:
- **AWS CDK Infrastructure**: Serverless backend with Lambda functions, DynamoDB, and API Gateway
- **React Frontend**: Modern web interface for inventory management and forecasting visualization
- **Machine Learning**: Demand forecasting using AWS services
- **Real-time Analytics**: Dashboard for inventory insights and predictions

## Project Structure

```
├── cdk-app/                    # AWS CDK infrastructure code
│   ├── lib/                    # CDK stack definitions
│   ├── lambda/                 # Lambda function code
│   └── bin/                    # CDK app entry point
├── frontend/                   # React frontend application
│   ├── src/                    # React source code
│   └── public/                 # Static assets
├── specs/                      # Project specifications
│   ├── requirements.md         # System requirements
│   ├── design.md              # Technical design
│   └── tasks.md               # Implementation tasks
├── generated-diagrams/         # Architecture diagrams
├── pricing/                    # Cost analysis
└── qr-code/                   # Project QR code
```

## Features

- **Inventory Management**: Track products, stock levels, and sales history
- **Demand Forecasting**: ML-powered predictions for future demand
- **Real-time Dashboard**: Visual analytics and insights
- **Automated Alerts**: Stock level notifications and reorder suggestions
- **Historical Analysis**: Sales trends and pattern recognition
- **Cost Optimization**: Reduce carrying costs and stockouts

## Technology Stack

### Backend
- AWS CDK (TypeScript)
- AWS Lambda (Node.js)
- Amazon DynamoDB
- Amazon API Gateway
- AWS CloudWatch

### Frontend
- React 18
- Modern JavaScript (ES6+)
- Responsive design
- RESTful API integration

## Getting Started

### Prerequisites
- Node.js 18+
- AWS CLI configured
- AWS CDK CLI installed

### Backend Deployment

1. Navigate to the CDK app directory:
   ```bash
   cd cdk-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Deploy the infrastructure:
   ```bash
   cdk deploy
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

## API Endpoints

The system provides the following REST API endpoints:

- `GET /products` - Retrieve all products
- `GET /sales-history` - Get historical sales data
- `GET /forecast` - Get demand forecasts
- `POST /update-stock` - Update inventory levels

## Documentation

- [Requirements](specs/requirements.md) - Detailed system requirements
- [Technical Design](specs/design.md) - Architecture and design decisions
- [Implementation Tasks](specs/tasks.md) - Development roadmap
- [Pricing Analysis](pricing/pricing-analysis.md) - Cost breakdown and optimization

## Architecture Diagrams

The `generated-diagrams/` folder contains visual representations of the system architecture:
- Architecture Overview
- Data Flow Diagram
- CDK Infrastructure Layout

## Cost Analysis

See the [pricing analysis](pricing/pricing-analysis.md) for detailed cost breakdowns and optimization strategies.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For questions or support, please refer to the project documentation or create an issue in the repository.
