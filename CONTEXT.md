# Serix: vocabulario

Términos del dominio que usa el código y que conviene usar igual al hablar de él.

- **Escalera de pesos** (`src/lib/weightLadder.ts`): el único módulo que sabe qué peso existe justo por encima o por
  debajo de otro, según el material del ejercicio (mancuernas, kettlebells, barra, polea, máquina, lastre) y lo que
  tienes (tu serie de mancuernas, tu barra, el paso de Ajustes). Ninguna otra parte de la app redondea pesos.
- **Más duro** (`harder`): el siguiente peso que existe y cuesta más. En una máquina asistida, menos ayuda.
- **Más fácil** (`easier`): el peso que existe más cerca de un porcentaje menos de esfuerzo (por defecto un 10 %), y
  siempre al menos un escalón. En una asistida, más ayuda. Si no hay uno más fácil (la barra vacía), el mismo.
- **Más cercano** (`nearest`): el peso que existe más cerca de un cálculo (5/3/1, porcentaje del máximo).
- **Paso arriba / paso abajo** (`stepUp` / `stepDown`): los botones − y + de una serie. El peso que existe justo al lado,
  en números (en una asistida, «+» es más ayuda). Desde un peso escrito a mano, el real más cercano por ese lado.
- **Como mucho** (`atMost`): el peso que existe más alto sin pasar de un cálculo (las series de calentamiento).
