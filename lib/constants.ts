// Constantes de l'application Cloud Code

// Identifiant du constructeur principal
export const MANUFACTURER_EMAIL = 'constructeur@cloudcode.com'
export const MANUFACTURER_NAME = 'CloudCode Manufacturer'

// Types de rôles
export const ROLES = {
  ADMIN: 'admin',
  MANUFACTURER: 'manufacturer',
  LABORATORY: 'laboratory',
} as const

// Helper pour vérifier si un email est celui du constructeur
export function isManufacturerEmail(email: string | null | undefined): boolean {
  return email?.toLowerCase() === MANUFACTURER_EMAIL.toLowerCase()
}
