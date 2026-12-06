// Convert Persian and Arabic-Indic digits to ASCII digits before validation or storage.
export function toEnglishDigits(value) {
  return String(value ?? '')
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
}

// Normalize a numeric field while preserving a temporary decimal point or minus sign.
export function normalizeNumericInput(value) {
  return toEnglishDigits(value)
    .replace(/[\u066B٫]/g, '.')
    .replace(/[\u066C٬,]/g, '')
    .replace(/[^0-9.-]/g, '')
    .replace(/(?!^)-/g, '')
    .replace(/(\..*)\./g, '$1')
}

export function normalizeIntegerInput(value) {
  return toEnglishDigits(value).replace(/\D/g, '')
}
