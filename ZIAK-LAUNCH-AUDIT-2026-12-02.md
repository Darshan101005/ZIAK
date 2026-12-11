# ZIAK public-launch audit

**Audit date:** 2 December 2026 (Asia/Kolkata)  
**Method-specific review updated:** 3 December 2026 (Asia/Kolkata). Settings observations below retain their original inspection date unless explicitly rechecked.  
**Store:** https://ziakshop.com  
**Shopify store:** `dx3njm-rd.myshopify.com`  
**Published theme observed:** `ZIAK-SHOP`, ID `156907831518`, Dawn schema 15.4.1  
**Scope:** authenticated Chrome inspection through Kimi WebBridge, public HTTP checks, and local theme review in `D:\ZIAK-SHOP`.

## Launch decision

**The storefront works and the main services are connected, but I would not sign off on an unrestricted public launch yet.** Fix the account-security gaps, confirm/correct the footwear GST configuration, prepare shipping data, and complete a controlled payment-to-fulfillment test first.

This is an evidence-based configuration and storefront audit, not a penetration-test certificate. A connected payment provider and a working checkout page do not prove that successful payments, late confirmations, refunds, shipments, and customer notifications reconcile correctly.

### Priority queue

| Priority | Finding | Required action |
|---|---|---|
| High | Razorpay reports no active sign-in verification method | Configure and verify a strong second factor before launch. |
| High | Shopify does not require a secure sign-in method | Verify the owner's actual protection and enforce passkeys/two-step authentication. |
| High | Checkout uses an effective 18% tax on a ₹1,090 pair | Have the accountant confirm footwear classification and correct the manual tax setup. |
| Medium / workflow validation | All 50 public variants have zero weight and blank SKUs | Verify the actual Delhivery package-entry/catalog workflow; populate Shopify data where used. This does not prove the app connection is broken. |
| Release gate | No completed payment/refund/Shopify-to-Delhivery lifecycle was verified | Run the acceptance sequence at the end of this report. |
| Medium | Delhivery wallet displays a low-balance warning | Fund adequate shipping capacity and define a recharge threshold. |
| Medium | Delhivery shipment emails are disabled | Choose a notification owner and prove delivery of tracking updates. |
| Medium | Return-shipping promises contradict the refund policy | Publish one consistent policy across product pages, FAQ, and policy pages. |
| Medium | Razorpay customer-support fields are empty | Add the public support phone, email, and contact-page URL. |
| Conditional blocker | COD is not configured end to end | If COD is intended, configure it and add the Delhivery remittance bank account. |
| Medium | Production loads an unpinned third-party script repeatedly | Pin/self-host Lucide and load it once per page. |
| Medium | Homepage testimonials match theme sample content | Substantiate them or replace/remove them before advertising. |
| Low/medium | Theme validation, SEO, and unfinished content issues | Address the specific cleanup items below. |

## Integration methods established before assessing faults

| Connection | Method and evidence | Requirements applicable to this method | Assessment |
|---|---|---|---|
| Shopify → Razorpay | Official **01 Cards, UPI, NB, Wallets by Razorpay** payment provider, Active in Shopify; customer checkout shows **Razorpay Secure** | Razorpay documents OAuth/keyless authentication, activation, test/live mode, and payment reconciliation | Connection setup observed. Merchant API keys and a manually added webhook are not identified as missing requirements. Actual settlement of a Shopify payment remains unverified. |
| Shopify → Delhivery | Installed public Delhivery app plus Connected `dx3njm-rd` channel; an existing order explicitly identifies that Shopify channel | App/channel authorization, eligible unfulfilled orders, sync date, pickup and shipment preparation | Connected with historical import evidence. Do not apply custom-API token/webhook setup instructions to this connection. |
| Shopper → shipping rate | Shopify General profile offers a free domestic Standard rate; checkout reproduced it | Configured market/zone/rate and fulfillment availability | A Shopify carrier account is not required merely to offer this flat/free rate. Carrier accounts showing None is not a connection defect. |

