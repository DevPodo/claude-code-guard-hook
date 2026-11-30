# claude-code-guard-hook

A [Claude Code](https://docs.anthropic.com/en/docs/claude-code) `PreToolUse` hook that blocks destructive shell commands before they run.

Claude Code sends every pending tool call to your hook as JSON on stdin. If the hook exits with code **2**, the call is blocked and whatever the hook printed to stderr goes back to Claude, so it can pick a safer approach or ask you. This hook uses that to stop the obvious foot-guns, which matters most when you run Claude unattended (`claude -p`, overnight jobs).

## What it blocks

| Pattern | Why |
|---|---|
| `rm -rf /`, `rm -rf ~`, `rm -rf *` | recursive delete of root, home or everything |
| `git push --force` / `-f` to `main`, `master`, `prod`, `production` | rewriting shared history |
| `git reset --hard` | discards uncommitted work |
| `git clean -f`, `git checkout -- .` | deletes untracked files / local changes |
| `DROP TABLE/DATABASE/SCHEMA`, `TRUNCATE TABLE` | data loss |
| `DELETE FROM x;` with no `WHERE` | deletes every row |
| `curl … \| sh` (or bash, zsh, node, python) | runs a download unseen |
| `chmod 777`, `mkfs`, `dd … of=/dev/…`, fork bombs | system damage |
| `npm/pnpm/yarn publish` | publishing a package |

Everyday commands like `rm -rf node_modules`, `git push origin feature/x` and `DELETE … WHERE id=1` pass through untouched.

## Install

1. Copy `guard-bash.mjs` to `~/.claude/hooks/guard-bash.mjs`.
2. Merge `settings.example.json` into `~/.claude/settings.json`.
   On Windows use the full path, e.g. `node C:/Users/you/.claude/hooks/guard-bash.mjs`.
3. Run the tests: `bash test.sh ~/.claude/hooks/guard-bash.mjs` (15 cases, Node 18+).
4. In a Claude Code session, ask it to run `git reset --hard`. It should be blocked and explain why.

Edit the `BLOCK` list at the top of the file to suit your projects.

## Limits

It's a regex list, not a sandbox. It catches common destructive commands; it won't stop a determined `python -c` that deletes files. Treat it as a seatbelt.

## Write-up

How it works, with the CLAUDE.md rules I use for unattended runs:
[Stop Claude Code from running rm -rf while you sleep](https://dev.to/nathan_falter_a13bee41781/stop-claude-code-from-running-rm-rf-while-you-sleep-a-40-line-pretooluse-hook-2cia)

## More

Generate a matching `CLAUDE.md` for your project with the free [CLAUDE.md Builder](https://devpodo.github.io/claude-md-builder/).


This hook is part of a larger kit with five skills (verify-ui, de-slop, unattended-run, ship-check, sharpen-prompt), two CLAUDE.md templates and a phone notification hook: [Claude Code Ship Kit on Ko-fi](https://ko-fi.com/s/ec132522d2) ($7). The hook here is free and complete on its own.

## License

MIT
