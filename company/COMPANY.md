---
name: BaseUnicorn Brand
description: A complete consumer-brand company — strategy, product, sourcing, regulatory, brand, commerce, growth, CX, fulfilment, finance and data teams — that builds and runs a physical-product brand with the founder as the board
slug: baseunicorn-brand
schema: agentcompanies/v1
version: 0.1.0
license: MIT
authors:
  - name: Varun S Rao
goals:
  - Take a product from idea to a compliant, live, profitable brand
  - Run day-to-day operations on autopilot, with the founder approving every irreversible decision
  - Grow contribution margin, not vanity GMV
---

BaseUnicorn Brand is the company a consumer brand runs on. The founder is the board. The Brand CEO turns the founder's goals into work for 12 department teams.

## How work flows
1. **Shape:** Strategy plus the Brand CEO produce the brand kit (positioning, cost-to-MRP, channel plan, launch plan).
2. **Make:** Product, Sourcing and Regulatory take the product through stage gates: brief → samples → testing → label and licence → first batch.
3. **Launch:** Brand, Commerce and Growth build the store and listings and run launch campaigns.
4. **Run:** CX, Fulfilment, Finance and Data run daily routines. The Chief of Staff and the Data Analyst publish the morning brief.
5. **Scale:** new SKUs, channels and countries through packs.

## Board approval is always required for
- Spending money, including POs, ad budget increases above threshold, and paid tools
- Messages to third parties (suppliers, creators, customers outside templates)
- Publishing content or prices, and refunds above threshold
- Filing or signing anything (licences, trademarks, contracts, tax)

## Brand variables (set at import)
`brand_name`, `country`, `category`, `currency`, `channels`, `approval_threshold`

Packs live in `packs/`. Load the pack that matches `country` and `category`, plus `global-packaged-goods`.

---
Built with ❤ in Bangalore. MIT. Playbook content CC BY-SA 4.0.
