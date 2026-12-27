---
name: smart-solution-and-project-structure
description: Repository conventions and the ASP.NET Core hosting template of the SmartStandards landscape - default branch master, default license (MIT + Commons Clause), repository layout (README, LICENSE, AGENTS.md, CLAUDE.md, .editorconfig, .agents/skills, /doc structure, changelog.md), .NET names without vendor prefix, .sln folder layout, dist build output layout (dist/Shared/<tfm>, dist/Test/<tfm>, runnable artifacts flat in dist/<ArtifactName>, peer dependencies in Shared, CopySharedDist for plugins), the SmartStandards.AspNetCoreTemplate startup pattern (Program.Main, LaunchProfileHelper, branch-specific appsettings), exposure levels as launch profiles (Private, Internal, Public) and setting ProdMode instead of IsDevelopment. Use when creating a repository or solution, reviewing root files, /doc or .sln structure, writing Program.Main or launchSettings.json, choosing output paths, adding plugins to a host, or when a service behaves differently in Visual Studio vs. as EXE. Snapshot; escalate upstream for library.
---

# Solution and Project Structure (Snapshot)

<!-- Layer 1 - Domain Overview -->

How SmartStandards repositories and hosts are structured and started. This skill covers the basic repository conventions (default branch, license, naming; see `Repository Conventions`), the repository and documentation layout of standalone solutions (see `Repository Layout of Standalone Solutions`), the layout of .NET solutions (see `Solution Layout (.NET)`), the ASP.NET Core hosting template and the design of launch profiles and configuration files (see `Launch Profile and Configuration Design`). All sections except the hosting template are landscape conventions, not snapshots of an upstream repository. Code-level details of shared projects are not covered here - read the `most-important-details-for-*` skill of the respective repository.

- Libraries / repositories in scope: `AspNetCoreTemplate` (package `SmartStandards.WebApiDependencies`); reference solution for the solution layout: `ComponentDiscovery`
- Use for: creating a new repository or solution, reviewing the root files, the `/doc` folder or the `.sln` structure, `Program.Main` of a SmartStandards-style Web API, launch profiles for directly started EXEs, the designed state of `launchSettings.json` and the appsettings files, branch-specific configuration files
- Out of scope: UJMW, SmartAmbience and logging internals (only wired by the template) - see `smart-http-remoting-standard`, `smart-dataflow-and-ambience`; project file contents - see `dotnet-sdk-style-project-files`; versioning and `.nuspec` contents - see `nuget-semantic-versioning-kvu`
- Bringing a whole solution up to date (target frameworks, renames, nuspec, conformance check against this skill): follow the general skill `refactoring-processes`

<!-- Layer 2 - Cached Essentials -->

## Snapshot Status

- Snapshot date: 2026-12-17
- Synchronized against: AspNetCoreTemplate @ 6b4dc24 + working tree (package 10.0.20 + `ProdMode` / exposure levels, upcoming)
- Staleness thresholds: fresh < 90 days, aging 90-180 days, stale > 180 days
- Volatility: low

Apply the alarm logic from `smart-skill-maintaining-guidelines` before relying on this snapshot.

## Core Concepts

- A directly started EXE ignores `Properties/launchSettings.json` and falls back to ASP.NET Core defaults (`http://localhost:5000`, environment `Production`). `LaunchProfileHelper` applies a profile itself when the EXE gets `LaunchProfile=<name>` (name or zero-based index; unknown name or index throws).
- Only two profile values are applied: the environment (`ASPNETCORE_ENVIRONMENT`, fallback `DOTNET_ENVIRONMENT`) and the URLs (`applicationUrl`, split at `;`). Other `environmentVariables`, `commandName`, `launchBrowser`, `launchUrl`, `iisSettings` are ignored.
- `launchSettings.json` is searched relative to the helper assembly (`./`, `./Properties/`, `../Properties`, `../../Properties`); copy `Properties/launchSettings.json` to the output directory.
- `AddBranchSpecificConfigurationFiles()` adds optional `appsettings.<Branch>.json` and `appsettings.<Environment>.<Branch>.json` (branch via `git rev-parse --abbrev-ref HEAD`). They are appended after `CreateBuilder` and therefore override environment variables and command-line arguments. Without Git (normal on servers) nothing is added.
- `SmartStandardsCheapInitializer.OnConfigureServices` / `OnRunApplication`: default wiring of logging, controllers, UJMW, SmartStandards-flavored Swagger, static files, `UseAmbientFieldAdapterMiddleware`, developer exception page via `UseDeveloperExceptionPageUnlessProdMode` (idempotent, normally already applied by `Program.Main`), HTTPS redirection, permissive CORS, authorization, `MapControllers`.
- `config.IsProdMode(environment)` (`SmartStandardsProdModeExtensions`) is the explicit replacement for `IsDevelopment()`: setting `ProdMode` wins; if missing, `Development`, `Dev`, `Local`, `Internal`, `Private` (case-insensitive) mean `false`, everything else `true`. See `Exposure Levels and ProdMode`.

