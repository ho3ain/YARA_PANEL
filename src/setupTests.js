// CRA picks this up automatically for every test run.
import "@testing-library/jest-dom";

// react-router v7's server-runtime uses TextEncoder/TextDecoder, which the
// CRA jsdom build does not provide. Node's util is the same implementation;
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
// the configuration value the client constructor requires.
process.env.REACT_APP_API_URL =
  process.env.REACT_APP_API_URL || "http://panel-test-api.invalid";
