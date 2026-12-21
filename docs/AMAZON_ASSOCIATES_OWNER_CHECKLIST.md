# Amazon Associates owner checklist

Complete this review manually before launch and periodically afterward. Do not record credentials, API keys, payment data, private account IDs, or other private Amazon account information here.

- [ ] Confirm `nocharge.net` is listed as an approved website in Amazon Associates.
- [ ] Confirm the public Associate tag is `nochargenet-20`.
- [ ] Confirm the account is active and applicable to Amazon.com.
- [ ] Confirm the exact required statement, “As an Amazon Associate I earn from qualifying purchases.”, appears.
- [ ] Confirm page-level disclosure appears before each article's first affiliate link.
- [ ] Confirm every live affiliate URL includes `tag=nochargenet-20`.
- [ ] Confirm every live affiliate URL is a direct HTTPS Amazon.com destination, not shortened, redirected, or cloaked.
- [ ] Confirm every link uses `rel="sponsored noopener noreferrer"` and the visible “(paid link)” label.
- [ ] Confirm no one tests links by clicking them automatically or makes a purchase to test them.
- [ ] Confirm there are no self-purchases or encouraged family/friend purchases through the links.
- [ ] Confirm no Amazon prices, reviews, ratings, descriptions, or images were manually copied.
- [ ] Confirm NoCharge does not imply Amazon sponsorship or endorsement.
- [ ] Confirm product and search links are periodically checked manually without automated Amazon requests.
- [ ] Confirm the owner reviews the current Amazon Operating Agreement and applicable policies.

## New-tab policy (2026-08-22, carried into V2)

**Change:** All affiliate links open in a new tab with `target="_blank"` and `rel="sponsored noopener noreferrer"`. Each article's disclosure note says that paid links open in a new tab.

**Rationale:** Opening an affiliate link in a new tab preserves the player's game state and position. The `rel` attributes serve:
- `sponsored`: identifies a compensated outbound link.
- `noopener`: prevents the destination from accessing `window.opener`.
- `noreferrer`: omits the referring-page URL when the browser follows the link.

**Implementation (V2):** The restored links are hand-authored HTTPS anchors in `src/content/setup/*.json` (class `paid-link`, attribute `data-amazon-paid-link`, anchor text ending in “(paid link)”, followed by a new-tab cue). Each linked article has a disclosure before its first paid link. Local content tests verify the tag, direct destination, labels, relation attributes, disclosure order, and unchanged historical destination set without requesting Amazon or clicking links.

## Search-page vs product-page link policy (2026-08-22)

Amazon Associates supports both search-page and product-page referrals. The current restored set uses existing category-search destinations; no new links or specific product recommendations are added by this change.

**Search-page URLs** (`/s?k=...`): Used for “show me options in this category.” Anchor text describes the category clearly. This is not a specific product recommendation.

**Product-page URLs** (`/dp/...`): Use only for a specific item after an owner-approved, adequately evaluated recommendation. Anchor text must identify the exact item and the article must state evidence and limitations.

Every live URL must carry `tag=nochargenet-20`. See [`AMAZON_ASSOCIATES_PLACEMENT_PLAN.md`](./AMAZON_ASSOCIATES_PLACEMENT_PLAN.md) for report-only candidates; no links are added from that plan without separate review and approval.