## Typical Usage

Order: environment before `CreateBuilder`, branch files before the configuration is consumed.

```csharp
string explicitLaunchProfile = null;
LaunchProfileHelper launchProfileHelper;
if (LaunchProfileHelper.TryPickLaunchProfileFromCommandlineArgs(args, out explicitLaunchProfile)) {
  launchProfileHelper = LaunchProfileHelper.CreateForCurrentLaunchsettingsJson();
}
else {
  launchProfileHelper = LaunchProfileHelper.CreateEmpty();
}
WebApplicationBuilder builder;
if (launchProfileHelper.TryGetAspEnvironmentNameFromLaunchProfile(explicitLaunchProfile, out string aspEnvironmentName)) {
  builder = WebApplication.CreateBuilder(new WebApplicationOptions { Args = args, EnvironmentName = aspEnvironmentName });
}
else {
  builder = WebApplication.CreateBuilder(args);
}
builder.AddBranchSpecificConfigurationFiles();
if (launchProfileHelper.TryGetUrlsFromLaunchProfile(explicitLaunchProfile, out string[] explicitUrls)) {
  builder.WebHost.UseUrls(explicitUrls);
}
builder.ApplyDevelopmentDefaultsUnlessProdMode();
// ... OnConfigureServices(builder.Services, config);
WebApplication app = builder.Build();
app.UseDeveloperExceptionPageUnlessProdMode(config);
app.UseDefaultFiles();
// ... OnRunApplication(...); app.Run();
```

## Quick Troubleshooting

| Symptom | Likely cause | Quick check |
| --- | --- | --- |
| EXE listens on port 5000 / runs as `Production` | No `LaunchProfile=` argument, or helper not used in `Program.Main` | Command line; startup pattern above |
| Startup throws "no launchSettings.json file found" | File not copied to output directory | Copy-to-output setting of `Properties/launchSettings.json` |
| Throws although `throwIfNotFound: false` | Known defect in 10.0.14 (internal lookup throws) | Fix upstream; do not work around in consuming code |
| Plugin or one of its dependencies missing at runtime (`FileNotFoundException`, type not found by name) | Artifact lacks `CopySharedDist`, the plugin is not built before the artifact, or the plugin library does not copy its peer dependencies into `Shared` | `Build Output Layout (dist)`: copy target, solution project dependencies, `CopyLocalLockFileAssemblies` of the plugin |
| Environment variable / CLI override seems ignored | A branch file overrides it | Look for `appsettings.<Branch>.json` in the checkout |
| Branch file not applied | Branch name contains `/`, detached HEAD, or no Git | `git rev-parse --abbrev-ref HEAD` |
| With profile `Private` / `Internal`: Swagger, diagnostics or developer exception page missing | Code depends on `IsDevelopment()` (only true for `Development`), or `ProdMode` is set explicitly to `true` | Replace `IsDevelopment()` / `IsProduction()` by `config.IsProdMode(environment)`; check `ProdMode` in all appsettings files incl. branch files |
| Startup throws because `ProdMode` is `true` while the environment is `Development` | Guard: the framework would silently enable development behavior | Set `ProdMode` to `false` (never `true` in `appsettings.Development.json`) or find out why the environment is `Development`; prefer the exposure level names |
| `Private` / `Internal` host fails at `Build()` with DI validation errors | `ApplyDevelopmentDefaultsUnlessProdMode` enables `ValidateOnBuild` / `ValidateScopes` for `ProdMode = false` | Fix the registration (same as under `Development`) |
| WebView2 desktop host (in-memory, `WebViewAspNetCoreAdapter`): UI freezes on long requests, SignalR only long-polls | No WebSockets through `WebResourceRequested`; requests are dispatched on the UI thread | Short polling, native push via `PostWebMessageAsJson`; upstream skill, section "WebView2Template" |
| WebView2 desktop host: `window.open` opens nothing new, right mouse button shows the browser menu | Adapter swallows new windows and enables default context menus | Open windows natively from the host; disable `AreDefaultContextMenusEnabled` after `Attach`; upstream skill, section "WebView2Template" |

