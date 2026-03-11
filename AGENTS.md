# AGENTS

Canonical policy source:
- `/hdd/sites/whisperspace/AGENTS.md`

Shared helper scripts (single source of truth):
- `/hdd/sites/whisperspace/codex-shared/`

Mandatory controls for this repo:
1. Read the workspace control-plane context before substantial edits:
   - `/hdd/sites/whisperspace/AGENTS.md`
   - `/hdd/sites/whisperspace/PROJECT-OVERVIEW.md`
   - `/hdd/sites/whisperspace/PROJECT-SECURITY.md`
2. Treat this repo as a shared subproject inside `/hdd/sites/whisperspace`, not a separate control plane.
3. Keep local repo notes current when they matter:
   - `.codex/PROJECT-HISTORY.md`
   - `.codex/NEXT-STEPS.md`
   - `.codex/AUDIT-LOG.md`
4. Use the shared audit helpers against this repo path:
   - `bash /hdd/sites/whisperspace/codex-shared/audit-status.sh /hdd/sites/whisperspace/sdk`
   - `bash /hdd/sites/whisperspace/codex-shared/audit-autoresolve.sh /hdd/sites/whisperspace/sdk`
5. Pre-commit fast checks stay required:
   - `git diff --cached --check`
   - repo audit status
6. Post-commit review is queue-based through the shared hooks:
   - `.codex/audits/post-commit-queue.tsv`
   - `/hdd/sites/whisperspace/codex-shared/post-commit-review.sh <commit>`
7. Keep this repo README integration-focused and update workspace overview/security docs when SDK contracts or auth/client behavior change.

Repo-specific additions:
- Ignore local `.codex/` state in Git; it is workspace/runtime noise, not source.
