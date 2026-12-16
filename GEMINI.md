---
description: Verification and coding guidelines for the haoxing-student-hub-web workspace
---

# Verification Guidelines

- **Do not run a production build (`npm run build` / `vite build`)** after editing code unless the user explicitly asks for it.
- To verify code changes, run the TypeScript type-check (`npm run typecheck` / `npx tsc --noEmit`) and ensure there are no errors in the modified files.

# Coding Conventions

- Always use **clear, descriptive, full English names** for variables, parameters, and functions so other developers can easily understand the code.
- **Avoid cryptic abbreviations** (for example: use `queryClient` instead of `qc`, `error` instead of `err`, `student` instead of `st`, `response` instead of `res`).
