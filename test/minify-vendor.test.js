const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const { minifyThree, FILES } = require("../lib/minify-vendor");

function withTempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "minify-vendor-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("minifiziert die Three.js-Builds und verweist auf den minifizierten Core", (t) => {
  const outputDir = withTempDir(t);
  minifyThree(outputDir);

  const targetDir = path.join(outputDir, "vendor", "three");
  const module = fs.readFileSync(
    path.join(targetDir, "three.module.min.js"),
    "utf8"
  );
  const core = fs.readFileSync(
    path.join(targetDir, "three.core.min.js"),
    "utf8"
  );

  const originalModule = fs.statSync(
    path.join(root, "node_modules", "three", "build", "three.module.js")
  ).size;
  const originalCore = fs.statSync(
    path.join(root, "node_modules", "three", "build", "three.core.js")
  ).size;

  assert.ok(Buffer.byteLength(module) < originalModule);
  assert.ok(Buffer.byteLength(core) < originalCore);
  assert.match(module, /from\s*"\.\/three\.core\.min\.js"/);
  assert.doesNotMatch(module, /from\s*"\.\/three\.core\.js"/);
});

test("ersetzt den Core-Import auch in temporären Eingabedateien", (t) => {
  const buildDir = withTempDir(t);
  const outputDir = withTempDir(t);

  fs.writeFileSync(
    path.join(buildDir, "three.core.js"),
    "export const value = 1;\n"
  );
  fs.writeFileSync(
    path.join(buildDir, "three.module.js"),
    'import { value } from "./three.core.js";\nexport const result = value + 1;\n'
  );

  minifyThree(outputDir, {
    buildDir,
    files: [
      { input: "three.core.js", output: "three.core.min.js" },
      {
        input: "three.module.js",
        output: "three.module.min.js",
        replace: ["./three.core.js", "./three.core.min.js"],
      },
    ],
  });

  const module = fs.readFileSync(
    path.join(outputDir, "vendor", "three", "three.module.min.js"),
    "utf8"
  );
  assert.match(module, /from\s*"\.\/three\.core\.min\.js"/);
  assert.doesNotMatch(module, /from\s*"\.\/three\.core\.js"/);
});

test("bricht ab, wenn der erwartete Core-Import fehlt", (t) => {
  const buildDir = withTempDir(t);
  const outputDir = withTempDir(t);

  fs.writeFileSync(
    path.join(buildDir, "three.core.js"),
    "export const value = 1;\n"
  );
  fs.writeFileSync(
    path.join(buildDir, "three.module.js"),
    "export const result = 42;\n"
  );

  assert.throws(
    () =>
      minifyThree(outputDir, {
        buildDir,
        files: [
          {
            input: "three.module.js",
            output: "three.module.min.js",
            replace: ["./three.core.js", "./three.core.min.js"],
          },
        ],
      }),
    /importiert \.\/three\.core\.js nicht/
  );
});

test("die Standarddateien sind Core und Modul", () => {
  assert.deepEqual(
    FILES.map((file) => file.input),
    ["three.core.js", "three.module.js"]
  );
});
