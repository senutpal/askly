# Branch hygiene

## Policy

- No long-lived CVE or incident branches: land the fix in a short-lived task branch, merge it, then delete the branch.
- Task branches are deleted after their PR merges; no branch outlives its PR.
- Worktrees are removed (`git worktree remove`) when the task ends. A branch is never deleted while a worktree or an open PR still uses it.
- Remote-tracking refs are pruned (`git remote prune origin`) after remote branches are deleted. Enable "delete source branches on merge" so this is the normal case.

## Verification — issue 62 (2026-11-30)

Checked before any deletion:

- `gh pr list --state open` — 0 open PRs.
- `gh api repos/senutpal/askly/branches --jq '.[].name'` — `main` only. No CVE, stale, or task branches remain on the remote.
- `git worktree list` — 9 worktrees: primary checkout on `main` plus 8 branch-backed worktrees.
- `git branch -a | grep -i cve` — no matches. CVE fix PRs 43 and 44 (`vercel/react-server-components-cve-vu-*`) merged 2025-12-20; their branches exist neither locally nor remotely.
- `git remote prune --dry-run origin` — 6 stale `origin/phase0/*` refs.

Actions taken:

- `git remote prune origin` pruned 6 stale refs: `origin/phase0/p0-01-patch-next-react`, `origin/phase0/p0-03-audit-triage`, `origin/phase0/p0-06-positioning`, `origin/phase0/p0-07-env-validation`, `origin/phase0/p0-08-node-baseline`, `origin/phase0/p0-09-security-policy`.
- Deleted local `phase0/p0-06-positioning` (PR 74 merged) and `phase0/p0-08-node-baseline` (PR 69 merged). Both were squash-merged, so `git branch -D` was used after confirming PR state; their commits remain on `main`.
- No remote branch was deleted, renamed, or force-pushed.

Retained deliberately:

- Worktree-backed branches: `chore/feature-freeze-guard`, `docs/rewrite-positioning`, `phase0/p0-01-patch-next-react`, `phase0/p0-02-clerk-bypass`, `phase0/p0-03-audit-triage`, `phase0/p0-07-env-validation`, `phase0/p0-09-security-policy`, and this task's `phase0/p0-04-branch-consolidation`. The policy forbids deleting a branch with a live worktree.
- Legacy branches with no associated PR: `chore/security-audit-triage`, `docs/security-policy-and-secret-scan`, `fix/env-validation`, `fix/patch-next-react`. All point at `bb12324`, an ancestor of `main` (content integrated via PR 60), but `gh pr list --state all --head <branch>` returns no PR for each name, so the "PR merged" criterion is not satisfied. Follow-up: confirm ownership, then delete them as already-integrated.
- `chore/consolidate-branches` was the placeholder branch for this task's worktree. It has no PR and no unique commits (identical to `main`), so it is left in place under the same rule.

Post-state: `git branch -r` shows only `origin/HEAD -> origin/main` and `origin/main`; `gh pr list --state open` still shows 0; 14 local branches remain including `main`.
