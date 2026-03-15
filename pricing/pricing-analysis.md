# AWS Pricing Estimation Report
## Inventory Demand Forecasting MVP

**Date:** March 15, 2026  
**Region:** US East (N. Virginia) — us-east-1  
**Pricing Model:** On-Demand  
**Architecture:** Serverless (API Gateway + Lambda + DynamoDB)

---

## 1. Architecture Summary

| Component | AWS Service | Configuration |
|-----------|-------------|---------------|
| REST API | Amazon API Gateway | REST API, 5 endpoints |
| Backend Logic | AWS Lambda (Node.js 20.x) | 5 functions, 128 MB memory, ~200ms avg duration |
| Database | Amazon DynamoDB | 3 tables (Products, SalesHistory, Forecasts), On-Demand capacity |
| Frontend | React (localhost) | No AWS cost — locally hosted |
| IaC | AWS CDK | No runtime cost |

---

## 2. Unit Pricing (us-east-1, On-Demand)

### 2.1 Amazon API Gateway (REST API)

| Dimension | Unit Price |
|-----------|-----------|
| API Requests | $3.50 per million requests (first 333M/month) |

### 2.2 AWS Lambda

| Dimension | Unit Price |
|-----------|-----------|
| Requests | $0.20 per million requests |
| Compute (Duration) | $0.0000166667 per GB-second (Tier 1) |

**Free Tier (12 months):** 1M requests/month + 400,000 GB-seconds/month

### 2.3 Amazon DynamoDB (On-Demand / Pay-Per-Request)

| Dimension | Unit Price |
|-----------|-----------|
| Read Request Units (RRU) | $0.125 per million RRUs |
| Write Request Units (WRU) | $0.625 per million WRUs |
| Storage | $0.25 per GB-month (first 25 GB free) |

**Free Tier (always free):** 25 WRU/s, 25 RRU/s (provisioned), 25 GB storage

---

## 3. Usage Scenarios

### Assumptions (All Scenarios)

- **5 products** in the inventory system
- **Lambda memory:** 128 MB per function
- **Lambda avg duration:** 200 ms per invocation
- **DynamoDB item sizes:** Products ~0.5 KB, SalesHistory ~0.2 KB, Forecasts ~0.2 KB
- **Each API call = 1 Lambda invocation + DynamoDB read/write operations**
- **Dashboard load** triggers: 1 GET /products call (scans Products table + queries Forecasts)
- **Forecast view** triggers: 1 GET /products/{id}/forecast (queries Forecasts table, ~30 items)
- **Stock update** triggers: 1 PUT /products/{id}/stock (1 DynamoDB write)
- **Sales history** triggers: 1 GET /products/{id}/sales (queries SalesHistory, ~20 items)

---

### 3.1 Low Usage Scenario (Development / Internal Testing)

**Profile:** 1-2 developers, occasional testing, ~10 dashboard loads/day

| Metric | Monthly Estimate |
|--------|-----------------|
| API Gateway Requests | ~1,000 requests/month |
| Lambda Invocations | ~1,000 invocations/month |
| Lambda Compute | 1,000 × 0.2s × 0.125 GB = 25 GB-seconds/month |
| DynamoDB Reads | ~5,000 RRUs/month |
| DynamoDB Writes | ~200 WRUs/month |
| DynamoDB Storage | < 0.01 GB |

#### Cost Breakdown — Low Usage

| Service | Calculation | Monthly Cost |
|---------|-------------|-------------|
| **API Gateway** | 1,000 × $0.0000035 | $0.004 |
| **Lambda Requests** | 1,000 × $0.0000002 | $0.000 |
| **Lambda Compute** | 25 GB-s × $0.0000166667 | $0.000 |
| **DynamoDB Reads** | 5,000 × $0.000000125 | $0.001 |
| **DynamoDB Writes** | 200 × $0.000000625 | $0.000 |
| **DynamoDB Storage** | < 25 GB free tier | $0.00 |
| **TOTAL** | | **$0.01** |

> **Note:** This scenario falls entirely within the AWS Free Tier (if eligible). Effective cost = **$0.00/month** with Free Tier.

---