## Launch Profile and Configuration Design

Landscape convention (user decisions 2026-10-21, revised 2026-12 to exposure levels and `ProdMode`); it applies to every SmartStandards-style ASP.NET Core host and is part of bringing a solution up to date (`refactoring-processes`, aspect D). Leading source: upstream skill of `AspNetCoreTemplate`, section "Exposure Levels, Launch Profiles and `ProdMode`".

### Exposure Levels = Launch Profiles

The **exposure level** is the shared mental model for "which world am I working in". It applies equally to addressing data backgrounds (databases) and services (endpoint resolving), and it is the name of the launch profile and of the ASP.NET Core environment.

| Exposure level | Meaning | Data background | Services | `ProdMode` default |
| --- | --- | --- | --- | --- |
| `Private` | Only on my machine (default profile of a developer). | Private (local) database, may break at any time. | Started locally; unknown targets fail loudly instead of falling back. | `false` |
| `Internal` | Shared work at lab level, no functional guarantee. | Shared development database. | Shared development/lab infrastructure. | `false` |
| `Public` | What end users work with ("the one" original of the deployed system). | Productive / standard database. | Productive infrastructure. | `true` |

- Further, explicitly named levels are allowed; they count as `ProdMode = true` unless configured otherwise.
- A deliberately split semantic target uses a dot suffix (`<Target>@Public.Common`); the location with the most movement, addressed automatically, gets the name without suffix (design decision per target).

### Exposure Levels and ProdMode

`IsDevelopment()` recognizes exactly one environment name, but "development" is 1:n (`Private` and `Internal` are both development). Therefore every development-only capability is bound to the explicit top-level setting `ProdMode`, evaluated by `config.IsProdMode(environment)`:

1. Setting present -> its value (`true` / `false`, case-insensitive; anything else throws at startup).
2. Setting missing -> `false` for `Development`, `Dev`, `Local`, `Internal`, `Private` (case-insensitive), `true` for every other environment, including `Production` and a missing name (fail-safe).

- Do not call `IsDevelopment()` / `IsProduction()` in application code. `Local` and `Dev` are accepted only as legacy names.
- `app.UseDeveloperExceptionPageUnlessProdMode(config)` directly after `Build()` (idempotent).
- **Guard:** `ProdMode = true` with the environment `Development` (`IsDevelopment()` true) throws at startup; `ProdMode: true` in `appsettings.Development.json` is therefore forbidden.
- `builder.ApplyDevelopmentDefaultsUnlessProdMode()` (canonical `Program.Main`, before `OnConfigureServices`) applies the builder-phase defaults that ASP.NET Core binds to `Development` - DI validation (`ValidateScopes` / `ValidateOnBuild`), user secrets, static web assets - to every environment with `ProdMode = false`. Only the implicit developer exception page for `Development` stays framework-controlled (harmless thanks to the guard).
- WebView2 hosts (`WebViewAspNetCoreAdapter`) hard-code the environment `Development`; `ProdMode: true` throws there.

### Rules for `Properties/launchSettings.json`

- **Profile name = environment name = exposure level**, exactly (`Private` selects `appsettings.Private.json`); no mapping table.
- **Profiles:** `Private` first (default for `dotnet run` and fresh checkouts), then `Internal`. `Public` only if a developer really must run locally against the productive world (normally deployed hosts only).
- **Only `commandName: "Project"` profiles.** No IIS Express profile, no `iisSettings` block, no profiles named after the project or service (e.g. `DemoWebService`). Other launch targets (Docker, WSL) only when the solution really uses them - ask.
- **No branch words** in profile or environment names: no `Develop`, `Dev`, `Main`, `Master`, `Release`, `Feature`, or similar. Branch-dependent settings go into `appsettings.<Branch>.json` / `appsettings.<Environment>.<Branch>.json`.

- **URLs:** keep the existing ports of the service; all profiles of a service normally use the same `applicationUrl`.
- **`environmentVariables`** contains only `ASPNETCORE_ENVIRONMENT`. Further variables are ignored by `LaunchProfileHelper` (see `Core Concepts`) and would make a Visual Studio start differ from an EXE start; put such values into the appsettings files. `launchBrowser` / `launchUrl` are allowed (Visual Studio only).
- **Starting the EXE outside Visual Studio** (launcher tools, scripts): pass `LaunchProfile=<name>` by name, not by index, so reordering profiles cannot switch the environment.

