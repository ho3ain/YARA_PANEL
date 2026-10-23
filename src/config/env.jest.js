/**
 * Jest counterpart of ./env.js.
 *
 * Jest executes the application through Babel/CommonJS rather than Vite, so
 * `import.meta.env` is mapped to the equivalent process environment here.
 * Production and development builds never import this file.
 */
export const API_URL =
  process.env.VITE_API_URL || process.env.REACT_APP_API_URL;

export const IS_PRODUCTION = process.env.NODE_ENV === "production";
