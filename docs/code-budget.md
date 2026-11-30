# Code budget

Code size is a review criterion. Keeping files small makes changes easier to
review and stops large files from growing further. This table is the canonical
budget; the Q-11 guard enforces it in CI.

## Budget table

| Item                                       | Budget                                         | Enforcement                                 |
| ------------------------------------------ | ---------------------------------------------- | ------------------------------------------- |
| Source file (`.ts`, `.tsx`)                | 300 physical lines (soft)                      | Q-11 guard blocks files over the limit      |
| Over-budget file                           | exception in `docs/file-budget-allowlist.json` | warning only; the allowlist may only shrink |
| Generated file (`_generated/`)             | exempt                                         | not scanned by the guard                    |
| Test file (`*.test.ts(x)`, `*.spec.ts(x)`) | exempt                                         | not scanned by the guard                    |

## Rules

### 300-line soft budget

A `.ts` or `.tsx` source file should stay at or below 300 physical lines. The
budget is soft because existing over-budget files are grandfathered through the
allowlist, but a listed file produces a warning, not a clean pass. New files
must stay under the limit.

### Allowlist

`docs/file-budget-allowlist.json` records the over-budget files and the reason
each one is still allowed. Entries may only shrink: to remove a line from the
list, first reduce the file under 300 lines, then delete its entry in the same
change. Never add a path, and never raise the limit. An entry is a warning, not
permission to grow the file further.

### Guard and enforcement

Run the guard locally before opening a PR:

```sh
pnpm check:file-size --ref origin/main
```

It scans changed `.ts`/`.tsx` files against the merge base, applies the
allowlist, and fails on any unlisted file over 300 lines. CI runs the same
command as the Q-11 file-size guard, so an unlisted over-budget file fails the
PR. Generated files and test files (`*.test.ts`, `*.test.tsx`, `*.spec.ts`,
`*.spec.tsx`, `__tests__/`, `__mocks__/`) are not scanned.
