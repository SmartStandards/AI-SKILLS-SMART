---
name: visualstudio-integrated-ai-pitfalls-troubleshooting
description: Pitfalls and proven self-healing procedures for AI agents running inside Visual Studio (Copilot agent mode and similar IDE-hosted agents) - hanging or stuck terminal sessions (runaway IDE-hosted PowerShell hosts, background sessions that ignore stop signals), liveness probes, diagnosing and killing only the culprit process without restarting Visual Studio, NuGet restore / network hangs caused by unreachable or authenticated package feeds, file tool failures ("Could not get text view from file path"), solution (.sln) edits that file tools cannot perform, stale solution state in the IDE build tool after external changes, and safe command patterns (background + polling, bounded output, no parallel terminal calls, no self-started GUI or web hosts). Load whenever a terminal command, build, restore, file creation or solution change inside Visual Studio hangs, fails sporadically or behaves inconsistently, and before proposing an IDE restart.
metadata:
	version: "2026-12-10"
---

# Visual Studio Integrated AI - Pitfalls and Troubleshooting

This general skill collects pitfalls observed when an AI agent works inside Visual Studio through IDE-provided tools (terminal, build, file creation/editing, test runner), together with proven recovery procedures. The guiding principle: **heal the environment selectively instead of asking the user to restart Visual Studio.** A restart loses session context and is only the last resort after the procedures below failed.

## 1. Quick Reference

| Symptom | Most likely cause | Proven solution |
| --- | --- | --- |
| Every terminal command hangs, even `echo` | A runaway IDE-hosted PowerShell session blocks the executor | Section 2: liveness probe, find the CPU-burning `powershell.exe`, kill only that PID |
| Background session stays `running` after a stop signal | The tool's stop signal does not reach the stuck process | Ignore the stale tracking entry after healing; it is harmless (section 2.4) |
| `dotnet restore` / build / `Invoke-WebRequest` hangs | Unreachable or authenticated package feed, invisible credential prompt, network block | Section 3: never retry network in foreground; offline flags; background + timeout |
| `create_file` fails with "Could not get text view from file path" | Sporadic editor/text-buffer problem for that path (often project files) | Section 4.1: retry with a fresh path or write the file via terminal |
| File tools cannot change `*.sln` | Solution files are owned by the IDE solution model | Section 4.2: `dotnet sln add` in a background command |
| IDE build tool: "Project ... was not found in the current solution" | The IDE has not reloaded the externally changed `.sln` | Section 4.3: build via CLI or ask the user to reload the solution |
| Output ends abruptly / only the tail is visible | Tool truncates long output (about 4,000 characters, tail kept) | Section 5: bound output (`Select-Object -Last`, `-v:q`, `Out-String -Width`) |
| GUI app or web host started by the agent never returns | Long-running host blocks the terminal | Section 5: build only; let the user start and test it manually |

## 2. Stuck Terminal Executor - Self-Healing Without IDE Restart

### 2.1 Recognize the pattern

- A first command (often a network or restore operation) hangs.
- Afterwards even trivial offline commands (`echo "PING"`) never return and produce zero output.
- A stop signal for the background session reports "stop signal sent but process has not exited yet" and the session stays `running`.

Wrong conclusions to avoid: "NuGet is the problem" (it may only have been the trigger) and "the terminal is unusable, restart Visual Studio" (usually a single host process is the culprit).

### 2.2 Liveness probe

Run one minimal **foreground** command. The IDE frequently spawns a fresh PowerShell host for it:

```powershell
$PID
```

If it returns a process id, the executor works again and diagnostics can run. Do not fire several probes in parallel or in quick succession; one probe, then evaluate.

### 2.3 Find the culprit

List the IDE-hosted PowerShell hosts and their CPU time. A runaway host shows extreme accumulated CPU time (thousands of seconds) that keeps growing:

```powershell
$ids = (Get-CimInstance Win32_Process -Filter "Name='powershell.exe'").ProcessId; Get-Process -Id $ids | Select-Object Id, StartTime, CPU, @{n='Threads';e={$_.Threads.Count}} | Format-Table -AutoSize
```

Also check for hanging children (e.g. `dotnet.exe`, `MSBuild.exe`, `nuget.exe`) of these hosts:

```powershell
$ids = (Get-CimInstance Win32_Process -Filter "Name='powershell.exe'").ProcessId; Get-CimInstance Win32_Process | Where-Object { $ids -contains $_.ParentProcessId -and $_.Name -ne 'conhost.exe' } | Select-Object ProcessId, ParentProcessId, Name, CommandLine
```

IDE-hosted hosts are recognizable by a command line starting with `powershell.exe -NoExit -Command "& { Import-Module ...Microsoft.VisualStudio...`.

### 2.4 Kill only the culprit and verify

Confirm the CPU growth, then kill exactly that PID. Never kill the current host (`$PID`), Visual Studio itself, or all PowerShell processes:

```powershell
$p = Get-Process -Id <PID>; $c = $p.CPU; Start-Sleep -Seconds 2; $p.Refresh(); "CPU delta: " + ($p.CPU - $c); Stop-Process -Id <PID> -Force
```

Verify by launching a trivial **background** command and polling it; it must complete with exit code 0. A previously stuck session may stay listed as `running` in the tool's session list - this stale tracking entry is harmless and can be ignored.

### 2.5 Prevention

- Run every command that may take long or touch the network as a background command and poll its output with a wait time; a hang then stays isolated and can be stopped or killed by PID.
- Never run terminal commands in parallel.
- Do not repeat the same hanging strategy; switch to specialized tools (build tool, file tools) or diagnose first, and report progress briefly to the user.

## 3. NuGet Restore and Network Hangs

- Unreachable, authenticated or private package feeds configured in `NuGet.Config` can block restore (e.g. an invisible credential-provider prompt). The warning `NU1900` ("Error occurred while getting package vulnerability data: Unable to load the service index for source ...") identifies the unreachable feed.
- Do not retry network operations (restore, `Invoke-WebRequest`, package probes) in the foreground. Use background commands and short timeouts, and stop after the first confirmed failure.
- Builds can still succeed offline when all packages are already in the global packages folder; add `-p:RestoreIgnoreFailedSources=true` to tolerate unreachable feeds.
- If a required package is not in the local cache and no feed is reachable, do not work around it with temporary probe projects that end up in the solution; create the project without the package reference (placeholder comment), tell the user, and continue with dependency-free parts.
- Check the local cache offline: `Get-ChildItem "$env:USERPROFILE\.nuget\packages" -Directory | Where-Object Name -match '<pattern>'`.

## 4. File, Project and Solution Tool Pitfalls

### 4.1 "Could not get text view from file path"

- Occurs sporadically when creating files through the IDE file tool, observed especially for `*.csproj`; repeated attempts with the same path keep failing.
- Remedies, in order: create the file under a fresh path (and rename later via terminal), or write it with PowerShell (`Set-Content -Encoding UTF8`) once the terminal is healthy.
- Afterwards verify that the file really exists and that no half-created duplicate was left behind.

### 4.2 Solution file changes

- File editing tools typically cannot modify `*.sln`. Use the CLI in a background command and poll: `dotnet sln <solution>.sln add <project>.csproj`.
- If `dotnet sln` hangs, the cause is usually the stuck executor (section 2), not the command itself.

### 4.3 Stale solution state in the IDE build tool

- After an external `.sln` change the IDE build tool reports "Project '...' was not found in the current solution" until the IDE reloads the solution.
- Validate with a CLI build in the background instead (`dotnet build <project>.csproj -nologo -v:q`), and ask the user to confirm the reload prompt or reopen the solution. Never claim an IDE build was green when only the CLI build ran.

## 5. Safe Command Patterns

- **Background + polling** for anything that may exceed a few seconds; foreground only for short, offline, deterministic commands.
- **Bounded output**: the tool keeps only the tail of long output (about 4,000 characters). Use `| Select-Object -Last 20`, `-v:q`, `Format-Table -AutoSize | Out-String -Width 260`, and substring long command lines.
- **One command at a time**, no multi-line strings; separate statements with `;`.
- **No self-started GUI apps or long-running hosts** (WebView2/desktop apps, ASP.NET Core services via `dotnet run`): they block the terminal. Build only, use in-memory tests (e.g. TestServer) and give the user concrete manual start and test steps.
- **Report honestly**: state what was verified (exit codes, test counts) and what was not.

## 6. Escalation

If a culprit process cannot be identified, killing it does not restore the executor, or the IDE tools themselves (not the terminal) stop responding, explain the observations to the user and only then propose closing the affected terminal window or restarting Visual Studio.