### 3.2 Medium Usage Scenario (Small Retail Store — Single Location)

**Profile:** 5 store employees, ~100 dashboard loads/day, 20 stock updates/day, 30 forecast views/day

| Metric | Monthly Estimate |
|--------|-----------------|
| API Gateway Requests | ~4,500 requests/month |
| Lambda Invocations | ~4,500 invocations/month |
| Lambda Compute | 4,500 × 0.2s × 0.125 GB = 112.5 GB-seconds/month |
| DynamoDB Reads | ~25,000 RRUs/month |
| DynamoDB Writes | ~1,500 WRUs/month |
| DynamoDB Storage | ~0.05 GB |

**Calculation Details:**
- Dashboard loads: 100/day × 30 days = 3,000 API calls → ~15,000 RRUs (scan 5 products + query forecasts)
- Forecast views: 30/day × 30 days = 900 API calls → ~9,000 RRUs (30 forecast items each)
- Stock updates: 20/day × 30 days = 600 API calls → ~600 WRUs + ~1,000 RRUs
- Seed data: negligible (one-time)

#### Cost Breakdown — Medium Usage

| Service | Calculation | Monthly Cost |
|---------|-------------|-------------|
| **API Gateway** | 4,500 × $0.0000035 | $0.02 |
| **Lambda Requests** | 4,500 × $0.0000002 | $0.001 |
| **Lambda Compute** | 112.5 GB-s × $0.0000166667 | $0.002 |
| **DynamoDB Reads** | 25,000 × $0.000000125 | $0.003 |
| **DynamoDB Writes** | 1,500 × $0.000000625 | $0.001 |
| **DynamoDB Storage** | < 25 GB free tier | $0.00 |
| **TOTAL** | | **$0.03** |

> **Note:** Still well within Free Tier. Effective cost = **$0.00/month** with Free Tier.

---

### 3.3 High Usage Scenario (Multi-Store Retail Chain — 10 Locations)

**Profile:** 50 employees across 10 stores, ~1,000 dashboard loads/day, 200 stock updates/day, 300 forecast views/day, 100 sales history views/day

| Metric | Monthly Estimate |
|--------|-----------------|
| API Gateway Requests | ~48,000 requests/month |
| Lambda Invocations | ~48,000 invocations/month |
| Lambda Compute | 48,000 × 0.2s × 0.125 GB = 1,200 GB-seconds/month |
| DynamoDB Reads | ~250,000 RRUs/month |
| DynamoDB Writes | ~10,000 WRUs/month |
| DynamoDB Storage | ~0.5 GB |

**Calculation Details:**
- Dashboard loads: 1,000/day × 30 = 30,000 API calls → ~150,000 RRUs
- Forecast views: 300/day × 30 = 9,000 API calls → ~90,000 RRUs
- Stock updates: 200/day × 30 = 6,000 API calls → ~6,000 WRUs + ~6,000 RRUs
- Sales history: 100/day × 30 = 3,000 API calls → ~4,000 RRUs + ~4,000 WRUs (forecast recalc)

#### Cost Breakdown — High Usage

| Service | Calculation | Monthly Cost |
|---------|-------------|-------------|
| **API Gateway** | 48,000 × $0.0000035 | $0.17 |
| **Lambda Requests** | 48,000 × $0.0000002 | $0.01 |
| **Lambda Compute** | 1,200 GB-s × $0.0000166667 | $0.02 |
| **DynamoDB Reads** | 250,000 × $0.000000125 | $0.03 |
| **DynamoDB Writes** | 10,000 × $0.000000625 | $0.01 |
| **DynamoDB Storage** | 0.5 GB (within free 25 GB) | $0.00 |
| **TOTAL** | | **$0.24** |

> **Note:** Still within Free Tier limits. Effective cost = **$0.00/month** with Free Tier.

---

## 4. Monthly Cost Summary

| Scenario | Monthly Cost (No Free Tier) | Monthly Cost (With Free Tier) | Annual Cost (No Free Tier) |
|----------|---------------------------|-------------------------------|---------------------------|
| **Low** (Dev/Test) | $0.01 | $0.00 | $0.12 |
| **Medium** (Single Store) | $0.03 | $0.00 | $0.36 |
| **High** (10 Stores) | $0.24 | $0.00 | $2.88 |

