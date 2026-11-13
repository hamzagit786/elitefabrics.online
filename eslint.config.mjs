import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', '.backup/**/*', 'src/**/*', 'scripts/**/*']
  },
  {
    files: ['*.rules', 'firestore.rules', 'DRAFT_firestore.rules'],
    ...firebaseRulesPlugin.configs['flat/recommended']
  }
];
