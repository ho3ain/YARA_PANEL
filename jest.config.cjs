/**
 * Standalone Jest configuration that preserves the test behaviour the panel
 * had under CRA without depending on `react-scripts`: jsdom, the same test
 * discovery, reset-mock semantics, style/file stubs, router CJS mappings and
 * coverage floor. Jest maps the one Vite-only environment module to its
 * Node/process.env counterpart; all application modules remain unchanged.
 */
module.exports = {
  roots: ["<rootDir>/src"],
  collectCoverageFrom: ["src/**/*.{js,jsx}", "!src/**/*.d.ts"],
  setupFiles: ["whatwg-fetch"],
  setupFilesAfterEnv: ["<rootDir>/src/setupTests.js"],
  testMatch: [
    "<rootDir>/src/**/__tests__/**/*.{js,jsx}",
    "<rootDir>/src/**/*.{spec,test}.{js,jsx}",
  ],
  testEnvironment: "jsdom",
  transform: {
    "^.+\\.(?:js|jsx|mjs|cjs)$": [
      "babel-jest",
      {
        babelrc: false,
        configFile: false,
        presets: [
          ["@babel/preset-env", { targets: { node: "current" } }],
          ["@babel/preset-react", { runtime: "automatic" }],
        ],
      },
    ],
    "^.+\\.css$": "<rootDir>/jest/cssTransform.cjs",
    "^(?!.*\\.(?:js|jsx|mjs|cjs|css|json)$)":
      "<rootDir>/jest/fileTransform.cjs",
  },
  transformIgnorePatterns: [
    "[/\\\\]node_modules[/\\\\].+\\.(?:js|jsx|mjs|cjs)$",
    "^.+\\.module\\.(?:css|sass|scss)$",
  ],
  moduleNameMapper: {
    "(?:^|/)config/env$": "<rootDir>/src/config/env.jest.js",
    "^.+\\.module\\.(?:css|sass|scss)$": "identity-obj-proxy",
    "^react-router-dom$":
      "<rootDir>/node_modules/react-router-dom/dist/index.js",
    "^react-router$":
      "<rootDir>/node_modules/react-router/dist/development/index.js",
    "^react-router/dom$":
      "<rootDir>/node_modules/react-router/dist/development/dom-export.js",
  },
  moduleFileExtensions: ["js", "jsx", "json", "node"],
  resetMocks: true,
  coverageThreshold: {
    global: {
      statements: 25,
      branches: 22,
      functions: 15,
      lines: 25,
    },
  },
};
