// Guides about dental, medical and pharmacy trips get a short notice under
// the body (src/pages/BlogPost.jsx). Their own text already says it is not
// medical advice; the notice keeps the wording and the terms link the same
// on every one of them.
const MEDICAL_TAGS = new Set(['medical-tourism', 'turismo-medico', 'dental', 'dental-tourism', 'turismo-dental', 'prescriptions', 'medicamentos']);

export function isMedicalGuide(tags = []) {
  return Array.isArray(tags) && tags.some((tag) => MEDICAL_TAGS.has(tag));
}
