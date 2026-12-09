# ShipOS feature index

[ShipOS README](../README.md) · [Workbench commands](workbench.md) · [Widget catalog](readme-widgets.md)

The Workbench provides 100 catalog entries. Demo Maker adds four timing presets, and the Evidence Engine exposes separately documented quality and verification gates.

## Repository evidence checks (40)

| Check | Category | Action when evidence is missing |
| --- | --- | --- |
| Displayed README | Documentation | Add README.md at the repository root. |
| README title | Documentation | Add one H1 that names the project. |
| Project overview | Documentation | Explain what the project does and who it helps. |
| Installation or quick start | Documentation | Document prerequisites and a verified install command. |
| Usage example | Documentation | Show a runnable example and expected output. |
| License file | Documentation | Choose an appropriate license and add the full text. |
| Changelog | Documentation | Record release changes and migrations in CHANGELOG.md. |
| Architecture guide | Documentation | Explain the major components and how data moves. |
| License explained in README | Documentation | Link the README to the repository license. |
| README relative links | Documentation | Fix broken or incorrectly cased relative README links. |
| Contributor guide | Community | Document local setup and contribution expectations. |
| Code of conduct | Community | Publish a code of conduct with a private reporting path. |
| Support routing | Community | Route questions, bugs, and security issues to the appropriate channels. |
| Ownership file | Community | Add a CODEOWNERS file using maintainers who have write access. |
| Bug report template | Community | Capture reproduction steps, environment, and expected behavior. |
| Feature request template | Community | Ask for the problem, proposed outcome, and alternatives. |
| Pull request template | Community | Ask contributors to link issues and record validation. |
| Vulnerability disclosure policy | Security | Describe private vulnerability reporting and supported versions. |
| Dependency update configuration | Security | Configure Dependabot or Renovate for applicable ecosystems. |
| Environment example | Security | Provide a redacted .env.example when the project needs environment variables. |
| Explicit workflow token permissions | Security | Declare minimal GitHub token permissions at workflow and job level. |
| External actions pinned to a SHA | Security | Review each external action and pin its full commit SHA. |
| Checkout credential persistence | Security | Disable persisted checkout credentials for read-only jobs. |
| Continuous integration workflow | Delivery | Add a workflow for repeatable quality checks. |
| Pull requests trigger validation | Delivery | Run validation on pull_request with read-only permissions. |
| Test files | Delivery | Add executable tests that cover the critical path. |
| Dependency lockfile | Delivery | Commit the lockfile for the package manager used by the project. |
| Editor defaults | Delivery | Define shared indentation and newline defaults. |
| Published GitHub release | Delivery | Publish versioned release notes after validation. |
| Default branch protection | Delivery | Protect the default branch with review and required status checks. |
| Repository description | Discovery | Set a descriptive summary in GitHub About. |
| Searchable repository topics | Discovery | Set three or more relevant topics in GitHub About. |
| HTTPS homepage | Discovery | Link to the project docs or hosted demo in GitHub About. |
| GitHub profile README | Discovery | For a personal account, publish a profile README in the public username/username repository. |
| GitHub social preview | Discovery | Upload a 1280 × 640 PNG under 1 MB in GitHub repository settings. |
| README banner | Media | Commit an accessible README banner and reference it from the README. |
| Markdown image alt text | Media | Write descriptive alt text for meaningful screenshots and banners. |
| Animated preview file | Media | Commit a compact GIF preview and provide a static fallback. |
| Demo video file | Media | Publish a short MP4 or WebM demo. |
| Video captions | Media | Ship a VTT or SRT caption track and review synchronization. |

## Launch assets (30)