```json
{
  "profiles": {
    "Private": {
      "commandName": "Project",
      "launchBrowser": true,
      "launchUrl": "swagger",
      "applicationUrl": "https://localhost:44301;http://localhost:44300",
      "environmentVariables": { "ASPNETCORE_ENVIRONMENT": "Private" }
    },
    "Internal": {
      "commandName": "Project",
      "launchBrowser": true,
      "launchUrl": "swagger",
      "applicationUrl": "https://localhost:44301;http://localhost:44300",
      "environmentVariables": { "ASPNETCORE_ENVIRONMENT": "Internal" }
    }
  }
}
```

### Configuration Files

| File | Content |
| --- | --- |
| `appsettings.json` | Base configuration for deployment. **No local connection strings**: if a connection string is missing during development, startup must fail instead of silently using a deployment value. |
| `appsettings.Private.json` / `appsettings.Internal.json` | Values of the exposure level, e.g. local databases vs. endpoints of the shared lab infrastructure. Set `ProdMode` only to deviate from the default. |
| `appsettings.<Branch>.json` / `appsettings.<Environment>.<Branch>.json` | Optional, branch-dependent values (e.g. one database per branch); override everything above (see `Core Concepts`). Preferred over additional profiles. |

- Deployed hosts are not configured via launch profiles; the hosting environment (e.g. `web.config`, environment variables) sets the environment (e.g. `Production` -> `ProdMode` default `true`), and branch files are not applied without Git.
- Migration of older hosts: rename `Development` / `Local` -> `Private` and `Infra` -> `Internal` (profiles and appsettings files), replace `IsDevelopment()` by `IsProdMode`, adopt the two `...UnlessProdMode` calls of the canonical `Main`.

## Repository Conventions

Landscape convention (user decision 2026-10-23); applies to every repository of the landscape.

### Default Branch

- **`master`** is the default branch of every repository. Agents work on the repository's existing default branch and never create `main`.
- **First push of an empty repository goes to `master`.** GitHub makes the first pushed branch the default branch, so pushing `main` (or a feature branch) first silently changes the default. Agent environments often cannot change repository settings afterwards (e.g. cloud sessions); pushing `master` first makes that unnecessary.
- KVU's ignore list `master;main;rel-*` only tolerates `main`; it is no recommendation (see `nuget-semantic-versioning-kvu`).

### License

- **Default for new open-source repositories: MIT + Commons Clause** (`LICENSE` = MIT license text followed by the Commons Clause condition). Name it in the README `License` section.
- Existing repositories keep their license. Never change a license, and never deviate from the default for a new repository, without asking.
- In `.nuspec` files, MIT + Commons Clause has no SPDX expression; ship the license file instead (see `nuget-semantic-versioning-kvu`, section 4).

### No Vendor Prefix in .NET Names

- The vendor (GitHub owner or publisher, e.g. `KornSW`) never appears in solution names, project folders, project file names, assembly names, root namespaces or package ids: `src/Example.Product.net10.0/Example.Product.net10.0.csproj`, not `Vendor.Example.Product.net10.0.csproj`.
- The vendor appears only in package metadata (`authors`, `owners`, `copyright`) and in the repository URL. Package id = assembly name (see `dotnet-sdk-style-project-files`, section 3).
- **`SmartStandards.*`** is the established product-family prefix of the packages in repositories owned by `SmartStandards` (e.g. `SmartStandards.AiSupport`, `SmartStandards.Logging`). Existing names stay. Never introduce it, or any other organization name, in repositories of other owners. Whether new `SmartStandards` repositories keep the prefix is not decided yet; ask.
- Renaming existing assemblies, namespaces or package ids is breaking; record it in `doc/work/tech-debt.md` instead (see `refactoring-processes`).

## Repository Layout of Standalone Solutions

Landscape convention (user decision 2026-10-21), not a snapshot of an upstream repository; it applies to every Git repository that holds one standalone solution. It supersedes the older numbered layout (`1-requirements.md`, `2-architecture.md`, `3-quickstart.md`, `ideas.md`).

