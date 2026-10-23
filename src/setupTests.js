// Loaded for every Jest run via setupFilesAfterEnv in jest.config.cjs.
import "@testing-library/jest-dom";

// react-router v7's server-runtime uses TextEncoder/TextDecoder, which the
// jsdom environment does not provide. Node's util is the same implementation;
// assigning on window defines the global inside the jsdom runtime.
import { TextEncoder as NodeTextEncoder, TextDecoder as NodeTextDecoder } from "util";

if (typeof window.TextEncoder === "undefined") {
  window.TextEncoder = NodeTextEncoder;
}
if (typeof window.TextDecoder === "undefined") {
  window.TextDecoder = NodeTextDecoder;
}

// The API client fails fast without a configured backend URL. Tests never
// hit the network (the API boundary is mocked per suite); this only supplies
// the configuration value the client constructor requires. Keep the former
// CRA variable in sync so the documented Vite migration alias is exercised
// through the same resolved test origin.
const testApiUrl =
  process.env.VITE_API_URL ||
  process.env.REACT_APP_API_URL ||
  "http://panel-test-api.invalid";
process.env.VITE_API_URL = testApiUrl;
process.env.REACT_APP_API_URL = testApiUrl;
