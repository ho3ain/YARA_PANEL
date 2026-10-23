/**
 * The panel's single browser-environment boundary.
 *
 * `VITE_API_URL` is canonical after the CRA → Vite migration. The former
 * `REACT_APP_API_URL` is still honoured as a deliberate compatibility alias
 * (see `envPrefix` in vite.config.js) so an existing deployment does not
 * lose its API origin merely because the build tool changed. No fallback URL
 * is invented here: if neither variable is set, the API client keeps its
 * existing fail-fast behaviour.
 */
export const API_URL =
  import.meta.env.VITE_API_URL || import.meta.env.REACT_APP_API_URL;

export const IS_PRODUCTION = import.meta.env.PROD;
