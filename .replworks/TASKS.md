# TASKS

- [ ] T-001 Project foundation
  - Satisfies: TECH_STACK.md
  - External boundary: no
  - Acceptance criteria:
    - The constraints in TECH_STACK.md are satisfied and the checks defined there pass.
    - CI runs the checks on every Node version defined in TECH_STACK.md.

- [ ] T-002 Build image URLs from settings with the direct function
  - Satisfies: PRODUCT_SPEC.md FR-001, FR-002, FR-004–FR-012
  - External boundary: no
  - Acceptance criteria:
    - AC-010 and AC-013 pass.
    - Options override environment values, and an empty service counts as unset.
    - Unit tests pass.

- [ ] T-003 Rewrite JSX elements that carry DSL Tokens
  - Satisfies: PRODUCT_SPEC.md FR-013–FR-019, FR-021–FR-023, FR-025, ERR-002
  - External boundary: no
  - Acceptance criteria:
    - AC-005, AC-007, AC-014, AC-016, and AC-017 pass on source text.
    - Unit tests pass.

- [ ] T-004 Resize images in a Vite application
  - Satisfies: PRODUCT_SPEC.md FR-001–FR-003, FR-007, FR-013–FR-024, ERR-001
  - External boundary: no
  - Acceptance criteria:
    - AC-001 to AC-004, AC-006, AC-008, AC-009, AC-011, AC-012, and AC-015 pass in a fixture application through the development server, a browser build, and a server build.
    - Unit tests pass.
