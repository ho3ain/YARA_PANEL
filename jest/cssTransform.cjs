"use strict";

// Style imports are irrelevant to jsdom behaviour tests. This mirrors the
// empty-object transform that CRA previously supplied.
module.exports = {
  process() {
    return { code: "module.exports = {};" };
  },
  getCacheKey() {
    return "cssTransform";
  },
};
