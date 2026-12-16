export default {
  worker: {
    name: "rnit-co",
    compatibilityDate: "2026-12-08",
    compatibilityFlags: ["nodejs_compat"],
    triggers: [
      {
        type: "fetch",
        pattern: "rnit.co/*",
        zone: "rnit.co",
      },
    ],
    observability: {
      enabled: true,
    },
  },
};
