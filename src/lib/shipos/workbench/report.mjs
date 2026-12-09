const STATUS_LABELS = {
  fail: "Failed",
  unknown: "Unverified",
  pass: "Passed",
  "n/a": "Not applicable",
};

function inlineText(value) {
  return value.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character])
    .replace(/[\\`*_{}\[\]|~]/g, "\\$&")
    .replace(/\s+/g, " ")
    .trim();
}

/** @param {ReturnType<typeof import("./checks.mjs").auditWorkbench>} audit */
export function auditMarkdown(audit) {
  const lines = [
    "# ShipOS repository audit", "",
    `- Readiness: ${audit.score === null ? "Unavailable" : `${audit.score}/100`}`,
    `- Evidence coverage: ${audit.coverage === null ? "Unavailable" : `${audit.coverage}%`}`,
    `- Findings: ${audit.passed} passed, ${audit.failed} failed, ${audit.unverified} unverified, ${audit.excluded} not applicable.`,
    "",
    "This report reflects the evidence supplied to Workbench. Unverified findings still need evidence.",
  ];

  for (const [status, label] of Object.entries(STATUS_LABELS)) {
    const findings = audit.findings.filter((finding) => finding.status === status);
    if (!findings.length) continue;
    lines.push("", `## ${label} (${findings.length})`, "");
    for (const finding of findings) {
      lines.push(`- **${inlineText(finding.title)}** (${inlineText(finding.group)}). ${inlineText(finding.detail)}`);
      if (status === "fail" || status === "unknown") {
        const action = status === "fail" ? "Next step" : "If the gap is confirmed";
        lines.push(`  - ${action}: ${inlineText(finding.fix)}`);
      }
    }
  }

  return lines.join("\n") + "\n";
}
