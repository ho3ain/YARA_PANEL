"use strict";

const path = require("path");

function toPascalCase(value) {
  return value
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

// Mirrors CRA's file stub: imported assets resolve to their basename, while
// SVG imports also expose a harmless ReactComponent placeholder.
module.exports = {
  process(_sourceText, sourcePath) {
    const assetFilename = JSON.stringify(path.basename(sourcePath));

    if (sourcePath.endsWith(".svg")) {
      const componentName = `Svg${toPascalCase(path.parse(sourcePath).name)}`;
      return {
        code: [
          "const React = require('react');",
          "module.exports = {",
          "  __esModule: true,",
          `  default: ${assetFilename},`,
          `  ReactComponent: React.forwardRef(function ${componentName}(props, ref) {`,
          "    return {",
          "      $$typeof: Symbol.for('react.element'),",
          "      type: 'svg',",
          "      ref,",
          "      key: null,",
          `      props: Object.assign({}, props, { children: ${assetFilename} }),`,
          "    };",
          "  }),",
          "};",
        ].join("\n"),
      };
    }

    return { code: `module.exports = ${assetFilename};` };
  },
};
