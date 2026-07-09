# falladviser-v2-mcp

MCP (stdio) server exposing UK financial adviser calculations to any MCP-capable client (Claude Code, Claude Desktop, etc.).

## Tools

- `total_tax` — income tax + NI + dividend + CGT + HICBC + marriage allowance (2025-26, England or Scotland)
- `iht_estimate` — IHT with post-2026 BPR/APR combined £1M cap reform
- `pension_projection` — compound growth + annuity + drawdown-years
- `portfolio_analysis` — ATR-target bucketing, drift, concentration warnings
- `bed_and_isa` — CGT-aware Bed & ISA suggestions
- `pension_annual_allowance` — AA taper + 3-year carry-forward

## Resources

- `falladviser://rules` — full UK tax rules 2025-26
- `falladviser://asset-classes` — asset taxonomy
- `falladviser://tax-wrappers` — ISA/SIPP/GIA taxonomy

## Install into Claude Code

```bash
claude mcp add falladviser-v2 -- npx -y @ai-native-solutions/falladviser-v2-mcp
```

Restart Claude Code, then call the tools directly.

## Disclaimer

Research/calculation tool only. **Not financial advice.** Verify against HMRC before acting.

MIT · AI-Native Solutions
