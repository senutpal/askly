# Askly Evals

Askly Evals is a dependency-free CLI for scoring recorded Askly answers against
golden sets, plus a static CI gate for the golden-set format. Neither tool
calls a model, a Convex deployment, or any network service. Answers are
supplied as a JSON run file, so the CLI can be used in air-gapped or
credential-free environments.

## Layout

| Path                           | Purpose                                          |
| ------------------------------ | ------------------------------------------------ |
| `evals/config.json`            | Eval configuration: defaults, languages, markers |
| `evals/golden/*.json`          | One golden set per language                      |
| `evals/sample-run.json`        | Recorded answers used as a smoke sample          |
| `scripts/evals/askly-eval.mjs` | Offline CLI that scores a run                    |
| `scripts/evals/gate.mjs`       | Static gate for config and golden-set shape      |

## Golden set format

Each file in the golden directory is a JSON object:

```json
{
	"version": 1,
	"language": "en",
	"cases": [
		{
			"id": "en-refund-window",
			"question": "What is the refund window?",
			"expect": "grounded"
		},
		{
			"id": "en-out-of-scope",
			"question": "Which interplanetary flights can I book?",
			"expect": "refusal"
		}
	]
}
```

`expect` is `grounded` or `refusal`. A grounded case may set `minCitations` to
raise the per-case citation floor above `config.minCitations`. A refusal case
must not set `minCitations`. Case IDs must be unique across all golden sets,
and `language` must appear in `config.languages`.

## Run format

A run file contains the answers to score:

```json
{
	"version": 1,
	"cases": [
		{
			"id": "en-refund-window",
			"answer": "Unused items can be refunded within 30 days. [1]",
			"language": "en",
			"refused": false,
			"citations": [{ "id": "1", "title": "Refund policy", "snippet": "..." }]
		}
	]
}
```

`refused` is optional. When `refused` is `true` the answer is treated as a
refusal; when it is `false` it is treated as grounded even if a refusal marker
appears; when it is omitted, the answer is checked against
`config.refusalMarkers`. Extra run cases that do not match a golden ID are
reported as warnings; golden cases with no run entry are failures.

## Signals

| Signal      | Grounded case                                                    | Refusal case                     |
| ----------- | ---------------------------------------------------------------- | -------------------------------- |
| `citations` | At least the required citation count                             | Zero citations                   |
| `refusal`   | No refusal marker or `refused` flag                              | Refusal marker or `refused` flag |
| `language`  | Reported language matches the set and the answer uses its script | Same                             |

Script checking is intentionally shallow: it confirms that answers expected
in an Indic language contain at least one character from that script. It does
not detect code-mixing or mistranslation, and English and Hinglish answers are
not script-checked.

## Usage

```sh
pnpm eval --run evals/sample-run.json
pnpm eval --golden evals/golden/hi.json --run my-run.json
pnpm check:evals
```

Both commands accept `--config <file>`; the CLI also accepts `--golden-dir
<dir>`, and the gate accepts `--golden-dir <dir>` for validating a different
golden-set directory. The CLI exits 0 when every case passes, 1 when a case
fails, and 2 on malformed input. The gate exits 0 on a valid, consistent set
of files and 1 on any validation issue.

## Static gate

`pnpm check:evals` runs in CI as a static validation step. It reads the config
and every golden-set JSON file, checks versions, required fields, allowed
languages, unique IDs, and refusal/citation consistency, then exits. It does
not import the scoring module, start a test runner, or evaluate answers, so it
cannot execute test code or depend on a test framework.
