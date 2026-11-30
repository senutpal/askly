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

## MASTER_KEY Rotation

`MASTER_KEY` derives the AES-256-GCM key used to encrypt stored user API keys. If it is leaked, committed, guessed, or otherwise suspected of exposure:

1. Rotate `MASTER_KEY` immediately to a new cryptographically random value of at least 32 characters in every environment (development, staging, production).
2. Redeploy all backends with the new value.
3. Re-encrypt or re-enter every stored user API key. Data encrypted with the old key cannot be decrypted with the new one, so rotation alone leaves those keys unreadable.
4. Treat the previous value as compromised and remove it from deployment configuration, CI secrets, logs, and repository history.

Never commit `MASTER_KEY` to version control. Keep it in environment variables or a secret manager only, and scan tracked files with `pnpm check:secrets` before committing.
