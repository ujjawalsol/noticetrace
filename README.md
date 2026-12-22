# NoticeTrace

A forwarded exam timetable can look convincing after one paper has moved. NoticeTrace lets a student compare **one visible row** with the latest reviewed schedule, see what changed and follow the notices behind the decision. A match cannot authenticate a file or guarantee there are no newer notices.

**[Open the live NoticeTrace demo](https://noticetrace.ujjawalsol.workers.dev/)** · [Health](https://noticetrace.ujjawalsol.workers.dev/healthz) · [Deployment evidence](docs/evidence/16-cloudflare.md)

**Fictional demo data only.** The two schedules demonstrate how to check one paper. They cannot verify an actual university exam.

## Cloudflare deployment branch

The `deploy/cloudflare-workers` branch publishes the Vite frontend with Workers Static Assets. One Worker serves the read-only registry, demonstration notices and health endpoint on the same HTTPS origin. No custom domain is required. The deployment uses no application database, document uploads or server OCR. See the [deployment guide](cloudflare/README.md) for setup, smoke tests, resource limits and rollback.

The following source and Linux instructions remain available for the standalone Node.js version. The historical [v1.0.0-demo.1 release](https://github.com/ujjawalsol/noticetrace/tree/v1.0.0-demo.1) and `main` are separate from this branch.

[P15 product audit, screenshots and Lighthouse reports](docs/evidence/15-product.md)

**For judges** · [Open the Codex Evidence Pack](docs/evidence/INDEX.md) for all eight stages, prompt excerpts, screenshots, test results and commit history.

## Run from source

Use Linux x86-64 with Node.js 26.13.0, npm 12.2.2 and GNU tar for the tested packaging workflow. Use a fresh checkout and the committed lockfile. Keep optional platform dependencies enabled. The first install needs access to npm or a populated cache.

```sh
git clone --branch deploy/cloudflare-workers https://github.com/ujjawalsol/noticetrace.git
cd noticetrace
git rev-parse HEAD
npm ci --include=dev
npm run build
npm run test:smoke
npm start
```

Open [the local application](http://127.0.0.1:3000/) and check [readiness](http://127.0.0.1:3000/healthz). Stop with Ctrl+C. For a repeat build, check out the same recorded commit before installation. For development only, use `npm run dev` on loopback. The web client requires the Express routes.

## Try the demo

1. Choose **Try the demo** or **Original timetable** on **Verify a file** or drop `registry/demo/B.pdf`. Select P01. Compare each field with the preview, correct any OCR mistakes, confirm the seven visible fields and confirm alignment.
2. Choose **Verify row**. P01 is superseded. Notice B page 1 lists 12 March 2030 at 09:00 AM. M page 1 amends only P01 and page 2 moves it to 14 March at 11:00 AM. Follow both citations.
3. Reset and open **Revised timetable** to match M. P02 on B still matches its original source. Leave a required field blank to see insufficient evidence. A complete row with a novel start time differs from the indexed row.
4. Open **Timetable** to inspect history without a file. **Notice registry** shows the source details and hashes. Reset or leave verification to clear the current document and transcription.

## Architecture and boundaries

React and Tailwind run in the browser. Vite builds the UI and local workers. PDF.js reads the selected page and Tesseract.js proposes text from images or scans. The student confirms the institution, session, programme, semester, paper code, date, start time and row alignment. Plain JavaScript checks evidence, freshness, identity and explicit revision ancestry before comparing date/time pairs.

Express serves one origin at the domain root. It serves the built client, local OCR language data, a read-only registry API and pinned PDF snapshots. The server checks bytes and cited pages at startup. Verification fetches the public registry and compares locally. The application keeps student files and transcriptions in browser memory. Opening a public citation reveals the requested notice to the host.

Use a modern browser with workers and WebAssembly. Use HTTPS or localhost for checked citations and allow the document tab. Inputs are PNG, JPEG or unlocked PDF up to 8 MiB and 10 PDF pages. Images are limited to 16 megapixels and 8192 pixels per side. The parser targets horizontal English timetables. Annotated pages may require a screenshot showing every correction. Unreadable context, ambiguous values and uncertain alignment require clarification. OCR can misread even high-confidence fields.

## Data provenance

The archive includes only the synthetic B and M snapshots and their demo manifest. Their check times are simulated. The fixed demo skips elapsed-age expiry. No real publisher records are supplied.

Official mode requires a separately reviewed release. Trace each PDF through a university-controlled HTTPS index, verify the final hosts, record the source URLs, publication date if known, retrieval and check times, retained SHA-256, printed rows, page locators and explicit amendment clauses and scope. Review the actual pages manually. A hash alone cannot establish authorship. Publish the manifest and PDFs together under a new release ID and restart. No automatic crawling occurs. Record failed checks too. An official successful check expires after 24 hours. Missing official configuration returns 503 without switching to demo.

See the [architecture](docs/ARCHITECTURE.md), [acceptance plan](docs/TEST_PLAN.md) and [Ship evidence](docs/evidence/10-ship.md) in the source repository.

## Build and verify a runnable release

From the source checkout after installation, run the following. The browser suite requires Chromium and its shared libraries.

```sh
npm run lint
npm test
npm run test:coverage
npx playwright install chromium
npm run release
npm run test:smoke
npm run test:browser
```

`npm run release` rebuilds the client and writes `release/noticetrace-demo.tar.gz`, printing its SHA-256. Retain the digest with the source commit. The archive contains the production files, locked manifests, this guide and a standalone smoke check. It omits installed dependencies, development tools and official data. Build and full test commands require the source checkout.

## Deploy on an isolated Linux host

Use a dedicated unprivileged account and a fresh directory for every revision. Copy the archive to an authorized isolated host, compare its SHA-256 with the trusted build output and proceed only on a match. Run these commands from the directory containing the archive.

```sh
sha256sum noticetrace-demo.tar.gz
mkdir noticetrace-current
tar -xzf noticetrace-demo.tar.gz -C noticetrace-current
cd noticetrace-current
npm ci --omit=dev
npm run test:smoke
npm start
```

The smoke check launches its own temporary demo server on loopback. For persistent operation, configure the host's supervisor to run `node src/server/start.js` in the extracted directory as that account, restart on failure and supply environment variables through the supervisor. No dotenv loader is included. Keep the application tree read-only to the running service where possible.

| Variable | Default | Use |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Loopback behind a dedicated TLS proxy. Use `0.0.0.0` only on an isolated hosting network requiring that bind address. |
| `PORT` | `3000` | Integer TCP port. Use 1–65535 for stable service ports. Zero selects a temporary port for checks. |
| `REGISTRY_MODE` | `demo` | `official` needs `registry/official/registry.json` and its matching snapshot PDFs. |
| `PUBLISHER_HOSTS` | empty | Comma-separated exact HTTPS host names including any nondefault port. Required for official mode. |
| `PUBLIC_ORIGIN` | empty | Optional HTTPS origin of the public site. Supply only the scheme and hostname with an optional port. Paths, credentials, queries and fragments are rejected. |
| `NODE_ENV` | production on startup | The entry point sets production for normal startup and development for the explicit dev command. Install build tools with `--include=dev`. |

Set `PUBLIC_ORIGIN` only after the public address is confirmed. Restart to publish the canonical homepage, Open Graph URL, sharing image URLs and a one-page `/sitemap.xml`. Without it the server omits absolute links and the sitemap. `/robots.txt` works in both modes. Request headers never supply the canonical domain.

Vite precompresses JavaScript and CSS. Forward `Accept-Encoding` and respect `Vary` at the proxy. Preserve Brotli responses without recompressing them. Only fingerprinted assets receive a one-year immutable cache policy. The HTML is revalidated.

Terminate TLS at the isolated hosting edge. Forward the entire origin, including `/api/`, `/assets/`, `/ocr/` and `/healthz`, to the same Express process. Preserve paths, MIME types, CSP and cache headers. Serve the OCR gzip file as stored, without adding a content encoding. Disable proxy caching of registry and health responses. Keep the backend port private and avoid logging request bodies or queries. Never expose the repository, registry directory or development middleware as a static web root.

From a second terminal on the host check `curl -fsS http://127.0.0.1:3000/healthz` using the selected port. Expect HTTP 200 and `{"status":"ok"}`. A 503 indicates unavailable registry evidence or a failed or stale check. This probe cannot certify individual rows or the external TLS path. Verify the home page, local OCR, both samples and cited PDFs through the actual HTTPS origin before directing traffic there. If checks fail, keep the previous isolated release active or switch the supervisor back to its directory and configuration. Recheck freshness and readiness before restoring traffic.

## Local checks and GitHub Actions

Run the same core checks as [CI](.github/workflows/ci.yml) in the source checkout.

```sh
npm ci --include=dev --no-audit --no-fund
npm run validate
npx --no-install playwright install chromium
npm run test:browser
```

`validate` stops on the first failed stage in lint, registry audit, Node tests, production build and production smoke tests. The workflow also installs Chromium with its Linux dependencies and runs the browser suite. This branch adds an isolated Wrangler install, dry run, local Worker smoke checks and the same browser suite against workerd. It runs on pushes and pull requests except changes confined to the evidence directory. It has read-only repository access and does not deploy.

Run `npm run check:registry` separately to inspect retained documents without network requests or file changes. It checks demo data and any official directory, including all declared affected keys even when a row is missing. A missing optional official release is reported as skipped. To require official evidence, run `npm run check:registry -- --official`. Set `PUBLISHER_HOSTS` to the approved comma-separated host list locally and as a GitHub Actions repository variable for official CI. Configuring that list also requires the official registry. Host approval must be independent of the manifest.

A nonzero exit means the audit could not validate the release. Inspect the reported check time, review flags, local PDFs, hashes, pages and revision links. For stale or changed evidence, have a maintainer recheck the publisher and prepare a reviewed release. The audit never updates a digest or check time and cannot establish live publisher availability. Official-mode tests always use synthetic fixtures.
