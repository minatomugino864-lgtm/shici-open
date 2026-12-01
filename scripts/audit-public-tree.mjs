import { execFileSync } from "node:child_process";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const excludedPrefixes = [
  ".git/",
  "node_modules/",
  "dist/",
  "dev-dist/",
  "coverage/",
  "playwright-report/",
  "test-results/",
  "ios/.gems/",
  "ios/ShiciCore/.build/",
  "audit/"
];
const prohibitedExtensions = new Set([
  ".sqlite",
  ".sqlite3",
  ".db",
  ".mp3",
  ".m4a",
  ".wav",
  ".ogg",
  ".flac",
  ".mdx",
  ".mdd",
  ".bin",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".rar"
]);
const allowedBinaryExtensions = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".ttf",
  ".woff",
  ".woff2",
  ".ico"
]);
const prohibitedPatterns = [
  ["private Shici host", /shici-vocabulary\.mugimina97\.chatgpt\.site/i],
  ["private bundle ID", /com\.mugino\.Shici/i],
  ["Xcode team ID", /\bQ8D8RZLDCR\b/],
  ["private SQLite name", /cet6_dictionary\.sqlite/i],
  ["Oxford frontend marker", /\boaldpe\b/i],
  ["home absolute path", /\/Users\/mugino\//],
  ["temporary absolute path", /\/private\/tmp\//],
  [
    "possible GitHub token",
    /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,})\b/
  ],
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["cloud access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["generic bearer token", /\bBearer\s+[A-Za-z0-9._~-]{24,}\b/]
];

const findings = [];
const files = listFiles();

for (const file of files) {
  if (file === "scripts/audit-public-tree.mjs") continue;
  const extension = path.extname(file).toLowerCase();
  if (prohibitedExtensions.has(extension)) {
    findings.push({
      severity: "error",
      file,
      rule: "prohibited-file-type",
      message: `Prohibited file type: ${extension}`
    });
    continue;
  }
  const stats = await lstat(file);
  if (stats.isSymbolicLink()) {
    findings.push({
      severity: "error",
      file,
      rule: "symbolic-link",
      message: "Public tree must not contain symlinks."
    });
    continue;
  }
  if (stats.size > 5 * 1024 * 1024) {
    findings.push({
      severity: "error",
      file,
      rule: "large-file",
      message: `File is larger than 5 MiB (${stats.size} bytes).`
    });
  }
  if (allowedBinaryExtensions.has(extension)) continue;
  if (stats.size > 2 * 1024 * 1024) continue;
  let content;
  try {
    content = await readFile(file, "utf8");
  } catch {
    continue;
  }
  if (content.includes("\u0000")) {
    findings.push({
      severity: "error",
      file,
      rule: "unexpected-binary",
      message: "Unexpected binary content outside the allowlist."
    });
    continue;
  }
  for (const [label, pattern] of prohibitedPatterns) {
    const match = content.match(pattern);
    if (match) {
      findings.push({
        severity: "error",
        file,
        rule: label,
        message: `Matched ${JSON.stringify(match[0])}`
      });
    }
  }
  if (
    extension === ".json" &&
    !file.endsWith("package-lock.json") &&
    !file.includes("/tsconfig")
  ) {
    try {
      JSON.parse(content);
    } catch {
      findings.push({
        severity: "error",
        file,
        rule: "invalid-json",
        message: "JSON file does not parse."
      });
    }
  }
}

for (const required of [
  "LICENSE",
  "README.md",
  "README.en.md",
  "THIRD_PARTY_NOTICES.md",
  "SECURITY.md",
  "data/ECDICT-LICENSE.txt",
  "public/OFL-Mali.txt",
  "public/OFL-ZCOOLKuaiLe.txt",
  "public/social-preview.png"
]) {
  if (!files.includes(required)) {
    findings.push({
      severity: "error",
      file: required,
      rule: "missing-required-file",
      message: "Required public-release file is missing."
    });
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  fileCount: files.length,
  scannedBytes: (
    await Promise.all(files.map(async (file) => (await lstat(file)).size))
  ).reduce((total, size) => total + size, 0),
  findings
};

await mkdir("audit", { recursive: true });
await writeFile(
  "audit/public-tree-report.json",
  `${JSON.stringify(report, null, 2)}\n`
);

if (findings.length > 0) {
  for (const finding of findings) {
    console.error(
      `[${finding.severity}] ${finding.rule}: ${finding.file}: ${finding.message}`
    );
  }
  process.exitCode = 1;
} else {
  console.log(
    `Public tree audit passed: ${files.length} files, ${(
      report.scannedBytes /
      1024 /
      1024
    ).toFixed(2)} MiB.`
  );
}

function listFiles() {
  try {
    return execFileSync("git", ["ls-files", "-co", "--exclude-standard"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    })
      .split("\n")
      .filter(Boolean)
      .filter(
        (file) =>
          !excludedPrefixes.some((prefix) => file.startsWith(prefix))
      )
      .sort();
  } catch {
    return execFileSync(
      "find",
      [
        ".",
        "-type",
        "f",
        "-not",
        "-path",
        "./.git/*",
        "-not",
        "-path",
        "./node_modules/*",
        "-not",
        "-path",
        "./dist/*",
        "-not",
        "-path",
        "./dev-dist/*",
        "-not",
        "-path",
        "./coverage/*",
        "-not",
        "-path",
        "./playwright-report/*",
        "-not",
        "-path",
        "./test-results/*",
        "-not",
        "-path",
        "./ios/.gems/*",
        "-not",
        "-path",
        "./ios/ShiciCore/.build/*",
        "-not",
        "-path",
        "./audit/*"
      ],
      { encoding: "utf8" }
    )
      .split("\n")
      .filter(Boolean)
      .map((file) => file.replace(/^\.\//, ""))
      .sort();
  }
}
