# NoticeTrace on Cloudflare Workers

[Live demo](https://noticetrace.ujjawalsol.workers.dev/) · [Health](https://noticetrace.ujjawalsol.workers.dev/healthz) · [Evidence](../docs/evidence/16-cloudflare.md)

This directory belongs to `deploy/cloudflare-workers`. The configuration targets the existing `noticetrace` Worker on its assigned workers.dev subdomain. The standalone Node.js package has its own lockfile and start command. No domain purchase, production API token in GitHub, database binding or Node compatibility flag is needed.

## Reproduce locally

Use Node 26.13.0, npm 12.2.2 and Linux x86-64 for the tested configuration. From the repository root on the deployment branch, run the following.

```sh
npm ci --include=dev
npm --prefix cloudflare ci
npx --no-install playwright install chromium
npm run validate
npm --prefix cloudflare run check
npm --prefix cloudflare run dev
```

Wait for the local Worker at [127.0.0.1:8787](http://127.0.0.1:8787/). Use a second terminal at the repository root.

```sh
npm --prefix cloudflare run smoke
npm run test:browser -- http://127.0.0.1:8787
```

The dry run, local server and manual deployment all invoke the same Wrangler build hook. The build validates the synthetic registry, notice relationships, page references and PDF hashes. Only checked demonstration PDFs are copied into the Worker bundle. Generated files under `.build/` are ignored. Rerun the build after changing registry inputs. Rebuild and redeploy to change the Worker release.

## Manual publication

Use a Wrangler login authorized for the intended Cloudflare account. Verify the current account and the deployment target before publishing. CI only builds and tests.

```sh
cd cloudflare
npx --no-install wrangler whoami
npx --no-install wrangler deployments list --name noticetrace
npm run deploy
cd ..
npm --prefix cloudflare run smoke -- https://noticetrace.ujjawalsol.workers.dev
npm run test:browser -- https://noticetrace.ujjawalsol.workers.dev
```

For a different account or name, first confirm the assigned HTTPS domain. Update the origin in [build.mjs](build.mjs), the smoke test expectation, browser target restriction and documentation before publishing there. The Express `PUBLIC_ORIGIN` variable applies only to standalone Node startup. The Worker build publishes a single public home URL in canonical and social metadata, [robots.txt](https://noticetrace.ujjawalsol.workers.dev/robots.txt) and [sitemap.xml](https://noticetrace.ujjawalsol.workers.dev/sitemap.xml).

## Limits and recovery

The Worker only resolves read-only public routes. Unknown documents fail closed and write methods are rejected. Check [Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/) before increasing the demo size. The build rejects more than 20,000 static files or an individual file over 25 MiB. Check the Worker upload size in the dry run. Monitor dynamic request quotas, CPU time, memory and error rates in the account dashboard. Public assets are served by the [static asset router](https://developers.cloudflare.com/workers/static-assets/binding/).

On a failed verification, check the active version and restore a known good deployment using the Cloudflare dashboard or `npx --no-install wrangler rollback VERSION_ID` in this directory with operator authorization. Recheck the public smoke tests, OCR workflow, metadata and active version. The initial provisioning version predates the canonical URL. Retain the validated deployment version for future rollback.
