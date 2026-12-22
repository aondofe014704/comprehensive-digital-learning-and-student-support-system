// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    rules: {
      // The codebase uses useEffect(() => { fetchFn(); }, [fetchFn]) as its
      // standard data-fetching pattern throughout all screens.  The
      // set-state-in-effect rule treats the wrapped fetch callback as
      // "setState called inside an effect" and would require restructuring
      // every screen to satisfy it.  Disable it project-wide.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
