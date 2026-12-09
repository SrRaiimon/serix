// Partes de la app que se pueden esconder para quien no las usa. Solo se quitan los accesos: los datos
// se quedan y vuelven al activarlas.

export const FEATURES = ['food', 'friends', 'photos', 'wod', 'calculators'] as const
export type Feature = (typeof FEATURES)[number]

/** Lo que se esconde a quien empieza de cero (modo sencillo): el entreno primero; lo demás, a un toque en Perfil. */
/** Entrenos hechos tras los que se le ofrece, una vez, ver lo escondido (Inicio). */
export const MORE_AFTER = 6

export const SIMPLE_HIDDEN: Feature[] = ['food', 'friends', 'calculators']

export const shows = (settings: { hidden?: Feature[] }, feature: Feature) => !settings.hidden?.includes(feature)
