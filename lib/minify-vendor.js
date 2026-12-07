"use strict";

/**
 * Erzeugt minifizierte Three.js-Builds für den Vendor-Ordner.
 *
 * Three.js liefert seit r165 keine `*.min.js`-Dateien mehr im npm-Paket mit.
 * Statt die unminifizierten Builds (ca. 2,1 MB) auszuliefern, werden
 * `three.module.js` und `three.core.js` beim Build mit esbuild verkleinert.
 * Die minifizierte Variante importiert die ebenfalls minifizierte Core-Datei.
 */

const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const THREE_BUILD = path.join(
  __dirname,
  "..",
  "node_modules",
  "three",
  "build"
);

const FILES = [
  {
    input: "three.core.js",
    output: "three.core.min.js",
  },
  {
    input: "three.module.js",
    output: "three.module.min.js",
    // Der Import im Modul-Build muss auf die minifizierte Core-Datei zeigen.
    replace: ["./three.core.js", "./three.core.min.js"],
  },
];

function minifyThree(outputDir, options = {}) {
  const buildDir = options.buildDir || THREE_BUILD;
  const files = options.files || FILES;
  const targetDir = path.join(outputDir, "vendor", "three");
  fs.mkdirSync(targetDir, { recursive: true });

  for (const file of files) {
    let source = fs.readFileSync(path.join(buildDir, file.input), "utf8");
    if (file.replace) {
      const [from, to] = file.replace;
      // Lieber den Build abbrechen, als unbemerkt den unminifizierten Core
      // auszuliefern, falls Three.js den Import in einer neuen Version ändert.
      if (!source.includes(from)) {
        throw new Error(
          `[minify-vendor] ${file.input} importiert ${from} nicht.`
        );
      }
      source = source.split(from).join(to);
    }

    const result = esbuild.transformSync(source, {
      loader: "js",
      format: "esm",
      minify: true,
      target: ["es2020"],
      legalComments: "inline",
    });

    fs.writeFileSync(path.join(targetDir, file.output), result.code);
  }
}

module.exports = { minifyThree, FILES };