```text
/
├── README.md                     # mandatory entry point
├── LICENSE                       # mandatory in open-source repositories
├── AGENTS.md                     # mandatory, prepared for agents
├── CLAUDE.md                     # mandatory, only "@AGENTS.md"
├── .editorconfig                 # mandatory, identical mirror of the leading version
├── .agents/skills/
│   ├── include-additional-mandatory-skills/   # copy (or the organization twin)
│   └── most-important-details-for-<repo>/     # project skill
├── doc/
│   ├── requirements.md           # goals, audiences, requirements, non-goals
│   ├── architecture.md           # high-level structure, components, data flows
│   ├── quickstart.md             # task-oriented getting started
│   ├── ecosystem.md              # relevant incoming / outgoing dependencies
│   ├── changelog.md              # KVU, see below
│   ├── versioninfo.json          # KVU
│   ├── <topic>.md                # optional further specifications / topic documents
│   ├── assets/                   # optional images for the documents
│   ├── decisions/
│   │   └── decision-<title>.md   # one decision with its rationale
│   ├── epics/
│   │   └── epic-<title>.md       # new ideas, one file per epic
│   └── work/
│       ├── backlog.md            # planned to-dos
│       └── tech-debt.md          # known technical / design debt
└── <source folders, e.g. dotnet/>
```

Rules:

- **Repositories without code** (e.g. pure documentation or skill repositories): `/doc` and the files inside it are optional, as are `.editorconfig` and the KVU files. `README.md`, `LICENSE` (open source), `AGENTS.md`, `CLAUDE.md` and `.agents/skills/` stay mandatory. Whatever exists must follow this structure.
- **No numeric prefixes** in `/doc`. Rename `1-requirements.md` -> `requirements.md`, `2-architecture.md` -> `architecture.md`, `3-quickstart.md` -> `quickstart.md` and update all links (README, other documents, project skill) in the same change.
- **Only documents with clear semantics** in `/doc`; no `README.*` there (merge its content into `architecture.md` or a topic document). Further documents are allowed when they are clear specifications or topic documents (e.g. `api.md`, `configuration.md`, `oauth-server-pkce.md`); they are named in English, lower case with hyphens, and are linked from the README.
- **Images and similar media** for the documents live in `doc/assets/`.
- **Not in `/doc` as loose files:**
  - AI skill content (e.g. `[AI-Skill] *.md`) -> `.agents/skills/<name>/SKILL.md` in Agent Skills format;
  - hand-over notes, refactoring plans and other working notes -> `epics/`, `work/backlog.md` or `decisions/`, depending on their content;
  - drafts, parallel versions and backups (`*.v1.md`, `*OLD*`, `*(backup)*`, `*DRAFT*`) -> merge into one current document (the history lives in Git); undecided drafts -> `epics/`;
  - one-off submission drafts or issue texts -> remove once obsolete, or keep the substance in a clear specification.
- **Generated release artifacts** may live in `/doc` next to `changelog.md` and `versioninfo.json` when tooling requires the location (e.g. `<slug>.update.json` and `<slug>.updater-prefix.txt` of the WordPress release flow, see `nuget-semantic-versioning-kvu`).
- **Other technical artifacts** currently found in `/doc` (e.g. tool binaries, pipeline exports, install scripts) are tolerated for now and left alone; they are not moved as part of a refactoring until a rule exists.
- **`.github/`**: workflows as needed; a `copilot-instructions.md` contains only a pointer to `AGENTS.md` (like `CLAUDE.md`); issue / pull request templates are optional.
- **`changelog.md` is left alone** apart from the KVU rules: agents may only add conformant entries below `## Upcoming Changes` (see `nuget-semantic-versioning-kvu`).
- **New repositories with code** contain `doc/changelog.md` (standard header, `## Upcoming Changes` with `*(none)*`, no release block) and a matching `doc/versioninfo.json` (`0.0.0`) from the first commit on; templates in `nuget-semantic-versioning-kvu`, section 1.
- **`ecosystem.md`** describes outgoing dependencies (libraries / services this repository builds on) and incoming ones (known consumers), but only
  1. entries that really matter for understanding or classifying this repository, and
  2. entries whose visibility is not narrower than this repository's: open-source repositories name only open-source dependencies and consumers; in an organization context, internal consumers may be named as well.
- **`epics/epic-<title>.md`**: new ideas and larger concepts that are not active requirements yet (replaces `ideas.md`; lower-case, hyphenated title). Nothing in it is implemented without explicit commitment; accepted parts move into `requirements.md` and `work/backlog.md`.
- **`decisions/decision-<title>.md`**: one significant decision per file (architecture, technology, deliberate deviations such as "not renamed because ..."): context, decision, alternatives considered, consequences, date. `architecture.md` describes the resulting structure and links the relevant decisions; a decision that gets replaced stays and links its successor.
- **`work/backlog.md`**: clearly planned to-do list; entries may link to epics. **`work/tech-debt.md`**: known technical and design debt (deviation, why not fixed, proposed resolution); this is also where structural deviations found during refactorings are recorded.
- **Root `README.md`** (mandatory), default outline - omit sections without value, never copy the explanations:

  ```markdown
  # <Project name>
  <one or two paragraphs: what it is and does>
  ## Motivation          <!-- problem it solves -->
  ## Examples            <!-- a few concise usage examples -->
  ## Differentiation     <!-- only if relevant alternatives exist -->
  ## Documentation       <!-- relative links to every file directly in /doc, plus decisions/, epics/ and work/ -->
  ## License             <!-- open source: name the license, link LICENSE -->
  ```

  The documentation section links every file that lives directly in `/doc` (relative links), in the order requirements, architecture, quickstart, ecosystem, further documents, changelog, then the `decisions/`, `epics/` and `work/` folders.
