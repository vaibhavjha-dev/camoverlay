# Rules for AI tools working in this repo

These rules apply to any AI coding assistant (Claude Code, Cursor, Aider, Codex, etc.) working on this project. They override defaults baked into the tool.

---

## Commits

- **Use Conventional Commits.** Format: `type: subject` (or `type(scope): subject` when a scope is genuinely useful).
- **Allowed types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`. No others.
- **Subject line** ≤ 72 characters, **imperative mood**, **lowercase**. Write `add login flow`, not `Added login flow` or `Adds Login Flow`.
- **Never add a `Co-Authored-By` trailer** or any other AI-attribution line. The commit author is the human running the tool — full stop.
- **Always run `git status` before staging** so you know exactly what's about to be committed.
- **Prefer `git add <explicit-paths>` over `git add -A` / `git add .`** to avoid sweeping in secrets, build artifacts, or scratch files.
- **Never commit files matching** `.env*`, `*.pem`, `credentials*`, `*.key`, `*.p12`, or anything that smells like a secret — even when they aren't gitignored. Flag them instead.

## Push

- **Never force-push to `main`.** That includes `git push --force` *and* `git push --force-with-lease`. If history rewriting seems necessary, stop and ask the human; don't decide unilaterally.
- **Always ask before adding or changing a git remote** (`git remote add`, `git remote set-url`).
- **Don't push without explicit instruction** in the current turn. Local commits are fine; `git push` is not.

---

## Examples

✅ Good

```
feat: add picture-in-picture mode for circle shape
fix: stop camera tracks on unmount
docs: explain canvas-piped pip in readme
refactor(useWebcam): move device enumeration to a separate effect
chore: bump next to 15.1.0
```

❌ Bad

```
Added PiP                         # capitalized, past tense, no type
feat: Add Picture-in-Picture      # capitalized subject
update                            # missing type, vague
feat: implement the new picture-in-picture mode for the circle shape with the canvas pipeline    # > 72 chars
fix: typo

Co-Authored-By: Claude <...>      # forbidden trailer
```
