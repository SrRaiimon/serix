// Partes de la app que se pueden esconder para quien no las usa. Solo se quitan los accesos: los datos
// se quedan y vuelven al activarlas.

export const FEATURES = ['food', 'friends', 'photos', 'wod', 'calculators'] as const
export type Feature = (typeof FEATURES)[number]

export const shows = (settings: { hidden?: Feature[] }, feature: Feature) => !settings.hidden?.includes(feature)