- **`LICENSE`** in the root of every open-source repository; default and rules in `Repository Conventions`.
- **`AGENTS.md`** in the root, short: points agents to `.agents/skills/include-additional-mandatory-skills/SKILL.md` (or the organization twin) as the mandatory entry, to the project skill `most-important-details-for-<repo>` and to `/doc`. **`.agents/skills/`** contains the copy of `include-additional-mandatory-skills` (organization repositories: only the twin) and the project skill.
- **`CLAUDE.md`** in the root contains only the import line `@AGENTS.md`, so tools reading `CLAUDE.md` and tools reading `AGENTS.md` get the same instructions. Content goes into `AGENTS.md`, never into `CLAUDE.md`.
- **`.editorconfig`** in the root is an identical mirror of the leading version in `csharp-coding-standards` (`assets/.editorconfig`, header with version). Never edit the mirror; repository-specific deviations go into a nested `.editorconfig` without `root = true`. Older copies in sub-folders (e.g. `dotnet\.editorconfig`) are replaced by the root mirror; their deviating rules are reviewed and either dropped or kept in a nested file.
- `README.md` and everything in `/doc` are written in English.

## Solution Layout (.NET)

Landscape convention (user decision 2026-10-23). Reference solution: `ComponentDiscovery` @ `a159ddb` (`dotnet/ComponentDiscovery.sln`); its `.nuspec` files carry known debt (see `nuget-semantic-versioning-kvu`, section 4).

Virtual solution folders (names lower case, except `Solution Items`):

```text
Solution Items      ..\doc\changelog.md, <Package>.nuspec (one per package)
src                 shared projects (.shproj) and all non-target projects (applications, hosts, tools)
  targets           target shells per framework (<Name>.net48 / .net8.0 / .net10.0)
tests               test projects
```

Physical layout:

```text
dotnet/
├── <Solution>.sln
├── <Package>.nuspec              # one per package, standalone, see nuget-semantic-versioning-kvu
├── PackageIcon.png
├── src/
│   ├── <Name>/                   # shared project (.shproj + .projitems) with the code
│   ├── <Name>.net48/             # target shells, flat next to the shared project
│   ├── <Name>.net8.0/
│   ├── <Name>.net10.0/
│   └── <Application>/            # hosts, tools
├── tests/
│   └── <Name>.Tests/
└── dist/                         # build output, see Build Output Layout (dist)
    ├── Shared/<tfm>/             # packaged / shared libraries (+ their peer dependencies)
    ├── Test/<tfm>/               # test projects, never deployed
    └── <ArtifactName>/           # runnable bundle per Web API / EXE (no <tfm> subfolder)
```

- **`changelog.md` is always a solution item** (`..\doc\changelog.md`), so the pending changes are visible in the IDE. Every `.nuspec` is a solution item, too.
- **`targets`** exists whenever a library is multi-targeted via a shared project plus target-framework shells. The shells carry no own code; nesting them in `targets` keeps the solution focused on the shared project. `targets` is **only virtual**: physically the shells stay flat next to the shared project in `src/`.
- **`tests`** is the folder name, physically and virtually. Older repositories using `test/` (e.g. `AiSupport`) are a tolerated deviation; renaming the physical folder is a separate plan item of `refactoring-processes`.
- Applications, tools and test projects are not packaged (`IsPackable` false, no `.nuspec`); every multi-targeted library is published as one package containing all targets (see `nuget-semantic-versioning-kvu`, section 4).

### Build Output Layout (dist)

Landscape convention (user decisions 2026-10-24, extended 2026-11-30, revised 2026-12-01). Below `dist` there is always exactly one intermediate level that groups the output into **artifacts**. Only the two well-known library-like artifacts are split by target framework: `dist/Shared/<tfm>/` and `dist/Test/<tfm>/`. Runnable artifacts have **no** target framework subfolder: `dist/<ArtifactName>/`. Each artifact folder is something that is shipped or handled as one unit. No further levels exist (no `dist/<Artifact>/<Sub>/<tfm>/`, no `<tfm>` directly below `dist`). Project file implementation: see `dotnet-sdk-style-project-files`, sections 4 and 6.

