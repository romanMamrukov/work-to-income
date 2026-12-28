# EstimateOS — Work to Income 2.0 development release

The original Freelance IT Ops Console (`romanMamrukov/freemgsys`) remains untouched. Reviewed its Active/Completed/Invoices pages and task/invoice routes. The timer, manual actual time, per-work comments, selection of completed tasks for a customer, invoice history and document workflow are adapted into Work to Income's React/TypeScript model and existing Unicode PDF renderer. No backend code, private settings, or Windows-dependent PDFKit paths are copied.

## Operation

1. Set seller, bank, invoice numbering, EUR currency, and payment terms in Settings. Create a client. For real work choose an empty workspace instead of the original demo.
2. Estimates → New estimate. Choose industry and client, enter model/VIN/location and request. Suggest operations. Suggestions are a small rule-based library, never licensed OEM data. When at least three completed linked records exist for the same operation and sector, the median actual duration is offered as a historical planning estimate, subject to review.
3. Confirm scope, estimated duration, tariff, exact parts, unit and quantity. Remove optional or unnecessary items. Add missing tasks and items manually. Never assume compatibility from the text match.
4. Supplier catalog accepts authorized EUR **net** price files, UTF-8 comma-separated CSV:
   `supplier,sku,name,unit,price,stock,asOf`. ISO YYYY-MM-DD. Decimal point. Stock is in the stated unit. Re-import replaces same supplier/SKU only when date is at least as recent. Prices are snapshots. Refresh exact SKU prices picks lowest available imported offer with same unit and clears confirmation when changed. Catalog purchase price alone excludes delivery. Enter freight as its own confirmed material line if applicable.
5. The quote remains incomplete if a price is missing; explicit zero is permitted when verified. Review stock, cost, compatibility and source dates; stale prices display a warning. Set VAT only when applicable. PDF is distinct from invoice.
6. Confirm client acceptance manually. Approved estimates become read-only and create linked work records once. On Work, start/pause/complete timer or enter actual minutes and work notes. A single running task is preserved across reloads. Independent completed jobs for the same client can be selected for one invoice.
7. Return to estimate and create an invoice draft from actual logged time and approved material quantities/rates. Confirm any price difference with the customer before sending. The linked invoice is a snapshot; duplicate issuance is blocked. Delete a draft to return its linked records to completed status. The existing invoice screen handles PDF, validation, sent/paid and ledger. Do not delete issued invoices; correction/credit note workflow is TODO.
8. Export JSON backups via Settings, including estimates and supplier offers. Existing Work to Income backups migrate with empty estimate/catalog collections. Browser storage is device-local and not encrypted. Do not commit real backups or supplier files.

## Local and deployment
Use Node 22+ and `npm ci`, `npm run dev`, `npm test`, `npm run lint`, `npm run build`, `npm run preview`. Existing GitHub Pages deployment `npm run deploy:pages` works from the reviewed branch (updates live gh-pages; do not do this until approved). No additional runtime packages, paid subscriptions, or server needed for the local-first workflow.

## Production backlog (not implemented)
- Live supplier connectors (Inter Cars, DTS, ELKO, DCP, TME, Farnell): partner credentials, permission/licensing, endpoint contracts, secure server-side auth, rate limits, scheduling, retries and audit; no credentials included.
- Licensed VIN/OEM identification, part compatibility and authoritative normal hours via TecRMI, Autodata, ALLDATA. No invented part numbers; exact product selection and scope review required.
- Broader verified templates for appliances, mechanical/electrical/installations; measurement/quantity takeoff, overlapping labor operations, bulk catalog mapping, alternate products and landed-cost optimization. Current catalog exact SKU matching only, not a compatibility engine.
- Material consumption vs approved quantity, change orders, cancellations/credits, PDF quote revisions and external client acceptance/signature. Current approved estimates immutable; quantities on final invoice follow agreed quote, not actual consumption.
- Real AI analysis via separately configured local model/server; generic suggestions are deterministic keyword matches, not AI. No API billing.
- Auth, hosted database, tenant isolation, RBAC, sync, encryption-at-rest, audit trails, server-enforced duplicate protection and scheduled backups. Free tiers may be suitable for pilot but need provisioning and security testing. Current single-user local-storage design is NOT a hosted production SaaS.
- Full translations of operation templates, domain messages, industry labels and supplier fields; EN/LV core navigation remains, added UI partly translated. RU/LT/EE not implemented.
- PEPPOL BIS Billing 3.0 XML validation/transmission, accountant review of invoice/tax rules, accounting and payment integration.
- Security and load review, supplier contract review, real-world repair accuracy tests, accessibility audit, browser compatibility testing across Safari/Firefox/iOS/Android and deployment to a dedicated public domain.

## Release verification
- TypeScript and Vite production build: passed.
- ESLint: passed.
- Vitest: 14 tests passed, including original domain/PDF tests, quote workflow, missing-price blocking, markup/VAT, CSV quoting, exact SKU & stock, refresh and historical median, invoice duplicate prevention, backup round-trip, quote PDF.
- Chromium against production preview: supplier CSV import → exact SKU selection → quote PDF → approve → actual minutes and comment → invoice PDF → persisted after reload. 390px mobile document has no horizontal overflow. Both PDF texts extracted and verified with pdftotext.
- Browser smoke test script: start preview on port 5173, install Playwright in your own existing Python environment, then run `python tests/estimate_smoke.py`. Set CHROMIUM_PATH if using a system Chromium and ESTIMATEOS_URL to override the default address. Uses isolated demo browser data and temporary files.
