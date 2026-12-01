# Weekly website traffic report for collaborate8.com

Spec only. This is not a sent email, a new routine, or a production publish.

Use this once Cloudflare Web Analytics is collecting reliably from the manual beacon on the live site (branch `cursor/analytics-1201`, pending Rafa's yes to publish). Until that ships, the GraphQL series that already exists is not a good headline number: it is sampled (interval 10), every recorded visit is country US, and a chunk is ChromeHeadless. That does not match the UK visitor pattern from the 9-16 Nov report (267 visitors, 436 page views).

## What to report each week

For the previous Monday-Sunday, in Europe/London, for hostname collaborate8.com only:

- Visits (and page views, if the two differ)
- Top pages (path, page views, visits)
- Top referrers (referer host, visits). Empty host is Direct.
- Countries (country name, visits)
- Optional context, clearly labelled as not the same thing as visits: Worker request counts for `collabor8-web` (HTML, assets and API together)

Do not use Worker request counts, or zone HTTP request counts, as "visitors". Bounce rate and web vitals can be added later if they stay stable after the beacon is published.

Keep Microsoft Clarity (yszafltuee), GA4 (G-2YB8M4ZYEG) and Hotjar as consent-gated extras: session recordings and campaign attribution after "Accept All". They are not the headline traffic figure, because people who choose "Essential Only" are missing from them.

## Where the numbers come from

Primary: Cloudflare GraphQL Analytics API, `rumPageloadEventsAdaptiveGroups`, account tag `f1bbd03befd43c28ddad50b4fcfa90c4`, filtered by the existing collaborate8.com Web Analytics `siteTag` (created 13 Nov 2026; do not print the site token).

Endpoint: `POST https://api.cloudflare.com/client/v4/graphql`

Example (placeholders only):

```graphql
query($account: String!, $site: String!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      rumPageloadEventsAdaptiveGroups(
        filter: {
          AND: [
            { datetime_geq: "2026-11-30T00:00:00Z" }
            { datetime_lt: "2026-12-07T00:00:00Z" }
            { siteTag: $site }
          ]
        }
        limit: 100
      ) {
        count
        avg { sampleInterval }
        sum { visits }
        dimensions { date requestPath refererHost countryName }
      }
    }
  }
}
```

Run one query per dimension group (date, requestPath, refererHost, countryName), same date filter. If `avg.sampleInterval` is greater than 1, say that the figures are sampled. After the manual beacon is live, compare a week of visits with the Cloudflare dashboard and with a known test visit from the UK.

Complementary, not headline: `workersInvocationsAdaptive` for `scriptName: "collabor8-web"`, summed `requests` and `errors` by day. This is already readable.

Zone HTTP analytics (`httpRequests1dGroups`, page views / countries from the CDN edge) would be a useful cross-check, but it is not readable with the tokens we have today.

## What the existing tokens can and cannot read

Never echo token values.

| Token | RUM site list | RUM GraphQL (Web Analytics) | Worker deploys and invocations GraphQL | Zone HTTP analytics GraphQL |
|---|---|---|---|---|
| `CLOUDFLARE_API_TOKEN_C8_WORKERS` | Yes | Yes | Yes | No (`zone.analytics.read` missing) |
| `CLOUDFLARE_API_TOKEN_C8` | No (403) | Not relied on | No access to the Worker script | No (`zone.analytics.read` missing) |

The weekly website report can be produced with `CLOUDFLARE_API_TOKEN_C8_WORKERS` alone. A new token with Zone Analytics Read is optional, and would need Rafa's yes, if we also want edge request metrics.

## Cost

Expected £0. Cloudflare Web Analytics is already enabled on the Free plan for the collaborate8.com zone. The manual beacon does not add a product. Worker invocations stay on the included Free/Workers usage.

## What still needs Rafa's yes

- Publish this branch to production (`collabor8-web` / collaborate8.com), including the beacon and the Cookie / Privacy Policy wording.
- Do not create a second Web Analytics site, and do not change `auto_install` or the EU-lite flag, without a separate yes. The site already exists.
- Do not add a new API token unless she wants zone HTTP analytics in the report as well.
