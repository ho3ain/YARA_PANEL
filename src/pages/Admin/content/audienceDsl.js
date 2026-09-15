/**
 * OPS-092 — pure SERIALIZATION of the backend audience DSL. This module only
 * builds the JSON the backend already defines and validates:
 *   { op: "AND" | "OR", children: [...] } | { op: "NOT", child } | { fact, value }
 * It never evaluates, filters or counts anything — eligibility is decided
 * exclusively by the backend (validator + SQL compiler + estimate endpoint).
 */

/** Serialize a leaf exactly as the DSL expects; the value is passed through. */
export function leaf(fact, value) {
  return { fact, value };
}

/**
 * Serialize a group: 0 leaves → null, 1 leaf → the leaf itself,
 * ≥2 leaves → { op, children }. This mirrors how the backend examples express
 * single-predicate rules (a bare leaf) versus grouped ones.
 */
export function serializeSimpleRule(op, leaves) {
  if (!Array.isArray(leaves) || leaves.length === 0) return null;
  if (leaves.length === 1) return leaves[0];
  return { op: op === "OR" ? "OR" : "AND", children: leaves };
}

/** Parse a typed value: valid JSON → the parsed object; otherwise a raw string. */
export function parseLeafValue(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { value: text };
  }
}
