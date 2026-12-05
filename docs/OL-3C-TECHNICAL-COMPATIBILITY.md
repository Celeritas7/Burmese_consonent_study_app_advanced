# OL-3C: advanced Burmese consonant client preparation

Repository-only candidate based on `4fbf1f6d3d524f597cd83ff978ae31ed0e9a3805` in `Celeritas7/Burmese_consonent_study_app_advanced`. This belongs to the consolidated Technical shared-access correction. It is not an activation or deployment instruction. No hosted database inspection or mutation, account enrollment, Auth configuration, General_apps change, production test, deployment or paid provider request was performed.

## Actual source coverage

The active entrypoint is `index.html` → `src/main.jsx` → `src/App.jsx`. The application imports `src/services/supabase.js`, which now creates the tested `technical-study.mjs` controller. `src/components/WritingSection.jsx` also uses that controller. Its former direct REST calls and public-key bearer fallback are removed.

| Existing Technical resource | Candidate calls | Existing behavior retained |
| --- | --- | --- |
| `burmese_app_v_consonant_summary` | GET | Consonant summary/view load with existing ordering |
| `burmese_app_words` | GET, PATCH | Word grouping and explicit `is_filler` change |
| `burmese_app_writing_marks` | GET, POST, PATCH, DELETE | Per-character/attempt marks, including the existing uncheck operation |

The view's underlying objects, server grants, policies, functions, sequences and any untracked Storage dependencies remain subject to the consolidated private inventory. This checked-in caller list does not classify any data as public or authorize wider write access. The existing word-content mutation also requires the final server authorization/classification review.

`Temp/App.jsx` and `src/Temp/` are historical source snapshots, not imported by the active entrypoint. They are unchanged. If someone still builds or uses those snapshots, their exact copies belong in the legacy-client inventory before server enforcement; this candidate does not certify or retire them.

## Verified access and retained work

The existing public Technical project configuration is kept in `technical-config.mjs`. The shared `technical-verified-rest.mjs` is copied byte-for-byte from the consolidated KG candidate; its SHA-256 is `e85099f3067c476bccb7436e9fc5f633a39bd0731b310614521a686ac93610df`. Every logical catalogue load and read/modify/write action independently verifies a confirmed, nonanonymous user through the same Technical project's Auth server. One identity lease spans each action. There is no General_apps client, session exchange between projects, anonymous fallback or automatic mutation retry.

The React components subscribe to the controller's current snapshot. Logout, token/account changes, failed server verification and denied REST reads clear private catalogue/progress displays. Delayed replies cannot restore a prior account's state. A dedicated `technical-connect.html` uses pinned Supabase JS `2.118.0`, Technical-only storage and PKCE. No sign-in, account enrollment or provider-configuration change was performed during this preparation. A future Google sign-in may create an Auth user depending on hosted settings; the client callback cannot guarantee otherwise. Its exact hosted callback, future sign-in/account-creation configuration and any deployment remain separate owner gates. No trusted enrollment is granted by this source; authentication alone is not a trust or admission approval.

Before a mutation, the controller stores an intent under its original verified Technical UID and a generated operation ID. The original character, attempt number, row IDs, base row, method and body remain attached to that intent. Read-before-write comparison holds changed server rows instead of overwriting them. It is not atomic compare-and-swap: a concurrent server writer can act between the read and mutation. Existing owner fields are not replaced with the current user's ID. The existing mark POST body contains character, attempt and passed status without a per-user ownership field; its safe server-side ownership/mapping remains a private review gate. No legacy owner mapping is inferred.

Mutation acknowledgements must contain the expected row representation. A missing/invalid response, lost acknowledgement or account change after dispatch leaves the intent uncertain. The application cannot resend it through the retry button or a repeated mark click. **Check pending changes** performs readback only. An unchanged read after uncertain dispatch never enables a retry; a matching observed result can settle the desired state without sending another write. Explicit retry is available only for operations that were blocked before dispatch. These checks do not provide a cross-device transaction or a server idempotency receipt; server race/uniqueness and rollback review remain rollout gates.

