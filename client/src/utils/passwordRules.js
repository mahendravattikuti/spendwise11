export const passwordRequirements = [
  { label: 'At least 12 characters', test: value => value.length >= 12 },
  { label: 'No more than 72 UTF-8 bytes', test: value => new TextEncoder().encode(value).length <= 72 },
  { label: 'One lowercase letter', test: value => /[a-z]/.test(value) },
  { label: 'One uppercase letter', test: value => /[A-Z]/.test(value) },
  { label: 'One number', test: value => /[0-9]/.test(value) },
  { label: 'One symbol', test: value => /[^A-Za-z0-9]/.test(value) }
];

export const isStrongPassword = value => passwordRequirements.every(requirement => requirement.test(value));