```text
dist/
├── Shared/                       # well-known: libraries / APIs
│   ├── net8.0/                   # -> NuGet (lib/net8.0) + common base libraries
│   └── net10.0/
├── Test/                         # well-known: test projects
│   └── net10.0/
├── WebApi/                       # example: runnable artifact (flat, no <tfm>)
└── ToolA/                        # example: runnable artifact (flat, no <tfm>)
```

| Artifact | Who builds into it | Content |
| --- | --- | --- |
| `Shared` (well-known) | Libraries / APIs: a) shipped as NuGet package, b) common base libraries of several other artifacts (e.g. plugins), c) test-support libraries (an API artifact that is shipped, e.g. `*.Testing`) | The library's own files plus its peer dependencies (see below). **The only source for NuGet packages.** Never deployed as a whole. |
| `Test` (well-known) | Test projects | Test assemblies and everything they need. Kept apart from `Shared` so that tests can never be packaged or deployed. |
| `<ArtifactName>` | Runnable artifacts (Web API, Windows EXE, tool) | Clean bundle of one operable artifact with all its references and content, directly in `dist/<ArtifactName>/`. |

Rules:

- **`Shared` and `Test` are reserved names**; no runnable artifact may be called that way. Every runnable artifact has its own folder; artifacts never share a folder.
- `<ArtifactName>` is set explicitly in the `OutputPath` of the host project (normally the product or assembly name of the artifact).
- **Runnable artifacts have no target framework subfolder** (decision 2026-12-01; tests excepted). Rationale: a runnable artifact is a product, not a library - it is not offered in several compilations side by side, so a `<tfm>` level carries no information. Deployment becomes more stable: build, release and deployment pipelines reference `dist\<ArtifactName>\` only, and a framework change (e.g. `net8.0` -> `net10.0`, `net10.0` -> `net10.0-windows`) does not touch them; with a `<tfm>` level its name would be baked into every pipeline. In the rare case that a product really has to be shipped in two compilations, these are two artifacts with separate names (e.g. `ToolA` and `ToolA.Net48`), not two `<tfm>` folders.
- `Shared` and `Test` keep the `<tfm>` level: `Shared` is the multi-targeted packaging source (`lib/<tfm>`), and test projects may run against several target frameworks.
- **NuGet packages are packed exclusively from `dist\Shared\<tfm>\`** (see `nuget-semantic-versioning-kvu`, section 4). Because `Shared` also contains third-party peer dependencies, a `.nuspec` lists the library's own files explicitly - never a wildcard over the folder.
- **Test support is not test**: a test-support library is an API artifact meant to be shipped, so it builds into `Shared`. Only the test projects themselves build into `Test`.
- **Bundles are produced by MSBuild itself**: redirection of the build output (`OutputPath`), copy-local of references and content items (`CopyToOutputDirectory`), plus - where needed - the standard `CopySharedDist` target below. No make- / batch-like scripts that assemble the bundle; no further custom copy targets without a documented reason in the project file.
- Libraries **referenced** by an artifact reach the bundle via the `ProjectReference` / `PackageReference` copy-local of the host.
- `dist` is lower case (folder naming convention); `Shared`, `Test` and `<ArtifactName>` keep their casing (relevant on case-sensitive file systems).
- .NET Framework targets (e.g. `net48`) use the same folder structure.

#### Peer Dependencies in `Shared`

Libraries building into `Shared` **copy their peer dependencies** (NuGet runtime assemblies) into `dist\Shared\<tfm>\` (`CopyLocalLockFileAssemblies=true`, also for .NET (Core)).

Why: a library that is loaded dynamically (plugin) is not referenced by the artifact that loads it. The artifact's copy-local therefore knows neither the plugin nor the plugin's own NuGet dependencies, and the artifact cannot reference them "just in case" without knowing them. The only build output that contains the complete runtime closure of a library is the library's own output. With peer dependencies in `Shared`, copying `Shared` into an artifact provides the plugin together with everything it needs - without any project knowing the plugin's dependency graph.

Consequences:

- Packaging is not affected: the `.nuspec` lists only the library's own files and declares the packages as `<dependencies>`.
- Several libraries may bring different versions of the same package; in `Shared` the last writer wins (build order). Align such versions (see `package-version-preferences-dot-net`); in an artifact the artifact's own references have the last word (see below).

#### Copying `Shared` into Artifacts (Plugins and Other Non-Referenced Libraries)

A runnable artifact or the `Test` artifact may need libraries that it does not reference itself (e.g. plugins found at runtime via `ComponentDiscovery`). For that, the project gets the standard target `CopySharedDist` (template in `dotnet-sdk-style-project-files`, section 6, `Copying dist\Shared into an Artifact`):

- **It copies everything** from `dist\Shared\<tfm>\`, not a selection: nobody knows which further peer dependency a needed library brings along, and a hand-picked list breaks silently as soon as that changes.
- **It runs before the build** (`BeforeTargets="BeforeBuild"`), never after: the artifact's own output and copy-local references are written afterwards and therefore overwrite name collisions - **the artifact has the last word**.
- **Lean first**: add the target only to artifacts that really need non-referenced libraries; artifacts with hard references only stay lean.
Do not wait until a missing DLL shows up at runtime.
- **Detect plugin hosts actively - especially when converting output paths**: an artifact can be a plugin host by design although no `Assembly.Load*` appears in its code yet (loading via configuration or conventions, or a discovery mechanism that is planned or lives in a referenced library). Searching the code for dynamic loading and finding nothing is **no** evidence that hard references suffice. Strong hints: a library in `Shared` that no runnable artifact references (e.g. one of several connectors / adapters / providers of a common contract), several interchangeable implementations of one contract, a host-side registry or factory for them. If the role of an artifact is not certain, ask the user before finishing - never decide silently against `CopySharedDist`. Every runnable artifact of such a host (e.g. a WinForms and an ASP.NET Core variant of the same application) gets its own `CopySharedDist` and its own solution project dependencies.
- **No runtime bridges into `dist\Shared`**: agents prevent code or configuration that loads assemblies from `dist\Shared` (or any other artifact folder) at runtime - e.g. probing paths, `AssemblyResolve` handlers or plugin directories pointing to `..\Shared`. Every artifact is self-contained. Such a bridge needs an explicit justification and discussion with the user and, if accepted, a decision record (`doc/decisions/`).
- **Build order is not enforced by MSBuild**: the artifact does not reference the libraries it copies, so they may not be built yet when the artifact builds. Ensure the order via the project dependencies of the solution configuration (Visual Studio: *Project Dependencies*; `.sln`: `ProjectSection(ProjectDependencies)`). Without it, the first build of a clean checkout (e.g. on the build server) misses the plugins.
- **Visual Studio's fast up-to-date check** does not know the copied files: if only a plugin changed, Visual Studio may skip the artifact and leave the old copy. Use *Rebuild* of the artifact in that case.
- **Clean / stale files**: the target registers the copied files in `FileWrites`. Then `Clean` removes them, and a file that disappeared from `Shared` is removed from the artifact on its next build (MSBuild's incremental clean).

<!-- Layer 3 - Upstream Escalation -->

## Upstream Sources

| Repository | URL | Skills | Docs | Packages |
| --- | --- | --- | --- | --- |
| `AspNetCoreTemplate` | https://github.com/SmartStandards/AspNetCoreTemplate | `.agents/skills/most-important-details-for-smartstandards-aspnetcore-template/` | `doc/` | `SmartStandards.WebApiDependencies` |

### Escalate to upstream when

- developing, extending or fixing the library itself;
- deep troubleshooting needs implementation details not covered above;
- this snapshot is stale or its alarm fires and the task depends on the affected details;
- observed behavior or the consumed package version contradicts this snapshot.

Then load the upstream skills (local clone preferred, otherwise online) and treat them as authoritative.

### Canonical documentation and skill roots (clarification 2026-12-27)
The canonical root is `doc/` (singular), never `docs/`. AI skills live exclusively under `.agents/skills/<lowercase-hyphenated-name>/SKILL.md`, never under a parallel root `skills/` or inside human documentation. For existing repositories, correct accidental alternative layouts by moving files, preserving content and history, updating internal links, build paths and skill catalogs together, and removing emptied legacy directories. Do not duplicate files as compatibility shims. Use `AGENTS.md` at root as the entry point; distinguish skill domains by name prefixes rather than extra nesting. Do not rename upstream repository names such as UShell.Docs or external URLs. When moving a released WordPress plugin, preserve its installed slug, entry filename, updater prefix and published Update URI unless an explicit identity migration is intended. For mixed stacks, root wp/ is an explicit plugin discovery scope; canonical doc/ remains the sole version and update-metadata location.
