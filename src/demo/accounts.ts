/** The people a visitor can sign in as. Each has a recording in ./data. */
export const accounts = [
  { file: 'admin', email: 'admin@himal.example', role: 'school_admin' },
  { file: 'teacher', email: 'teacher@himal.example', role: 'teacher' },
  { file: 'accountant', email: 'accountant@himal.example', role: 'accountant' },
  { file: 'librarian', email: 'librarian@himal.example', role: 'librarian' },
  { file: 'student', email: 'student@himal.example', role: 'student' },
  { file: 'parent', email: 'parent@himal.example', role: 'parent' },
  { file: 'owner', email: 'owner@demo.example', role: 'super_admin' },
  // Also a parent, to show switching between two roles. Not on the sign-in page.
  { file: 'teacher2', email: 'teacher2@himal.example', role: 'teacher' },
];
