#!/usr/bin/env node
// falladviser-v2-mcp · stdio MCP server wrapping the SDK
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, ListResourcesRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import * as SDK from './sdk.js';

const server = new Server(
  { name: 'falladviser-v2-mcp', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

const TOOLS = [
  {
    name: 'total_tax',
    description: 'UK total tax facade (2025-26): income tax + NI + dividend + CGT + HICBC + marriage allowance. Region: England or Scotland.',
    inputSchema: {
      type: 'object',
      properties: {
        income: { type: 'number', description: 'Salary/employment income (£)' },
        dividendIncome: { type: 'number', description: 'Dividend income (£)' },
        savingsInterest: { type: 'number' },
        rentalIncome: { type: 'number' },
        cgtRealised: { type: 'number', description: 'Realised gains this year (£)' },
        region: { type: 'string', enum: ['England', 'Scotland'], default: 'England' }
      },
      required: ['income']
    }
  },
  {
    name: 'iht_estimate',
    description: 'IHT estimate with post-2026 BPR/APR combined £1M cap reform. Applies NRB (£325k) + RNRB (£175k, if main home).',
    inputSchema: {
      type: 'object',
      properties: {
        mainHomeValue: { type: 'number' },
        otherAssets: { type: 'number' },
        bprAssets: { type: 'number', description: 'Business Property Relief assets (£)' },
        aprAssets: { type: 'number', description: 'Agricultural Property Relief assets (£)' },
        liabilities: { type: 'number' },
        giftsLast7Years: { type: 'number' }
      }
    }
  },
  {
    name: 'pension_projection',
    description: 'Compound-growth pension projection + annuity + drawdown-years.',
    inputSchema: {
      type: 'object',
      properties: {
        currentPot: { type: 'number' },
        annualContrib: { type: 'number' },
        years: { type: 'number' },
        growthRate: { type: 'number', default: 0.05 },
        annuityRate: { type: 'number', default: 0.06 }
      },
      required: ['currentPot', 'years']
    }
  },
  {
    name: 'portfolio_analysis',
    description: 'Portfolio bucketing (equity/bond/cash/alt) vs ATR target (1-7), drift and concentration warnings.',
    inputSchema: {
      type: 'object',
      properties: {
        holdings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              assetClass: { type: 'string', enum: ['cash', 'bond', 'equity', 'fund', 'reit', 'commodity', 'crypto', 'pension', 'alt', 'other'] },
              taxWrapper: { type: 'string' },
              value: { type: 'number' }
            }
          }
        },
        attitudeToRisk: { type: 'integer', minimum: 1, maximum: 7, default: 4 }
      },
      required: ['holdings']
    }
  },
  {
    name: 'bed_and_isa',
    description: 'CGT-aware Bed & ISA suggestions — moves GIA/taxable holdings into unused ISA allowance while staying within CGT allowance.',
    inputSchema: {
      type: 'object',
      properties: {
        holdings: { type: 'array' },
        isaUsedThisYear: { type: 'number', default: 0 },
        cgtRealisedThisYear: { type: 'number', default: 0 }
      },
      required: ['holdings']
    }
  },
  {
    name: 'pension_annual_allowance',
    description: 'Pension AA taper + carry-forward. Reduces £60k AA by £1 per £2 over £260k adjusted income, floor £10k. 3-year carry-forward.',
    inputSchema: {
      type: 'object',
      properties: {
        thresholdIncome: { type: 'number' },
        adjustedIncome: { type: 'number' },
        priorYears: { type: 'array', items: { type: 'number' }, description: '[y-1, y-2, y-3] unused AA' }
      }
    }
  }
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: a = {} } = req.params;
  let result;
  switch (name) {
    case 'total_tax':             result = SDK.totalTax(a); break;
    case 'iht_estimate':          result = SDK.ihtEstimate(a); break;
    case 'pension_projection': {
      const fv = SDK.pensionProjection(a);
      result = { futureValue: fv, annuityIncome: SDK.annuityIncomeFromPot(fv, a.annuityRate) };
      break;
    }
    case 'portfolio_analysis':    result = SDK.portfolioAnalysis(a); break;
    case 'bed_and_isa':           result = SDK.bedAndIsaSuggestions(a); break;
    case 'pension_annual_allowance': result = SDK.carryForwardAA(a); break;
    default: throw new Error('Unknown tool: ' + name);
  }
  return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
});

const RESOURCES = [
  { uri: 'falladviser://rules', name: 'UK tax rules 2025-26', description: 'Full rules object (bands, allowances, IHT, pension AA).', mimeType: 'application/json' },
  { uri: 'falladviser://asset-classes', name: 'Asset class taxonomy', mimeType: 'application/json' },
  { uri: 'falladviser://tax-wrappers', name: 'Tax wrapper taxonomy (ISA/SIPP/GIA...)', mimeType: 'application/json' }
];

server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources: RESOURCES }));
server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  const uri = req.params.uri;
  let data;
  if (uri === 'falladviser://rules') data = SDK.RULES;
  else if (uri === 'falladviser://asset-classes') data = SDK.ASSET_CLASSES;
  else if (uri === 'falladviser://tax-wrappers') data = SDK.TAX_WRAPPERS;
  else throw new Error('Unknown resource: ' + uri);
  return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('falladviser-v2-mcp v1.0.0 · stdio ready');
