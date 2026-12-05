# Original Burmese static data recovery

The missing `src/data/burmese.js` dependency is recovered from this repository's own checked-in historical JavaScript bundles. The recovered object contains the same strings, property order, array order, notes and variant relationships. No language entries were invented, corrected, normalized or taken from application records. The source formatting and export wrapper are reconstructed; the original unminified module and its comments are not present in the available repository history.

This is repository-only source restoration. It does not approve public-content classification, private identity/owner mapping, hosted sign-in, enrollment, activation, deployment or server-policy changes. The `gh-pages` branch is provenance evidence, not a decision that any content may be made public. No hosted application, database, Auth endpoint or learner record was accessed to recover the data.

## Source evidence

A full clone exposed `main`, `gh-pages` and the existing compatibility branch. Searching all available commits found no tracked `src/data/burmese` source; the base `.gitignore` excludes directories named `data/`. All three historical `gh-pages` bundles contain one inert object with the required six sections. The object literal bytes are identical in all three bundles.

| Original repository commit | Checked-in bundle | Git blob |
| --- | --- | --- |
| [`f15df04b3605`](https://github.com/Celeritas7/Burmese_consonent_study_app_advanced/blob/f15df04b36053fb0eac62c64128278233faedc66/assets/index-CIYWZiCD.js) | `assets/index-CIYWZiCD.js` | `9454e39e6bb51006061a0f394fa62084726812e7` |
| [`b6d88f610b2e`](https://github.com/Celeritas7/Burmese_consonent_study_app_advanced/blob/b6d88f610b2ea2df7c998964a19fcb8a034c0851/assets/index-BN0Qyn6J.js) | `assets/index-BN0Qyn6J.js` | `a6edc0f310b1ffe3a28f5e1cf92555e7e677c2cd` |
| [`accbcce8ccdb`](https://github.com/Celeritas7/Burmese_consonent_study_app_advanced/blob/accbcce8ccdb20081882f9749d0e4f0047f9aa02/assets/index-DIa3Nhjv.js) | `assets/index-DIa3Nhjv.js` | `f102d66894fcd82ec2010b90410a638d47b5d6dd` |

`docs/burmese-data-provenance.json` records the full commit IDs, bundle SHA-256 values, Git blob IDs and literal offsets. The common original literal SHA-256 is `2f35c26d15bbb386cb58726d8e7223478187699c145d54986c981cf4c23c153a`. The ordered object value, serialized with `JSON.stringify` as UTF-8 without a trailing newline, has SHA-256 `5c5c37e7ff9e4f319e380dc812eb176fb0c26c5113aaa5b251f03a4bf070f189`.

The related `Celeritas7/Consonants_writing_app_advanced` module at commit `1e7dedbe8c654214a87b9c3ddd81e87a8878487b`, path `groups/indic/languages/burmese.js`, blob `dfb04af0789c63fd344d411dc5627b4e8354294e`, was also inspected. It has a different character order, 43 consonants and different labels. It was not used as a substitute.

## Recovery and compatibility

The existing locked Babel parser reads the source as syntax. The recovery/verification code accepts only explicit literal object properties, arrays and primitive values. It never imports, evaluates or executes a historical bundle. Calls, methods, getters, spreads, computed keys, duplicate keys and prototype-changing keys are rejected. Only the dataset was restored; the old bundle's application code and access behavior were not copied.

| Preserved data section | Entries | Active use |
| --- | ---: | --- |
| Consonants | 36 | All six existing consonant/writing groups and transliteration |
| Conjuncts | 4 groups / 7 variants | Conjunct cards and transliteration |
| Medials | 4 | Transliteration combinations |
| Finals | 11 | Final cards and transliteration fallback |
| Markers | 4 | Marker cards and transliteration fallback |
| Vowels | 11 | Vowel cards and transliteration fallback |

The narrow ignore exception admits only `src/data/burmese.js`; other data files remain ignored. The three active imports now name that `.js` module explicitly. Application record IDs, writing-cell/attempt keys, local ink, pending intents, offline state, Technical access handling and existing owner fields are unchanged by this restoration.

The Vite base remains `/Burmese_study_app_advanced/`. The archived `gh-pages/index.html` uses that same base, despite the current repository's different name. Neither the configuration nor a hosting setting was changed. A future approved host/callback must still be checked separately.

## Offline reproduction and validation

After installing the existing lockfile, the normal build verifies the restored source before Vite runs:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
OL3C_BUILD_ONLY=1 node tests/browser.cjs
```

`npm run validate:data` parses the checked-in module without executing it and verifies the original counts, shape, variant relationships and ordered value checksum. A missing file, omitted/reordered entry or changed label/note fails the check. A future intentional language-data edit requires an explicit provenance/test update; the check does not silently accept a replacement dataset.

To independently compare a historical bundle already available in a local full clone, without contacting a host:

```sh
git show accbcce8ccdb20081882f9749d0e4f0047f9aa02:assets/index-DIa3Nhjv.js > /tmp/ol3c-original-burmese-bundle.js
node scripts/verify-burmese-data.mjs --bundle /tmp/ol3c-original-burmese-bundle.js
```

That command checks the complete original bundle's SHA-256, the literal offsets/hash and the restored ordered value. The same verification passed for all three recorded repository bundles during recovery. It performs no network request and changes no application data.

### Validation result and limits

All **43 Node tests** pass: 20 existing service/source tests, 17 canonical transport tests and six recovery/data tests. The added tests cover complete original ordering/group coverage, the actual transliterator's use of the recovered values, static-only extraction, unambiguous source selection and rejection of altered or executable data.

The normal **`npm run build` succeeds** with the recovered dataset, producing both `dist/index.html` and `dist/technical-connect.html` and their assets. The artifact check confirms both entrypoints reference existing built files under the preserved base. This removes the former missing-dataset production-build blocker; it is not a production deployment or hosted acceptance result.

The revised browser test serves the actual Vite output and checks the real 36-character writing grid, original category counts, retained ink and ambiguous-write recovery. Every Auth/REST response remains fictional, and all external requests are intercepted. The former one-character missing-data alias is removed. The earlier browser pass for head `941de4c67e8d0f72cda71f2fd04b32cd8fff1163` used that old alias and does not establish a pass for this revision. Local Chromium is unavailable; the updated exact-head PR browser result must be recorded after publication by the coordinator. Real hosted/device acceptance, server policies, private identity decisions and content-classification approvals remain separate gates.