The Razorpay [Shopify FAQ](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/shopify/faqs) explicitly states that payment-app authentication uses OAuth and does not require API keys. The observed provider name matches that documented app. This identifies the supported authentication method; it is not a claim that private OAuth tokens were inspected. Delhivery documents its [Shopify app/channel installation flow](https://help.delhivery.com/home/docs/shopify). Historical installation clicks cannot be reconstructed from current state alone.

**Classification rule:** A confirmed configuration gap, a business-policy choice, a provider limitation, and a test not yet performed are different outcomes. An unperformed test is not recorded as an integration failure. No missing webhook, key, carrier account, or shipping feature is called a fault solely because it appeared in the audit request.

## What was verified successfully

| Area | Observed evidence | Limit of the result |
|---|---|---|
| Public access | Homepage and core shopping pages return HTTP 200 without authentication | Availability at audit time, not uptime monitoring |
| HTTPS | HTTP redirects to HTTPS; `www` redirects to the apex domain | No full TLS configuration scan |
| Domains | Shopify shows the apex, `www`, MyShopify domain, and `account.ziakshop.com` connected | DNS ownership/registrar MFA not inspected |
| Markets | India is active; United Kingdom and United States are drafts | International sales are not signed off |
| Catalog | 10 products and 50 variants returned by the public catalog; all 10 product URLs returned 200 | Physical inventory was not counted |
| Product selection | Brown Brogues size 7 changed the selected variant and added correctly | One representative variant was exercised |
| Cart | One item, correct size, ₹1,090 subtotal/total, free shipping message | Discounts and multiple-item edge cases not tested |
| Checkout | Reached Shopify payment step; free Standard shipping; Razorpay displayed; total ₹1,090 | Stopped before Pay now |
| Razorpay activation | Account activation page shows complete access and activation on 22 September 2026 | No new KYC documents inspected or submitted |
| Website approval | Razorpay marks `https://ziakshop.com` approved | Does not validate every current policy statement |
| Live mode | Shopify's Razorpay test-mode checkbox is off; Razorpay dashboard test-mode switch is false | No live payment initiated |
| Capture | Shopify provider reports automatic capture; Razorpay dashboard reports automatic capture | Actual payment capture not exercised |
| Payment methods | Razorpay UPI, Visa, Mastercard, and RuPay show activated | Amex and Diners show Request in Razorpay despite Shopify method checkboxes being enabled |
| Settlements | Razorpay shows an active bank account, beneficiary ZIAK, and settlements ACTIVE | No settlement deposit independently reconciled |
| Delhivery connection | Channel `dx3njm-rd` is Connected; Delhivery is installed in Shopify | A new paid order was not generated during this audit |
| Pickup | Default channel pickup is ZIAK B2C; facility is Active at the store's Delhi pickup postcode | Physical pickup operations not tested |
| Fulfillment behavior | Shopify is configured not to automatically fulfill paid line items | Appropriate for orders awaiting physical shipment |
| Contact requirements | Checkout uses email and requires a shipping phone number; account sign-in is not required | Guest checkout was not completed separately |
| Staff alerts | Staff notification checkboxes inspected were enabled, with an all-orders recipient configured | Mailbox receipt not tested |
| Public information | Shipping, refund, privacy, terms, contact information, and legal notice pages return 200 | Content corrections remain below |
| Frontend smoke check | Desktop homepage visually inspected; no horizontal overflow on sampled pages; no broken loaded homepage images | Not a mobile/accessibility/performance certification |

The existing browser customer session supplied a saved shipping address at checkout. No new address was entered. The checkout URL included a preview parameter for the same theme ID identified as the published main theme. The public HTTP checks were also performed independently without that browser session.

## Findings and fixes

### 1. High — Razorpay sign-in verification is not active

**Evidence:** Account & Settings → Security & sign-in displays **“No verification method is active”**, **“Setup needed”**, and **“No phone number added yet.”**

**Risk:** Compromise of a payment-admin login can expose sensitive business operations and financial settings.

**Fix:** The account owner should add/verify the required recovery contact and enable the strongest supported second factor, preferably an authenticator/passkey where available. Confirm a fresh login actually challenges for it. Store recovery material privately; do not place it in this repository. Review who has payment-admin access. This follows [Razorpay's account-security guidance](https://razorpay.com/security/checklist/).

**Settings:** https://dashboard.razorpay.com/app/security-sign-in

### 2. High — Shopify secure sign-in is not enforced

**Evidence:** Settings → Users lists one active store owner and says **“Secure sign-in method is not required.”** The Security page repeats that requirement is not enabled. No organization service accounts were listed; a collaborator request-code requirement is present.

**Interpretation:** This proves an enforcement gap. It does **not** prove that the owner has no optional second factor configured in their personal account.

**Fix:** Verify the owner's actual sign-in protection, require secure sign-in for administrative users, and protect the associated email account. Retain individual accounts and minimum necessary access for future collaborators.

**Settings:** https://admin.shopify.com/store/dx3njm-rd/settings/organization-account/security

### 3. High — Likely incorrect GST for the current footwear price range

**Evidence:** The ₹1,090 Brown Brogues checkout included **₹166.27 tax**, consistent with `1090 × 18 / 118`. Shopify's tax settings say tax-inclusive prices assume **18%**. India uses **Manual Tax**, with country tax 9%, displayed regional IGST rates of 18% replacing federal tax, and no overrides listed on the inspected page.

The public catalog's current prices range from ₹899 to ₹1,230.99 per pair. Government guidance states that footwear priced up to ₹2,500 per pair attracts **5% GST**. See the [PIB footwear/GST guidance](https://www.pib.gov.in/FactsheetDetails.aspx?Id=150302&lang=1&reg=6) and [GST Council announcement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2163555&lang=2&reg=3).

**Fix:** Have your accountant confirm the applicable product classification, sale-value treatment, registration, and current notification, then correct the manual rates/overrides. Validate both an intrastate Delhi order and an interstate order, including discounts and refunds. At an unchanged tax-inclusive ₹1,090 price, 5% would represent approximately ₹51.90 tax; this illustrates the discrepancy and is not an instruction to change prices blindly.

**Settings:** https://admin.shopify.com/store/dx3njm-rd/settings/taxes/IN

### 4. Medium / workflow validation — Product shipping data is incomplete

**Evidence:** `/products.json?limit=250` exposes 10 products / 50 variants. All 50 have `sku: null` or blank and `grams: 0`; the inspected sample requires shipping. Shopify also reports country of origin and HS codes present in **0 of 50 variants**.

In Delhivery, existing Shopify-channel order **#1002**, dated 23 September 2026, is Awaiting AWB. It contains a ₹0 item named Standard, asks for payment mode in the pending-order view, and has an empty package-weight field. This looks like an old test/incomplete record; it is not evidence that real paid shoe orders will necessarily import incorrectly. It does show that the available record cannot establish fulfillment readiness.

**Method-specific interpretation:** Delhivery allows package data to be maintained in its own catalog or entered/updated on orders. Its current FAQ says dimensions are not fetched through the channel; Shopify SKU weights in grams can be fetched. Therefore zero Shopify weight does not by itself prove shipments cannot be processed, and changing Shopify weights alone is not proof that existing Delhivery records will update. See [channel FAQ](https://help.delhivery.com/docs/channel-integration-faq) and [weight rules](https://help.delhivery.com/docs/weight-rules).

**Action:** Establish which workflow ZIAK uses: Delhivery catalog prefill, Shopify weight import, or manual package entry. Verify that it supplies accurate chargeable shipment data before manifestation. Unique SKUs and accurate Shopify weights are recommended catalog improvements; they are not asserted as universal authentication/connection prerequisites. Recheck item description, quantity, invoice value, payment mode, pickup address, and weight using a representative paid order. Classify/archive old test records through an agreed cleanup process. Do not manufacture an AWB for the old ₹0 record merely to clear the warning.

HS/origin data becomes especially important before any international expansion; its absence alone is not proof that domestic checkout is broken.

### 5. Release gate — Full payment and fulfillment reconciliation remains unproven

**Verified:** Product → selected size → cart → Shopify checkout → Razorpay option.

**Not verified:** Razorpay-hosted payment completion, captured-payment-to-Shopify-paid transition, customer closing the browser before return, duplicate/late confirmation handling, refund synchronization, a new paid order import into Delhivery, shipment status returned to Shopify, and notification delivery.

**Live follow-up on 3 December:** Razorpay's live-mode overview, expanded to **Last 90 days**, showed **₹0 collected**. Its Orders tab contained one **₹788** order dated **22 September 2026**, status **Created**, with **0 attempts**. The order detail explicitly said **No Payments**. Its notes identified `dx3njm-rd.myshopify.com`, a Shopify PaymentSession, `mode: live`, and `type: offsite`. This is direct evidence that a Shopify payment session reached Razorpay through the offsite payment-app flow; it is not a captured payment. Checkout tokens and full payment-session references are omitted here.

The Shopify Orders All view, after clearing search and filters, showed **No orders found** during this follow-up. A delivered shipment exists in Delhivery, but it was not established as a completed ZIAK Shopify/Razorpay lifecycle. Consequently, the available records could not establish successful payment-to-fulfillment reconciliation. These observations do not establish a connection fault or rule out records outside the inspected account/views.

Use the acceptance checklist below. The official [Razorpay Shopify integration guide](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/shopify/integration-steps) calls for testing and verifying captured payment status before relying on live operation.

### 6. Medium — Low Delhivery wallet balance

**Evidence:** Available balance **₹216.54**, with explicit low-balance warnings on the home and order pages.

**Fix:** Recharge for expected launch volume and returns, and appoint an owner for balance monitoring. This is a capacity risk, not proof that every shipment is currently blocked. No recharge was performed.

### 7. Medium — Shipment notification ownership is incomplete

**Evidence:** Delhivery channel → **Keep your customers notified via email** is unchecked. The public FAQ promises a tracking email. Shopify staff notifications are enabled, but that is a separate function from customer shipment notifications.

**Fix:** Either enable the intended Delhivery customer emails or prove that Shopify/another approved service sends the necessary updates after tracking sync. Test shipping confirmation, tracking link, out-for-delivery/delivery messages as applicable, and delivery to a real test inbox. Avoid duplicate notifications from multiple services.

The channel sync date is **24 September 2026** and the default pickup is **ZIAK B2C**. Automatic COD payment-status update is checked, but this alone does not make COD ready. Delhivery documents that order eligibility and the channel used for manifestation affect synchronization: [channel troubleshooting](https://help.delhivery.com/docs/channel-integration-faq).

### 8. Medium — Returns and delivery promises conflict

**Evidence:** The Brown Brogues product page promises **“Free return shipping on all orders.”** The refund policy says shipping/return charges may apply for other returns and size exchanges. The product page says 5–7 business days; the contact FAQ says 3–7; checkout quotes 3–5; the shipping policy adds 1–3 business days processing plus 3–7 after dispatch.

**Fix:** Decide the actual return-cost policy and the processing/transit windows. Apply the same definitions to product tabs, FAQ, cart/footer claims, shipping rates, and policy pages. State a useful refund processing timeframe and a direct support route in the refund policy.

**Evidence links:** [Product](https://ziakshop.com/products/brown-brogues), [refund policy](https://ziakshop.com/policies/refund-policy), [shipping policy](https://ziakshop.com/policies/shipping-policy), [contact FAQ](https://ziakshop.com/pages/contact).

**Local source:** `sections/ziak-product.liquid:399`, `sections/ziak-product.liquid:550`, `sections/ziak-contact.liquid:338`.

### 9. Medium — Razorpay customer-support details are missing

**Evidence:** Razorpay Customer support details shows Add/blank entries for phone, email, and website/contact link. The storefront does publish support contact information.

**Fix:** Populate these fields with the intended public support details and `https://ziakshop.com/pages/contact`, then verify the resulting customer-facing payment/support information.

**Settings:** https://dashboard.razorpay.com/app/business-settings/customer-support

### 10. Conditional blocker — COD is not ready

**Evidence:** Shopify Payments has no configured manual payment method, and the sampled checkout offered Razorpay only. Delhivery Bank Details says **no bank account is added**, and explicitly says an account is necessary for COD remittances/shipping COD orders.

**Decision:** This is acceptable for an intentionally prepaid-only launch. If COD is intended or advertised, it is a blocker: configure the payment method, eligibility/fees, bank remittances, order mapping, and delivered-COD reconciliation before offering it.

**Settings:** Shopify → Payments; Delhivery → Settings → Bank Details (`/settings/bank-details`).

### 11. Medium — Unpinned third-party JavaScript in production

**Evidence:** Live pages load `https://unpkg.com/lucide@latest/dist/umd/lucide.min.js`. The inspected product HTML includes this script **five times**. Local section files repeat the same inclusion, including `sections/ziak-product.liquid:6` and `sections/ziak-product-video.liquid:4`.

**Risk:** `@latest` can change without a theme deployment, and repeated execution creates unnecessary dependency/performance exposure. This is a supply-chain hardening finding, not evidence of a compromised script.

**Fix:** Pin a reviewed version, preferably serve it from Shopify theme assets, and load it once in the layout. If an external URL remains, consider integrity controls where compatible. Review app scripts and permissions periodically.

The sampled storefront response already has HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and a CSP with mixed-content upgrades/frame restrictions. Those protections do not establish that every script or application is secure. Browser-extension-injected scripts were excluded from store findings.

### 12. Medium — Testimonials and product claims need substantiation

**Evidence:** Homepage testimonials match sample preset text/names in `templates/index.json:169` and `sections/ziak-reviews-carousel.liquid:116`. Product material copy falls back to full-grain leather/TPR claims; workshop sections contain numerical artisan/craftsmanship claims from template settings.

**Fix:** Confirm each testimonial is authentic and permissioned; replace sample content with actual customer feedback or remove it. Verify material/manufacturing claims against the actual products. Matching a template is not proof that a review is fabricated, but the audit cannot validate its authenticity. Judge.me is installed; its product reviews are separate from the manually configured homepage carousel.

### 13. Low/medium — Content, email identity, and SEO cleanup

- **Legal notice:** Ends with “For legal or compliance-related enquiries:” without contact details following it. Complete the section. [Live page](https://ziakshop.com/policies/legal-notice).
- **Email identity:** Shopify warns that Gmail cannot be used as a custom sender and customers will see a Shopify relay sender. A branded mailbox with the authentication Shopify requests would improve recognition. Mail delivery was not tested.
- **SEO:** Homepage, collection, About, Contact, and Size Guide lack meta descriptions in the fetched HTML. Product pages have descriptions. Use descriptive titles instead of the current minimal homepage title ZIAK and collection title all.
- **Hidden unfinished links:** `/pages/blog` and `/pages/our-store` return 404. Their links remain in HTML but are hidden by theme CSS; they were not visible in the sampled desktop navigation. Remove obsolete links or finish/redirect those pages before exposing them.
- **Product data:** Black Chelsea Boots costs ₹1,230.99 versus ₹1,230.00 for brown. Confirm this is intentional. Size ordering includes 6, 7, 8, 10, 9 on the sampled product; sort numerically.
- **Tipping:** Checkout has an optional tip control enabled. Confirm it is intentional for this footwear store.
- **Shipping messaging:** Cart source hardcodes FREE (`sections/ziak-cart.liquid:223`). It matches the tested domestic checkout, but would become misleading if paid/international shipping is enabled later.

### 14. Low/medium — Local theme validation does not pass

**Command:** `shopify theme check --output json`  
**Result:** **18 errors and 65 warnings across 36 files with findings**.

| Check | Count |
|---|---:|
| Missing image width/height attributes | 16 errors |
| Missing schema translation entries | 2 errors |
| Remote assets | 20 warnings |
| Hardcoded routes | 31 warnings |
| Unused assignments | 6 warnings |
| Undefined objects | 3 warnings |
| Variable naming | 2 warnings |
| Excessive section settings | 1 warning |
| Orphaned snippet | 1 warning |
| Liquid complexity | 1 warning |

The translation errors are in `sections/featured-product.liquid:743` and `:744`. The count above is local-source validation, not 18 observed live checkout failures. Prioritize image dimensions/layout stability, missing translations, external assets, and any warnings affecting active templates.

The live custom JS assets returned successfully and are minified; byte comparisons with the readable local source differ for that reason. This audit did not prove an exact source-to-published-theme match for every file.

### 15. Future compatibility — Shipping migration warning

Shopify reports app compatibility/data-access work ahead of the **1 July 2027** move of shipping settings into Markets. The Apps page specifically names Manus as incompatible, although the visible Installed list showed MooseDesk, Delhivery, Judge.me, Search & Discovery, and Messaging. Investigate the warning's exact scope before that migration; do not treat it as a current checkout failure or remove apps blindly.

## Webhooks: specific assessment

| Observation | Meaning |
|---|---|
| Razorpay Developers → Webhooks says no webhooks configured | No merchant-configured subscriptions were visible in the inspected live-mode dashboard. |
| Shopify Notifications → Webhooks has no subscriptions | No manually configured subscriptions were listed there. |
| Official Razorpay Shopify payment app is active | This is an app-based integration, not a custom Razorpay checkout/backend in the theme. |
| Delhivery app is installed, its Shopify channel is connected, and #1002 is identified as coming from that channel | There is evidence of an integration and historical order import. |

**Do not add a guessed webhook URL merely to make these lists nonempty.** The official [Razorpay Shopify setup flow](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/shopify/integration-steps) describes installation, activation, testing, and live mode without a merchant-created webhook step. Shopify also supports app-managed subscriptions through app configuration/API, separately from manual admin subscriptions: [Shopify webhook documentation](https://shopify.dev/docs/api/webhooks/latest).

**Conclusion:** The empty lists are not sufficient evidence of a broken app integration. Equally, the audit did not inspect the providers' private backend delivery logs, signature validation, retries, or idempotency. Payment/order reconciliation must be proven through the acceptance test or provider evidence.

**Provider-specific operating procedures:** Reconcile existing Shopify orders against Razorpay using the payment references described in [Razorpay's reconciliation guide](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/shopify/reconcile-payments). For this app, the documented refund flow starts from the Shopify order: [refund guide](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/shopify/initiate-refunds). Delhivery's published capability table does not support automatic return/refund detection or return-information pushback for delivered orders. Treat a separate return-shipping procedure as a provider limitation to manage, not proof that ZIAK connected the app incorrectly. Confirm current account-specific capabilities with Delhivery before relying on automation.

If ZIAK later adds a custom backend, it needs its own reviewed HTTPS endpoint, signature validation, duplicate-event protection, retries/monitoring, and server-side payment verification. Secrets must stay server-side. The theme itself is not a webhook receiver. See [Razorpay's security checklist](https://razorpay.com/security/checklist/).

## Additional security and privacy observations

- A targeted local scan found no matches for Shopify access-token prefixes, Razorpay key-ID prefixes, or PEM private-key markers, and no obvious custom payment-secret configuration in the searched theme files. This was not a complete secret/history scan and does not prove that all integrations are secret-free.
- The wishlist is stored locally in the browser. It should not be presented as account-synchronized unless a backend is added. Existing wishlist entries were left intact.
- Shopify privacy policy automation is enabled. Shopify says a cookie banner is not required for the currently configured selling regions. Network Intelligence is enabled and data hosting is listed as United States. Review whether the published privacy policy and app practices accurately describe the business's actual processing; no legal compliance certification is made here.
- The public catalog reports all 50 variants available. Inventory tracking rules, overselling protection for each variant, and physical stock reconciliation remain to be checked before scale-up.
- Shopify's add-to-cart limit is enabled. No inventory-enumeration or destructive security probes were performed.
- Razorpay's API IP whitelist is off. That is not automatically a defect for an app-managed integration; do not enable a guessed allowlist that could break the provider. If custom server keys are used later, assess restrictions for those servers.

## Launch acceptance checklist

Complete these in an agreed test window after fixing the high-priority items. Any real charge, refund, or shipping purchase should have a named owner and an approved amount.

- [ ] Confirm secure sign-in on Razorpay, Shopify, and their recovery email accounts.
- [ ] Have the accountant approve GST configuration, product classification, and a sample invoice; test Delhi and another state.
- [ ] Validate the chosen Delhivery package-entry/catalog/import workflow, add useful SKU/weight data, and reconcile stock counts.
- [ ] Resolve return-cost and delivery-time contradictions; complete Razorpay support details and legal-contact text.
- [ ] Ensure sufficient Delhivery wallet balance and decide explicitly whether launch is prepaid-only.
- [ ] Complete a controlled successful payment; match the amount, payment ID, capture status, Shopify paid order, and inventory change.
- [ ] Exercise failed/cancelled and delayed/closed-browser payment scenarios; ensure no false-paid or duplicate orders.
- [ ] Confirm the paid order imports into the correct Delhivery channel with correct prepaid/COD status, product information, invoice value, pickup location, and weight.
- [ ] With approval, generate a test shipment and verify tracking/fulfillment status returns to Shopify; check customer and staff email delivery.
- [ ] Process an approved test refund/cancellation and reconcile Shopify, Razorpay, and shipping handling without duplicate refunds.
- [ ] If offering COD, configure the Delhivery bank account and complete COD eligibility, collection, remittance, and paid-status checks.
- [ ] Test guest checkout, out-of-stock sizes, cart quantity changes, invalid coupons, and several supported/unsupported destination postcodes.
- [ ] Test on actual Android Chrome and iPhone Safari, including UPI handoff, small-screen menus, size picker, keyboard navigation, and checkout return.
- [ ] Run a repeatable performance/accessibility assessment and resolve the relevant local theme-check findings.

## Audit boundaries and actions taken

No production settings, API keys, webhook subscriptions, payment modes, theme files, or policies were changed. No messages/contact forms/newsletter requests were submitted. No payment, refund, AWB, shipment purchase, bank change, app install, or deployment was performed.

The one temporary cart item was removed; the browser cart was confirmed empty again and the three pre-existing wishlist entries remained. Opening checkout may leave normal analytics/abandoned-checkout records, but no order was submitted by this audit.

The audit did not include mobile-device testing, a completed guest checkout, real payment authentication, bank deposit confirmation, full app permission/source review, provider backend code, external vulnerability scanning, registrar/email-account security, or comprehensive accessibility/load testing. Customer addresses, account numbers, credentials, signing secrets, and checkout tokens are intentionally omitted from this report.

**Recommended next decision:** Treat the site as technically connected but operationally conditional. Address security and tax findings 1–3, validate the actual shipping workflow in finding 4, and complete lifecycle validation before declaring it fully ready for public orders or paid advertising.
