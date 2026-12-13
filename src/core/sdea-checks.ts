// Freshness hints for completed observations only. Never used for approval,
// dispatch, replay or to establish that an operation succeeded.
function gitRead(args: unknown): boolean {
  if (!Array.isArray(args) || !args.every((x) => typeof x === "string"))
    return false;
  const [verb, ...flags] = args[0] === "-C" && args[1] ? args.slice(2) : args;
  if (verb === "status")
    return flags.every((f) =>
      /^(?:-s|-b|-sb|--short|--branch|--untracked-files=no|--porcelain(?:=v[12])?)$/.test(
        f,
      ),
    );
  if (verb === "rev-parse")
    return flags.every((f) =>
      /^(?:HEAD|--short|--verify|--show-toplevel|--abbrev-ref)$/.test(f),
    );
  if (verb === "apply")
    return (
      flags.includes("--check") &&
      flags.every((f) =>
        /^(?:--check|--verbose|--recount|--reverse|-R|--stat|--index|--cached|--whitespace=nowarn|[^-].*)$/.test(
          f,
        ),
      )
    );
  return (
    ["diff", "show", "log", "ls-files", "grep"].includes(verb ?? "") &&
    flags.every((f) =>
      /^(?:--stat|--name-only|--shortstat|--quiet|--decorate|--format=literal|--oneline|--check|--cached|--no-color|--no-ext-diff|-n\d*|-\d+|--|[^-].*)$/.test(
        f,
      ),
    )
  );
}

// Recognize a small set of PowerShell inspection idioms. Reject unknown
// statements, interpolation of commands, redirects and dynamic invocation.
function inspection(script: string): boolean {
  if (/--apply\b|--output\b|--exec\b/i.test(script)) return false;
  if (
    !script.trim() ||
    script.length > 16384 ||
    /[\x60#\u2018-\u201f]/.test(script)
  )
    return false;
  const flat = script
    .replace(/\(Get-Location\)/gi, "cwd")
    .replace(/\$\(Test-Path\s+(?:\$_|"\$\w+\\[\w.\\-]+")\)/gi, "exists")
    .replace(/\$?\(Test-Path\s+(?:'[^'\r\n]*'|\$\w+)\)/gi, "exists");
  if (flat.includes("$(") || /[\x22\x27]--?\w/.test(flat)) return false;
  const commands = flat
    .replace(/'[^'\r\n]*'|"[^"\r\n]*"/g, "literal")
    .replace(
      /\|\s*ForEach-Object\s*\{\s*(?:\$_\.ToString\(\)|literal|\$_)\s*\}/gi,
      "",
    )
    .replace(
      /\(Get-FileHash\s+(\$\w+|literal)\s+-Algorithm SHA256\)\.Hash/gi,
      "Get-FileHash $1",
    )
    .replace(/\(Join-Path cwd (?:literal|\$\w+)\)/gi, "literal")
    .replace(/@\(\s*literal(?:,\s*literal)*\s*\)/gi, "literal")
    .replace(
      /\|\s*Where-Object\s*\{\s*\$_\.ToString\(\)\s+-match\s+literal\s*\}/gi,
      "",
    )
    .replace(/\[Math\]::Min\(\d+,\s*\$\w+\.(?:Count|Length)\)/gi, "0")
    .replace(
      /\bWrite-Output\s*\(literal\s+-f\s*\(\$i\s*\+\s*1\),\s*\$\w+\[\$i\]\)/gi,
      "literal -f ($i+1),$f[$i]",
    )
    .replace(
      /\|\s*ForEach-Object\s*\{\s*(?:Write-Output\s+literal|\$_\.Line\.Trim\(\))\s*\}/gi,
      "",
    )
    .replace(/\bif\s*\(\s*Test-Path\s+(\$\w+|literal)\s*\)\s*\{/gi, ";")
    .replace(
      /\bfor\s*\(\s*\$i\s*=\s*\d+;\s*\$i\s*-l[te]\s*\d+;\s*\$i\+\+\s*\)\s*\{\s*literal\s+-f\s*\(\$i\s*\+\s*1\),\s*\$\w+\[\$i\]\s*\}/gi,
      ";",
    )
    .replace(/\s+2>&1(?=\s|;|$)/g, "")
    .split(/[;|\r\n}]/);
  return commands.every((raw) => {
    const cmd = raw
      .trim()
      .replace(/^\$\w+\s*=\s*/, "")
      .replace(/^&\s+git\s+/i, "git ");
    if (!cmd) return true;
    if (/[^a-zA-Z0-9_$.,:\\/ =-]/.test(cmd)) return false;
    const [verb, ...args] = cmd.split(/\s+/);
    if (verb?.toLowerCase() === "git") {
      // Variables may carry a path, never accept a variable as a flag.
      return (
        gitRead(args) &&
        args.every(
          (arg, i) =>
            !arg.includes("$") ||
            (i === 1 && args[0] === "-C") ||
            (args.includes("--check") && /^\$\w+$/.test(arg)),
        )
      );
    }
    return (
      /^(get-content|get-childitem|get-item|get-location|format-list|get-filehash|select-string|test-path|write-output|select-object|join-path)(?: |$)/i.test(
        cmd,
      ) || /^(literal|\$\w+|exit (?:\d+|\$LASTEXITCODE))$/i.test(cmd)
    );
  });
}

export function inspectionOnly(tool: string, args: Record<string, unknown>) {
  if (tool === "git") return gitRead(args.args);
  const cmd = args.cmd ?? args.command;
  return tool === "exec_command" && typeof cmd === "string" && inspection(cmd);
}

// Inspect the complete returned text before excerpting it. Only negative
// signals are actionable. A zero exit is never proof of the requested goal.
export function checkFailure(tool: string, body: string) {
  if (tool !== "git" && tool !== "exec_command") return;
  let code = "",
    failure = "";
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (
      !code &&
      /^(?:[a-z0-9_]+_)?exit(?:_?code)?\s*[=:]\s*-?0*[1-9]\d*$/i.test(line)
    )
      code = line.slice(0, 100);
    if (
      !failure &&
      /^(?:error:\s*(?:patch failed:|.*patch does not apply|corrupt patch at line)|fatal:)/i.test(
        line,
      )
    )
      failure = line.slice(0, 220);
  }
  return [code, failure].filter(Boolean).join(" · ") || undefined;
}