| Asset | Export path |
| --- | --- |
| Repository README | `README.md` |
| GitHub profile README | `profile/README.md` |
| Contributor guide | `CONTRIBUTING.md` |
| Vulnerability disclosure policy | `SECURITY.md` |
| Support routes | `SUPPORT.md` |
| Changelog | `CHANGELOG.md` |
| Bug issue form | `.github/ISSUE_TEMPLATE/bug_report.yml` |
| Feature issue form | `.github/ISSUE_TEMPLATE/feature_request.yml` |
| Issue routing | `.github/ISSUE_TEMPLATE/config.yml` |
| Pull request template | `.github/pull_request_template.md` |
| Editor configuration | `.editorconfig` |
| Git line endings | `.gitattributes` |
| Ownership starter | `.github/CODEOWNERS` |
| Actions dependency updates | `.github/dependabot.yml` |
| Architecture guide | `docs/architecture.md` |
| Decision record | `docs/adr/0000-template.md` |
| Release checklist | `docs/release-checklist.md` |
| Issue triage runbook | `docs/issue-triage.md` |
| Troubleshooting guide | `docs/troubleshooting.md` |
| GitHub About settings | `github/about.json` |
| Citation metadata | `CITATION.cff` |
| FAQ starter | `docs/faq.md` |
| Machine-readable project index | `llms.txt` |
| Launch announcement | `launch/announcement.md` |
| GitHub media publishing guide | `media/PUBLISHING.md` |
| Demo storyboard | `media/storyboard.md` |
| Accessibility review sheet | `docs/accessibility-review.md` |
| Responsive repository banner | `media/banner.svg` |
| Branch rules rollout | `github/branch-rules.md` |
| Repository hygiene workflow | `.github/workflows/repository-check.yml` |

## Developer utilities (30)

| Utility | CLI ID | Category |
| --- | --- | --- |
| Normalize a GitHub repository URL | `normalize-repo` | GitHub |
| Build a GitHub compare URL | `compare-url` | GitHub |
| Create a prefilled issue URL | `issue-url` | GitHub |
| Find the profile README repository | `profile-target` | GitHub |
| Create HTTPS and SSH clone commands | `clone-commands` | GitHub |
| Clean and deduplicate GitHub topics | `topic-normalize` | GitHub |
| Validate a repository description | `description-check` | GitHub |
| Extract issue references | `issue-references` | GitHub |
| Extract Markdown headings | `headings` | Markdown |
| Inventory inline Markdown links | `links` | Markdown |
| Find images with missing alt text | `alt-text` | Markdown |
| Resolve a relative Markdown link | `relative-link` | Markdown |
| List fenced code language tags | `code-languages` | Markdown |
| Count completed checklist items | `task-progress` | Markdown |
| Convert TSV to a Markdown table | `markdown-table` | Markdown |
| Create a heading anchor candidate | `slug` | Markdown |
| Validate and format JSON | `json-format` | Data |
| Minify JSON | `json-compact` | Data |
| Extract scripts from package.json | `package-scripts` | Data |
| Redact dotenv values | `dotenv-example` | Data |
| Compare dotenv key sets | `dotenv-diff` | Data |
| Normalize repository paths | `paths` | Data |
| Count files by extension | `extensions` | Data |
| Compare inventories | `line-diff` | Data |
| Calculate the next semantic version | `semver-bump` | Release |
| Create a local annotated tag command | `release-tag` | Release |
| Parse a Conventional Commit header | `conventional-commit` | Release |
| Group Conventional Commits into release notes | `release-notes` | Release |
| Create timed WebVTT captions | `vtt` | Media |
| Estimate a video bitrate budget | `media-budget` | Media |

## Demo and evidence workflows

- **60-second teaser**, **150-second mid cut**, **180-second three-minute demo**, and **300-second full demo** in [Demo Maker](../src/lib/shipos/demo-shared.ts).
- **G0 published surfaces**, **G6 artifact integrity**, and **G7 receipt verification** via the [Evidence CLI](../scripts/evidence.mjs).
- **Canvas recording and caption export** in [Video Studio](../src/components/shipos/studio/video-studio.tsx).
