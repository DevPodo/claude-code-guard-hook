#!/usr/bin/env node
/* guard-bash.mjs - Claude Code PreToolUse hook for the Bash tool.
 *
 * Claude Code pipes the pending tool call to this script as JSON on stdin.
 * Exit 0 lets the command run. Exit 2 blocks it, and whatever we print to stderr is
 * shown to Claude so it can pick a safer approach.
 *
 * Edit BLOCK to taste. Patterns are matched against the full command string.
 */

const BLOCK = [
  [/\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(\/|~|\$HOME|\*)(\s|$)/i, "recursive delete of /, ~ or *"],
  [/\brm\s+-[a-z]*f[a-z]*r[a-z]*\s+(\/|~|\$HOME|\*)(\s|$)/i, "recursive delete of /, ~ or *"],
  [/\bgit\s+push\b.*(--force\b|--force-with-lease\b|\s-f\b).*\b(main|master|production|prod)\b/i, "force-push to a protected branch"],
  [/\bgit\s+push\b.*\b(main|master|production|prod)\b.*(--force\b|\s-f\b)/i, "force-push to a protected branch"],
  [/\bgit\s+reset\s+--hard\b/i, "git reset --hard discards uncommitted work"],
  [/\bgit\s+clean\s+-[a-z]*f/i, "git clean -f deletes untracked files"],
  [/\bgit\s+checkout\s+--\s+\./i, "git checkout -- . discards all local changes"],
  [/\bdrop\s+(table|database|schema)\b/i, "DROP TABLE/DATABASE/SCHEMA"],
  [/\btruncate\s+table\b/i, "TRUNCATE TABLE"],
  [/\bdelete\s+from\s+\w+\s*(;|$)/i, "DELETE without a WHERE clause"],
  [/\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(sh|bash|zsh|node|python3?)\b/i, "piping a download straight into a shell"],
  [/\bchmod\s+(-R\s+)?777\b/i, "chmod 777"],
  [/\bmkfs(\.\w+)?\b|\bdd\s+if=.*\bof=\/dev\//i, "formatting or overwriting a disk"],
  [/:\(\)\s*\{\s*:\|:&\s*\};:/, "fork bomb"],
  [/\b(npm|pnpm|yarn)\s+publish\b/i, "publishing a package"],
];

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let cmd = "";
  try {
    const input = JSON.parse(raw || "{}");
    cmd = String(input?.tool_input?.command ?? "");
  } catch {
    process.exit(0); // unreadable input: don't get in the way
  }
  for (const [re, why] of BLOCK) {
    if (re.test(cmd)) {
      process.stderr.write(
        `Blocked by guard-bash: ${why}.\n` +
          `Command: ${cmd}\n` +
          `Find a safer way, or ask the user to run this one themselves.\n`
      );
      process.exit(2);
    }
  }
  process.exit(0);
});