Handwriting is retained as strokes throughout a draw, before navigation or an account boundary. Records are scoped to the original verified UID, cell/attempt and a writer identifier. Two tabs do not overwrite each other's ink records or unrelated pending operations. The UI restores the latest local ink for that account/cell; all writer variants remain available in **Export retained writing**. Export contains private recovery data, not access or refresh tokens. If stored data cannot be read, export still includes available memory ink, labels missing portions in `storageReadErrors`, and warns the user; unreadable bytes are never overwritten. Existing local-storage keys are not deleted or reassigned. The app had no checked-in offline-pack/synchronization subsystem; this candidate adds no automatic replay process.

## Build and isolated validation

The base repository's package manifest declared Vite `^5.0.0`, while its lockfile declared/resolved Vite `7.3.1`. The lockfile is repaired to the existing manifest with `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`: Vite is now `5.4.21`, its esbuild dependency is `0.21.5`, and the previously locked React `18.3.1` and React plugin `4.7.0` are unchanged. `npm ci --ignore-scripts --no-audit --no-fund` now succeeds. No production dependency declaration was upgraded.

There are **43 passing local tests**: 20 actual-controller/source checks, 17 canonical transport checks and six original-data recovery checks. Run:

```sh
npm test
npm run build
OL3C_BUILD_ONLY=1 node tests/browser.cjs
```

They exercise actual catalogue/view callers, all three writing-mark mutation methods, filler changes, verified identity fencing, failed verification/403 without an Auth event, late read/write responses, original owner/attempt retention, no blind retry, readback, multi-tab durable records, storage failure and isolated sign-in configuration. Auth/REST/storage are fictional fixtures. No test contacts Technical, Google or another hosted application.

`tests/browser.cjs` serves the normal Vite production output with the recovered original static dataset. It checks all original category counts and the 36-character writing grid, then exercises retained handwriting, account switching and uncertain writes. Auth/REST responses are fictional, and every external request is intercepted. The full browser run for this revision was **not completed locally**: the environment lacks the required Chromium executable. The PR-only workflow installs pinned Playwright `1.56.1` and runs this isolated browser test on the exact PR head. Browser results must be reviewed separately; the earlier head's one-character fixture pass and the current local build are not a browser pass for this revision.

### Original dataset recovered: normal production build passes

The base repository omitted `src/data/burmese` under its broad `data/` ignore rule. A full source-history investigation found the same complete inert dataset literal in three checked-in `gh-pages` bundles. `src/data/burmese.js` now restores those original ordered values, including all notes and variants; only the export wrapper/formatting is reconstructed. No language content was invented, revised or fetched from hosted records. A narrow ignore exception tracks only this original module.

The normal `npm run build` now verifies the original dataset checksum and succeeds for both application and sign-in entrypoints. The missing-data browser alias is removed. [Original-data recovery](BURMESE-DATA-RECOVERY.md) documents source commit/blob/hash provenance, comparison with a different related dataset, offline reproduction and test boundaries. Historical branch presence does not grant a public-content classification approval.

The existing Vite base path `/Burmese_study_app_advanced/` is preserved; it differs from this repository's name and matches the archived index. Both built entrypoints resolve their assets under that base in the local artifact check. The eventual host/base path and callback must still be checked against the actual approved deployment. No hosting setting has been changed here.

## Publication and remaining gates

The workflow is pull-request-only, uses read-only repository permissions and checks the exact PR head. Branch `ol3c-technical-compatibility` has Vercel Git deployment explicitly disabled. The coordinating commit must carry `[CF-Pages-Skip]`; separately configured hosting integrations still require review before publication. There is no deploy workflow added and no deployment command was run.

Remaining gates are the updated exact-head isolated browser run, exact dependency/server-policy correction, real hosted session and raw-API verification, existing-owner compatibility, source/host/callback alignment, device acceptance, reconciliation of retained uncertainty, private identity decisions and public-content classification. They stay separate owner decisions where applicable. The original missing-data build blocker is resolved; these operational and owner decisions are not granted by the local build or tests. Friend access remains inactive.