---

## 5. Cost Scaling Analysis

### What would it take to reach $1/month?

| Service | Threshold to Reach ~$1/month |
|---------|------------------------------|
| API Gateway | ~286,000 REST API requests/month |
| Lambda Requests | ~5,000,000 invocations/month |
| Lambda Compute | ~60,000 GB-seconds/month |
| DynamoDB Reads | ~8,000,000 RRUs/month |
| DynamoDB Writes | ~1,600,000 WRUs/month |

This MVP would need to scale to **hundreds of thousands of API calls per month** before costs become meaningful. The serverless architecture is extremely cost-effective for this use case.

---

## 6. Free Tier Summary

| Service | Free Tier Allowance | Type |
|---------|-------------------|------|
| API Gateway | 1M REST API calls/month | 12-month free tier |
| Lambda | 1M requests + 400,000 GB-s/month | Always free |
| DynamoDB | 25 RCU + 25 WCU + 25 GB storage | Always free |

Even the High Usage scenario uses less than **5%** of the free tier limits for all services.

---

## 7. Assumptions & Exclusions

### Assumptions
- Region: us-east-1 (N. Virginia) — lowest cost region
- All pricing is On-Demand (pay-per-use)
- Lambda functions configured with 128 MB memory (minimum)
- Average Lambda execution time: 200 ms (typical for simple DynamoDB CRUD)
- DynamoDB items are small (< 1 KB each), so 1 RRU = 1 read, 1 WRU = 1 write
- No API Gateway caching enabled
- No DynamoDB Streams or Global Tables
- Frontend is locally hosted (no CloudFront, S3, or Amplify costs)
- No custom domain or Route 53 costs
- No CloudWatch Logs costs beyond free tier (5 GB/month free)
- No data transfer costs (minimal for this workload, within free tier of 1 GB/month)

### Exclusions
- AWS CloudWatch detailed monitoring and custom metrics
- AWS X-Ray tracing costs
- Data transfer costs beyond free tier
- AWS WAF or Shield costs
- Custom domain / Route 53 / ACM certificate costs
- CI/CD pipeline costs (CodePipeline, CodeBuild)
- Development environment costs (Cloud9, IDE)
- Support plan costs

---

## 8. Cost Optimization Recommendations

### Immediate (Already Optimized)
- ✅ **Serverless architecture** — zero cost when idle, pay only for usage
- ✅ **DynamoDB On-Demand** — ideal for unpredictable MVP traffic patterns
- ✅ **128 MB Lambda memory** — sufficient for simple CRUD operations
- ✅ **Single region deployment** — us-east-1 offers lowest pricing

### Future Considerations (If Scaling Beyond MVP)
- **DynamoDB Provisioned Capacity** — switch if traffic becomes predictable (up to 77% savings with Reserved Capacity)
- **API Gateway HTTP API** — migrate from REST to HTTP API for 71% cost reduction ($1.00/M vs $3.50/M requests)
- **Lambda Power Tuning** — optimize memory allocation for cost/performance balance
- **DynamoDB DAX** — add caching layer if read-heavy patterns emerge
- **CloudFront** — add CDN if frontend moves to S3 hosting

---

## 9. Conclusion

The Inventory Demand Forecasting MVP is an extremely cost-effective solution. The fully serverless architecture (API Gateway + Lambda + DynamoDB) ensures:

- **Zero cost when idle** — no minimum charges or reserved capacity
- **Negligible cost at MVP scale** — all scenarios under $0.25/month without Free Tier
- **Effectively free** — all scenarios fall within AWS Free Tier limits
- **Linear scaling** — costs grow proportionally with usage, no step-function jumps
- **No operational overhead** — no servers to manage, patch, or scale

**Estimated monthly cost range: $0.00 — $0.24/month** (depending on usage scenario and Free Tier eligibility)

---

*Report generated on March 15, 2026. Pricing data sourced from AWS Price List API. Prices are subject to change. Refer to the [AWS Pricing Calculator](https://calculator.aws/) for the latest estimates.*
