export default {
  extends: 'recommended',
  rules: {
    // <details>/<summary> con formularios dentro es parte del diseño original y es accesible.
    'no-nested-interactive': ['error', { ignoredTags: ['details'] }],
  },
};
