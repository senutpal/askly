# Security Policy

## Supported Versions

askly is pre-1.0 software. Security fixes are applied to the latest commit on `main` only.

| Version                       | Supported |
| ----------------------------- | --------- |
| `main` (latest)               | Yes       |
| Older tagged releases         | No        |
| Forks and local modifications | No        |

## Reporting a Vulnerability

Report vulnerabilities privately through GitHub:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability** (private vulnerability reporting).
3. Describe the issue in the advisory form. Do not open a public issue for an unfixed vulnerability.

If private reporting is unavailable, contact the maintainers through GitHub instead of posting details publicly.

Include, where possible:

- the affected version or commit (`git rev-parse HEAD`);
- a description of the issue and its impact;
- steps to reproduce or a minimal proof of concept;
- any suggested mitigation.

## Response Expectations

- Acknowledgement within 3 business days.
- An initial assessment and severity within 5 business days.
- Progress updates at least every 5 business days while a fix is prepared.
- Coordinated disclosure once a fix is available, with reporter credit in the advisory unless you prefer to remain anonymous.

Please give maintainers a reasonable opportunity to investigate and fix the issue before public disclosure.

## Monthly security and dependency review

A scheduled review runs once per calendar month against `main`. The
[`.github/workflows/monthly-security-review.yml`](.github/workflows/monthly-security-review.yml)
workflow runs on the first of each month (and can be triggered manually), installs
with `pnpm install --frozen-lockfile`, and runs the blocking `pnpm check:audit`
gate. The workflow sets no `continue-on-error`, adds no `|| true`, and waives no
finding.

### Blocking gate

- Any `critical` or `high` advisory from `pnpm audit --json` must be fixed by a
  patched-version upgrade or carry a complete exception row in
  [`docs/security-audit-triage.md`](docs/security-audit-triage.md). The gate
  fails on an undocumented package, an unlisted advisory ID, a malformed row, or
  an unreadable or unparseable audit report.
- `moderate` and `low` advisories are not gated but remain visible in
  `pnpm audit` output and are reviewed during the monthly pass.
- Nothing is hidden: no `continue-on-error`, no `|| true`, no audit ignore list,
  no reduced `--audit-level`, and no lowering of the severity threshold.
- A stale exception row is reported for pruning; it never silences a finding.
- New exceptions require owner approval, a real reason, a complete row, and a
  remediation path; no owner is invented.

### Monthly process

1. Run `pnpm install --frozen-lockfile`, `pnpm audit`, and `pnpm check:audit` on
   `main` and review the scheduled workflow result.
2. Review monthly dependency-update pull requests proposed by Dependabot
   ([`.github/dependabot.yml`](.github/dependabot.yml)). Updates are not
   auto-merged; a maintainer reviews them, updates the audit exception table if
   needed, and runs the checks below. No reviewer or assignee is pre-set.
3. Prefer patched-version upgrades within existing ranges; no new dependency
   without owner approval.
4. Keep documented exceptions accurate: refresh installed versions and advisory
   IDs, keep class, chain, reason, and remediation complete, and prune stale
   rows the gate reports. Never add a row just to silence a finding.
5. Run `pnpm check`, `pnpm check:agent-files`, `pnpm check:secrets`, and the CI
   checks before merging.
6. Record the outcome in the pull request; vulnerabilities are never hidden.

## MASTER_KEY Rotation

`MASTER_KEY` derives the AES-256-GCM keys used to encrypt stored user API keys. It accepts a single secret or versioned `v<number>:<secret>` entries. When multiple keys are listed (comma-separated, active first), new ciphertext uses the active key while older ciphertext remains decryptable with the retired keys. An unversioned value is treated as `v0`.

If a key is leaked, committed, guessed, or otherwise suspected of exposure:

1. Generate a new cryptographically random secret of at least 32 characters.
2. Set `MASTER_KEY` to `v<new>:<new-secret>,v<old>:<previous-secret>` in every environment (development, staging, production) and redeploy. Existing ciphertext stays readable during the rotation.
3. Re-save each stored provider credential so it is re-encrypted under the new active key.
4. After every credential has been re-encrypted, remove the retired key from `MASTER_KEY` and treat it as compromised: purge it from deployment configuration, CI secrets, logs, and repository history.

Never commit `MASTER_KEY` to version control. Keep it in environment variables or a secret manager only, and scan tracked files with `pnpm check:secrets` before committing.
