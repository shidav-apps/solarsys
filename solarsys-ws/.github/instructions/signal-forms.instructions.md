---
applyTo: 'projects/main-app/src/**/*.{ts,html}'
description: 'Use when implementing Angular Signal Forms.'
---

# Signal Forms

Follow the Angular guides for [Signal Forms](https://angular.dev/guide/forms/signals/overview),
[validation](https://angular.dev/guide/forms/signals/validation),
[field state](https://angular.dev/guide/forms/signals/field-state-management), and
[form submission](https://angular.dev/guide/forms/signals/form-submission).

- Create the form from a writable model signal with `form()` and define field validation in its schema. Bind controls with `FormField`.
- Never use `id` attributes, including bound IDs, or `for` attributes on labels in forms. Associate labels implicitly by wrapping their controls, and provide accessible error descriptions without ID references.
- For native text inputs using the shared field layout, import `FormField` and
  `LibFormFieldControl`, and project the input with `[formField]` and `libTextInput`
  into `lib-form-field`.
  The wrapper supplies the implicit label and field-error display; the directive supplies error
  accessibility attributes. Project optional icons with `fieldIcon` and
  buttons outside the label with `fieldSuffix`. Display form-wide errors at
  form level, and attach field-specific errors to their corresponding fields.
- For a normal HTML form, import `FormRoot`, bind `[formRoot]`, and configure `submission.action` in `form()`. `FormRoot` prevents the native submission and supplies `novalidate`; do not duplicate that handling.
- Use `touched()`, `invalid()`, and `errors()` to display accessible validation feedback. Submission marks interactive fields as touched, so do not maintain a separate submitted flag for this purpose.
- Return submission errors from `action`, using `fieldTree` for an identifiable field or the submitted root for a form-wide error. Read these errors from the field tree rather than duplicating them in component state. Submission errors clear when their target field's value changes.
- A submission error blocks resubmission until its target value changes. Do not treat transient connectivity failures as field validation errors when unchanged values must be retryable; follow the application's global error-handling policy instead.
- Use `submitting()` for pending UI and duplicate-submission protection. Handle expected server failures explicitly and avoid exposing sensitive server details.
- Use `onInvalid` when an invalid submission needs focus management or another side effect. Call `submit()` directly only when submission must be triggered outside the normal form flow.
- Pending asynchronous validators do not block submission by default. Use `ignoreValidators: 'none'` when submission must wait for them; do not bypass validation unless the workflow explicitly requires it.
