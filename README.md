# LinkedIn Wrapped Studio

A browser-only app for the English-language LinkedIn personal analytics Excel export. Upload an `.xlsx` workbook, preview nine 4:5 slides, and download a LinkedIn document PDF or nine 1080 × 1350 PNGs. The app has no server runtime, API key, or paid API call. It reads the workbook and renders the carousel in browser memory. The build embeds all fonts, scripts, and the fictional example.

## Try the full app

Download **`docs/index.html`** and open the saved file in a current Chrome, Edge, Firefox, or Safari browser. There is no install or server to run. Click **Try the sample**, or choose a real LinkedIn Excel export, then select **Generate carousel**.

## Publish with GitHub Pages

1. Create a GitHub repository and upload this package's contents. Keep `docs/index.html` at that path. For GitHub Free, use a public repository. Publish the app files only, with personal workbooks and generated carousels kept out of the repository.
2. Open **Settings → Pages**. Set **Source** to **Deploy from a branch**. Select your default branch and the **/docs** folder, then click **Save**.
3. Open the published URL shown under **Settings → Pages** and use **Try the sample** to check it.

[GitHub Pages publishing source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Publish with Vercel

Import the GitHub repository as a Vercel project. Choose **Other** as the framework preset, leave the build command blank, and set **Output Directory** to `docs`. Deploy. The committed `docs/index.html` is already built, and there are no environment variables to configure.

[Vercel build configuration documentation](https://vercel.com/docs/deployments/configure-a-build)

## What the workbook can show

- A LinkedIn personal analytics export with daily rows in the **ENGAGEMENT** sheet is required. Discovery, Follower, Top Posts, and Audience Demographics sheets add the other figures when available.
- Posting days use the ranked posts' dates. The posting time chart needs explicit timestamps and shows unavailable time data when only dates are present. A group needs at least five posts to qualify as a top day or time. These summaries describe the ranked set in the export.
- Short post labels and topics use words in LinkedIn URL slugs. Posts without enough words are left unclassified. The PDF ranked-post entries link back to the original LinkedIn URLs.
- To provide exact post details, optionally add a `POST DETAILS` worksheet with columns `Post URL`, `Title`, `Topic`, and `Published At`. Include only rows you want to supplement. Use an ISO 8601 timestamp with an explicit zone, such as `2026-12-10T09:30:00-08:00`. The included synthetic workbook demonstrates this format.

## Edit the app

Commit your source changes alongside a regenerated `docs/index.html`. Rebuild with `python3 build.py` using Python's standard library. The build can run offline. fflate 0.8.2 and jsPDF 4.2.0 are vendored with their licenses. Archivo and Space Mono are bundled with their font licenses. GitHub Pages and Vercel serve the committed build directly.
