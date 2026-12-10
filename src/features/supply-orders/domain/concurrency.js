'use strict';

// Pure validation of optimistic concurrency revision values.
const BarakahSupplyConcurrency = {
  expectedRevision(value) {
    const revision = Number(value);

    if (value === null || value === undefined ||
        value === '' ||
        !Number.isSafeInteger(revision) || revision < 1) {
      throw Error('رقم مراجعة السجل غير صالح. حدّثي البيانات أولًا.');
    }

    return revision;
  },

  revisionFilter(value) {
    return 'eq.' + this.expectedRevision(value);
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahSupplyConcurrency;
}
if (typeof window !== 'undefined') {
  window.BarakahSupplyConcurrency = BarakahSupplyConcurrency;
}
