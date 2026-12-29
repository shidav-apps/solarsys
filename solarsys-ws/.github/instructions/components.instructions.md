---
applyTo: 'projects/main-app/src/**/*.{ts,html}'
description: 'Write focused, testable Angular components and templates.'
---

# Components

Follow `AGENTS.md` for Angular, accessibility, reusable-widget, and file
conventions. Every component has separate TypeScript, HTML and SCSS files; never
use inline templates or styles.

- Keep components thin. Move substantial logic to an appropriate service,
  signal store, or pure functions. Component methods should depend on component
  state or injected services; move state-independent logic into pure functions
  outside the component. Place one or two component-specific helpers beside
  the component when suitable; use separate files for larger components or many
  helpers. Put reusable calculations where their consumers can share them.
- Most state belongs in a signal store. Form state and trivial local state can
  remain in the component, especially when it does not otherwise need a store.
  Follow the [signal-store rules](signal-store.instructions.md).
- If a component-local store essentially runs the component, the template may
  use that store directly. When the component has its own behavior, the
  template should interact with the component rather than its injectables.
- Keep template logic trivial and testable in TypeScript. Direct signal and
  property reads, such as `@if (isLoading())` or `{{ order.name }}`, are fine.
  Extract conditions such as `orders().length > 0` and calculations into
  computed signals or pure functions rather than putting them in the template.
  Angular pipes are appropriate for presentation formatting; complex formatting
  may instead be calculated in TypeScript or a view model.
