import { compareVersions } from './versions'
// Novedades de cada versión, para enseñarlas una vez al actualizar (Inicio) y en Perfil → Novedades.
// Solo lo que se nota al usar la app, en pocas palabras; la más nueva primero.

export interface Release {
  version: string
  items: [es: string, en: string][]
}

export const CHANGELOG: Release[] = [
  {
    version: '0.1.132',
    items: [
      ['«Casa: mancuernas, bandas y pesas rusas» ya no incluye ejercicios que piden banco.', 'Home: dumbbells, bands and kettlebells no longer includes exercises that need a bench.'],
      ['Los botones − y + del modo foco dicen a qué peso van («Subir a 10 lb»), no solo cuánto suben.', 'The − and + buttons in focus mode say which weight they go to (Raise to 10 lb), not just how much they add.'],
      ['Parar un temporizador o un WOD, importar una copia y borrar las fechas del ciclo usan la hoja de la app en vez del cuadro del navegador.', 'Stopping a timer or WOD, importing a backup and deleting cycle dates use the app\'s sheet instead of the browser box.'],
      ['Al editar un entreno antiguo puedes cambiar el esfuerzo (RPE) de cada serie y marcarla o desmarcarla como calentamiento.', 'When editing an old workout you can change each set\'s effort (RPE) and mark or unmark it as warm-up.'],
      ['El 5/3/1 lleva un accesorio más por día y avisa de cuánto sube el TM al empezar un ciclo nuevo.', '5/3/1 has one more accessory per day and tells you how much the TM goes up when a new cycle starts.'],
      ['El Informe añade la mejor serie del mes de cada básico aunque no sea récord, y «Peso movido» dice «1 ejercicio» en lugar de «1».', 'The report adds the month\'s best set of each main lift even if it is not a record, and Weight moved says 1 exercise instead of 1.'],
      ['Los nombres de rutinas y programas generados también se traducen a francés y portugués, y el programa activo cambia con ellos.', 'Generated routine and program names are also translated to French and Portuguese, and the active program changes with them.'],
      ['El core no pasa de 3 series, y los días cortos con 75-90 minutos explican por qué (el volumen semanal por músculo).', 'Core work stays at 3 sets or fewer, and short days with 75-90 minutes explain why (weekly volume per muscle).'],
    ],
  },
  {
    version: '0.1.131',
    items: [
      ['Al borrar todos los datos vuelves a Inicio, y la bienvenida deja restaurar una copia de seguridad (.json).', 'After deleting all data you go back to Home, and the welcome screen lets you restore a backup (.json).'],
      ['Los días del 5/3/1 y los nombres del historial también se traducen al cambiar de idioma.', 'The 5/3/1 days and the history names are also translated when you change language.'],
      ['El aviso de «salto grande» ya no pide repeticiones extra en pesos ligeros con escalón del 20 %.', 'The big-jump warning no longer asks for extra reps on light weights with a 20% step.'],
      ['Récords e Informe ordenan igual (básicos primero, con press militar y remo con barra), y el Informe muestra hasta 12 marcas.', 'Records and the report sort the same way (main lifts first, with overhead press and barbell row), and the report shows up to 12 marks.'],
      ['Importar CSV descarta las filas sin repeticiones, tiempo ni distancia.', 'CSV import skips rows with no reps, time or distance.'],
      ['Los principiantes ya no reciben zancada con pase, buenos días con banda ni press en el suelo alterno, y el RPE se escribe con coma en español.', 'Beginners no longer get lunge pass-through, band good mornings or alternating floor press, and RPE is written with a comma in Spanish.'],
      ['Comidas dice «ese día» en vez de «hoy» al mirar otros días, y el Informe no dice «ningún día» con un solo día apuntado.', 'Meals says that day instead of today when you look at other days, and the report no longer says no day with just one day logged.'],
    ],
  },
  {
    version: '0.1.130',
    items: [
      ['Al borrar todos los datos, la app vuelve al cuestionario de inicio para registrarte de nuevo.', 'When you delete all data, the app goes back to the welcome questionnaire so you can sign up again.'],
      ['Las rutinas que crea Serix cambian de nombre al pasar entre español e inglés; las que nombras tú se quedan igual.', 'Routines Serix creates change name when you switch between Spanish and English; the ones you name yourself stay the same.'],
      ['Con mancuernas en casa, los ejercicios de 6-10 repeticiones pasan a 8-12 para progresar por repeticiones.', 'With dumbbells at home, 6-10 rep exercises move to 8-12 so you progress by reps.'],
      ['Comidas explica por qué hay tanta diferencia entre un día de entreno y uno de descanso.', 'Meals explains why training and rest days differ so much.'],
    ],
  },
  {
    version: '0.1.129',
    items: [
      ['El cuestionario pide también tu edad (opcional) y Comidas la precarga.', 'The questionnaire also asks for your age (optional) and Meals preloads it.'],
      ['Nuevo material «Casa: mancuernas, bandas y pesas rusas» para quien tiene varias cosas en casa.', 'New equipment option, Home: dumbbells, bands and kettlebells, for people with several things at home.'],
      ['El selector de esfuerzo incluye RPE 6,5 y los días del cuestionario se reparten en dos filas de botones de 44 px.', 'The effort selector includes RPE 6.5 and the questionnaire weekdays split into two rows of 44 px buttons.'],
      ['Altura, peso y edad del cuestionario se guardan al dejar de escribir, no solo al salir del campo.', 'Height, weight and age in the questionnaire are saved when you stop typing, not only when you leave the field.'],
    ],
  },
  {
    version: '0.1.128',
    items: [
      ['Al cambiar de kg a lb con un entreno abierto, solo se redondean los pesos con barra; las mancuernas y máquinas mantienen su peso, y en lb los campos salen con un decimal.', 'When you switch between kg and lb with a workout open, only barbell weights are rounded; dumbbells and machines keep their weight, and in lb the fields show one decimal.'],
      ['En lb, el encabezado de dominadas y fondos dice «LB EXTRA».', 'In lb, the header for pull-ups and dips says +LB.'],
      ['El Informe del mes pone primero sentadilla, peso muerto, banca y press militar, y la pestaña Récords empieza por ellos.', 'The monthly report lists squat, deadlift, bench and overhead press first, and the Records tab starts with them.'],
      ['El temporizador de intervalos empieza de cero tras Parar, aunque hubieras recargado la app.', 'The interval timer starts from zero after Stop, even if you had reloaded the app.'],
      ['Una serie suelta ya no suma a la meta semanal, y el resumen dice «Entrenamiento guardado» en vez de «completado».', 'A single set no longer adds to the weekly goal, and the summary says Workout saved instead of complete.'],
      ['Comidas muestra de dónde sale tu objetivo al perder grasa (gasto menos déficit) y la proteína dice sobre qué peso se calcula.', 'Meals shows where your goal comes from when losing fat (burn minus deficit), and protein says what weight it is worked out on.'],
      ['Dominadas y fondos con lastre ya no avisan de «salto grande» por +2,5 kg, y las elevaciones laterales arrancan algo más altas.', 'Pull-ups and dips with added weight no longer warn of a big jump for +2.5 kg, and lateral raises start a bit higher.'],
    ],
  },
  {
    version: '0.1.127',
    items: [
      ['Al cambiar de kg a lb con un entreno abierto, las series por hacer se redondean a los discos de la unidad nueva.', 'When you switch from kg to lb with a workout open, the sets still to do are rounded to the new unit\'s plates.'],
      ['En Comidas, el objetivo de pérdida explica tu gasto estimado y el déficit, y avisa cuando la proteína no llega a lo elegido por el tope del 35 %.', 'In Meals, the fat-loss goal explains your estimated burn and the deficit, and tells you when protein falls short of your choice because of the 35% cap.'],
      ['Una serie suelta ya no mantiene la racha: hacen falta tres series o veinte minutos.', 'A single set no longer keeps your streak: it takes three sets or twenty minutes.'],
      ['En el cuestionario, «Atrás» y «Saltar» ya no se pisan con el título al hacer scroll.', 'In the questionnaire, Back and Skip no longer overlap the title when you scroll.'],
    ],
  },
  {
    version: '0.1.126',
    items: [
      ['En el 5/3/1, una sesión que terminas con menos de la mitad de las series hechas ya no avanza el ciclo.', 'In 5/3/1, a workout you finish with less than half the sets done no longer moves the cycle forward.'],
      ['Pesos de partida más coherentes: el press inclinado cerca del plano, la sentadilla hack por debajo de la de barra y el press militar proporcional.', 'More consistent starting weights: incline press close to flat, hack squat below the barbell squat, and a proportional overhead press.'],
      ['Con esfuerzo 6,5 o menos en todas las series (4 repeticiones o más en reserva), el peso sube aunque no llegues al máximo del rango.', 'With effort 6.5 or less on every set (4 or more reps in reserve), the weight goes up even if you did not reach the top of the range.'],
      ['Un ejercicio que repites tras otro tipo de entreno copia las repeticiones dentro del rango de hoy y sin la serie AMRAP.', 'An exercise you repeat after another kind of workout copies reps within today\'s range and without the AMRAP set.'],
      ['Las mejores marcas (Informe y Progreso) ponen primero sentadilla, peso muerto, banca y press militar; dominadas y fondos, al final.', 'Best lifts (Report and Progress) list squat, deadlift, bench and overhead press first; pull-ups and dips go last.'],
      ['Las dominadas explican por qué piden una repetición más allá del rango.', 'Pull-ups explain why they ask for one more rep beyond the range.'],
      ['El programa del principiante evita el puente en suspensión (y el swing de kettlebell si tienes sobrepeso).', 'The beginner program avoids the suspension bridge (and the kettlebell swing if you carry extra weight).'],
      ['El temporizador de intervalos se sigue donde iba si recargas la app.', 'The interval timer resumes where it was if you reload the app.'],
      ['En el modo Foco, un calentamiento saltado no vuelve a salir al reanudar el entreno.', 'In Focus mode, a skipped warm-up does not come back when you resume the workout.'],
      ['El resumen de importar y las fechas de récords lejanas llevan el año.', 'The import summary and distant record dates now show the year.'],
      ['En Comidas, la actividad inicial sigue los días de entreno que elegiste.', 'In Meals, the starting activity follows the training days you chose.'],
    ],
  },
  {
    version: '0.1.125',
    items: [
      ['Los pesos de partida de intermedios y avanzados son más altos en banca, sentadilla y peso muerto.', 'Starting weights for intermediates and advanced lifters are higher on bench, squat and deadlift.'],
      ['El salto doble de peso solo se aplica en las primeras sesiones de un ejercicio.', 'The double weight jump only applies in the first sessions of an exercise.'],
      ['Un ejercicio que repites en otro día no hereda repeticiones fuera del rango de hoy.', 'An exercise you repeat on another day no longer inherits reps outside today\'s range.'],
      ['Si te faltan series (no repeticiones) para subir de peso, el aviso lo dice.', 'If you are short of sets (not reps) to move up in weight, the note says so.'],
      ['En el 5/3/1, una sesión a medias ya no cuenta como semana del ciclo ni baja tu máximo de entrenamiento.', 'In 5/3/1, a half-done session no longer counts as a cycle week or lowers your training max.'],
      ['El aviso del peso para empezar sale una vez por entreno, no en cada ejercicio.', 'The starting-weight note shows once per workout, not on every exercise.'],
    ],
  },
  {
    version: '0.1.124',
    items: [
      ['Al empezar con un ejercicio, la subida de peso llega antes: si vas sobrado (a una repetición del máximo y sin esfuerzo alto), sube sin esperar al máximo.', 'When you start an exercise, weight goes up sooner: if you are cruising (one rep from the top and no high effort), it goes up without waiting for the max.'],
      ['Si te sobra mucho (tres repeticiones o más sobre el máximo), el salto es de dos escalones, nunca de más de un 25 %.', 'If you have a lot to spare (three reps or more over the top), the jump is two steps, never more than 25%.'],
      ['Un aviso en el ejercicio te explica por qué sube.', 'A note on the exercise tells you why it goes up.'],
    ],
  },
  {
    version: '0.1.123',
    items: [
      ['El cuestionario pide tu altura y tu peso (opcional) para calcular con qué peso empezar.', 'The questionnaire asks for your height and weight (optional) to work out your starting weights.'],
      ['En un ejercicio con carga que nunca has hecho, Serix propone el peso de partida según tu peso, tu altura, tu nivel y tu objetivo, y te lo explica. Después lo va subiendo solo.', 'For a loaded exercise you have never done, Serix suggests a starting weight from your weight, height, level and goal, and explains it. Then it raises it for you.'],
      ['Con la altura y el peso desde el principio, el programa evita desde el primer día lo que castiga las articulaciones si tienes sobrepeso.', 'With height and weight from the start, the program avoids joint-hard exercises from day one if you carry extra weight.'],
    ],
  },
  {
    version: '0.1.122',
    items: [
      ['Una rampa de pesos (100, 105, 110) sigue siendo rampa al subir: ya no se pone todo al peso de la serie más pesada.', 'A weight ramp (100, 105, 110) stays a ramp when you progress: it is no longer flattened to the heaviest set.'],
      ['Las kcal de un cardio cuentan su propio tiempo, y al apuntar un entreno pasado la duración sale de los tiempos de tus series.', 'A cardio\'s kcal use its own time, and when you log a past workout the duration comes from your sets\' times.'],
      ['Importar de Strong: la distancia va en metros (400 m ya no son 400 km) y «Running (Outdoor)» y «Cycling (Outdoor)» se emparejan.', 'Strong imports: distance is in metres (400 m is no longer 400 km) and “Running (Outdoor)” and “Cycling (Outdoor)” now match.'],
      ['Quien empieza no ve escaladores, gateo del oso, paso del cangrejo ni puente a una pierna, ni en el programa ni en el WOD.', 'Beginners no longer see mountain climbers, bear crawls, crab walks or single-leg bridges, in the program or the WOD.'],
      ['Sin pesas, Progreso cuenta las repeticiones totales en vez de «0 t»; Inicio no pone «0 kg la sem. pasada» y el cardio lleva icono de ruta y sin descanso.', 'With no weights, Progress counts total reps instead of “0 t”; Home skips “0 kg last week” and cardio gets a route icon and no rest.'],
      ['Una meta de peso por debajo de un IMC saludable ya no se guarda, y el tiempo de un WOD por tiempo no puede pasar del límite ni ser imposible.', 'A weight goal below a healthy BMI is no longer saved, and a for-time WOD result cannot exceed the cap or be impossibly short.'],
      ['En el modo foco, el primer + sube a las repeticiones de la serie anterior; el glosario explica top set, back-off y ritmo.', 'In focus mode the first + jumps to your previous reps; the glossary explains top set, back-off and pace.'],
    ],
  },
  {
    version: '0.1.121',
    items: [
      ['Con un top set y series ligeras detrás (110×3 y luego 90×12), la serie propuesta ya no repite el peso máximo con las 12 repeticiones.', 'After a top set and lighter back-off sets (110×3 then 90×12), the suggested sets no longer repeat the top weight with 12 reps.'],
      ['El cardio ya no sale con «0 kg»: en el historial, el informe y Perfil verás los km o el tiempo, y un cardio apuntado después dura lo que sus tiempos.', 'Cardio no longer shows “0 kg”: history, the report and Profile show km or time, and cardio logged afterwards lasts as long as its times.'],
      ['Al acabar una carrera o un remo ya no arranca el descanso de 1:30.', 'Finishing a run or a row no longer starts the 1:30 rest.'],
      ['Al sustituir un ejercicio pesado por uno de 8-12 repeticiones, el descanso baja a 2 minutos como mucho.', 'Swapping a heavy exercise for an 8-12 rep one now caps the rest at 2 minutes.'],
      ['La meta de peso explica por qué no se puede guardar; «Lastre» pasa a «Kg extra» y el WOD avisa de pesos exagerados.', 'The weight goal says why it cannot be saved; “Added weight” becomes “Extra kg” and the WOD warns about silly weights.'],
      ['Con sobrepeso, el WOD evita escaladores, hollow rock, peso muerto a una pierna y fondos en banco. Importar de Strong lee la distancia en metros y empareja bien «Barbell Row».', 'With extra weight, the WOD avoids mountain climbers, hollow rock, single-leg deadlifts and bench dips. Strong imports read distance in metres and match “Barbell Row” correctly.'],
      ['El glosario explica también RIR, 1RM estimado, drop set y la «C» del calentamiento.', 'The glossary also explains RIR, estimated 1RM, drop sets and the warm-up “C”.'],
    ],
  },
  {
    version: '0.1.120',
    items: [
      ['Un día pesado y otro ligero del mismo ejercicio ya no se mezclan: la progresión mira la última vez con las mismas repeticiones.', 'A heavy day and a light day of the same exercise no longer mix: progression looks at your last time with the same reps.'],
      ['Al cambiar un ejercicio de 3-6 repeticiones por uno con mancuernas, bandas o tu peso, pasa a 8-12.', 'Swapping a 3-6 rep exercise for a dumbbell, band or bodyweight one now moves it to 8-12.'],
      ['El WOD en marcha sigue si la app se recarga; «Parar» (WOD y temporizadores) pide confirmación, y el tiempo se puede escribir como 1234.', 'A running WOD survives a reload; “Stop” (WOD and timers) asks to confirm, and you can type the time as 1234.'],
      ['Cardio y ejercicios por tiempo: su progreso muestra distancia y tiempo, y el resumen ya no dice «0 kg movidos».', 'Cardio and timed exercises: their progress shows distance and time, and the summary no longer says “0 kg moved”.'],
      ['Principiantes sin material: sin gateo del oso. El glosario explica WOD, Tabata, tempo, déficit y más. Las fechas futuras de una copia se ajustan a tu hora local.', 'Beginners with no equipment: no bear crawl. The glossary explains WOD, Tabata, tempo, deficit and more. Future dates in a backup follow your local time.'],
    ],
  },
  {
    version: '0.1.119',
    items: [
      ['Las fechas futuras de una copia (entrenos, series y medidas) se quedan en hoy, y no inventan récords ni horas de más.', 'Future dates in a backup (workouts, sets and measurements) are set to today, so they no longer invent records or extra hours.'],
      ['Superseries: la cabecera dice el mismo descanso que el reloj (el mayor de la ronda), también tras una serie al fallo.', 'Supersets: the header shows the same rest as the timer (the longest in the round), also after a set to failure.'],
      ['Al añadir un ejercicio de aislamiento desde el editor de rutina, entra con 12-15 repeticiones y 1 minuto de descanso.', 'Adding an isolation exercise from the routine editor now starts it at 12-15 reps with 1 minute rest.'],
      ['Ejercicios con tu peso corporal: «kg extra» en lugar de «lastre», y ya no te pide «elegir un peso»; en Alternativas, la flexión normal ofrece primero la inclinada.', 'Bodyweight exercises: “kg extra” instead of “added”, and it no longer asks you to “pick a weight”; in Alternatives, a normal push-up offers the incline one first.'],
      ['Importar 20 entrenos o más desactiva el modo sencillo (RPE, tipos de serie, Comidas, Amigos); en modo sencillo, los récords muestran tu mejor serie tal cual.', 'Importing 20 workouts or more switches off simple mode (RPE, set types, Food, Friends); in simple mode, records show your best set as it is.'],
      ['Ayuda › Glosario con serie, RPE, 1RM, AMRAP, hidratos, lastre y más; el historial también busca en las notas; el aviso al apuntar el menú dice «Apuntado: Desayuno».', 'Help › Glossary with set, RPE, 1RM, AMRAP, carbs, added weight and more; history search also looks in notes; the toast after logging the menu reads “Desayuno logged”.'],
      ['«Proponme el menú» evita platos con demasiada grasa, y el gráfico de un ejercicio dice el año también a los lectores de pantalla.', '“Plan my menu” avoids dishes with too much fat, and an exercise chart gives the year to screen readers too.'],
    ],
  },
  {
    version: '0.1.118',
    items: [
      ['Al añadir un peso a mano hoy, cuenta como la pesada más reciente (antes la gráfica podía mostrar el cambio al revés).', 'When you add a weight by hand today, it counts as your latest weigh-in (the chart could show the change backwards before).'],
      ['Si un valor está fuera de rango (objetivo diario, comida a mano), el botón dice qué rango vale en vez de quedarse apagado sin más.', 'If a value is out of range (daily goal, manual food), the button says which range is valid instead of just staying greyed out.'],
      ['Avisa de un peso enorme en mancuernas (más de 100 kg en un ejercicio nuevo) y no pregunta «¿Qué peso?» cuando el ejercicio ya trae pesos (5/3/1).', 'It warns about a huge dumbbell weight (over 100 kg on a new exercise) and no longer asks “Which weight?” when the exercise already has weights (5/3/1).'],
      ['Principiantes: el peso muerto rígido ya no abre el día en frío, y con 5 o 6 días se avisa de que queda poco descanso.', 'Beginners: the stiff-leg deadlift no longer opens the day cold, and with 5 or 6 days you get a note that little rest is left.'],
      ['Objetivo diario: se empieza en «Poco activo» (antes «Activo» daba unas 300 kcal de más a quien empieza). «Proponme el menú» ya no pone casi un kilo de garbanzos ni 30 g de aceite.', 'Daily goal: it starts at “Lightly active” (“Active” gave beginners about 300 kcal too many). “Plan my menu” no longer suggests nearly a kilo of chickpeas or 30 g of oil.'],
      ['Progreso de un ejercicio: elige 3 meses, 6 meses, 1 año o todo; con mucho historial se agrupa por semanas y las fechas llevan el año.', 'Exercise progress: pick 3 months, 6 months, 1 year or all; with a long history it groups by week and the dates show the year.'],
      ['Superseries: el descanso de la ronda es el mayor de sus ejercicios. 5/3/1: el 1RM se rellena también con la sentadilla profunda, el press de hombros y el peso muerto sumo.', 'Supersets: the round\'s rest is the longest of its exercises. 5/3/1: the 1RM also fills in from the deep squat, the shoulder press and the sumo deadlift.'],
      ['Un ejercicio de aislamiento añadido a una rutina entra con 12-15 repeticiones y 1 minuto de descanso; «Peso movido» y «Lastre» se explican en pantalla.', 'An isolation exercise added to a routine starts at 12-15 reps with 1 minute rest; “Weight moved” and “Added” are explained on screen.'],
      ['Al importar una copia, los entrenos y medidas con fecha futura (reloj mal puesto en otro móvil) se quedan en hoy.', 'When importing a backup, workouts and measurements with a future date (wrong clock on another phone) are set to today.'],
    ],
  },
  {
    version: '0.1.117',
    items: [
      ['Tras 6 semanas o más sin un ejercicio, vuelve con un 10 % menos de peso y lo explica; con 3 semanas, mismo peso.', 'After 6 weeks or more without an exercise, it comes back 10% lighter and says why; after 3 weeks, the same weight.'],
      ['Modo foco: «Hecha» se puede alcanzar con Tab aunque aún falte el peso o las repeticiones (y dice por qué no se puede marcar); el botón de ajustar el entreno cabe en una línea; en el calentamiento solo hay un contador.', 'Focus mode: “Done” can be reached with Tab even when weight or reps are still missing (and says why it cannot be ticked); the adjust-workout button fits on one line; during warm-up there is only one counter.'],
      ['Inicio: tras una pausa larga, «Volver con calma» es la única propuesta (el entrenador espera).', 'Home: after a long break, “Ease back in” is the only suggestion (the coach waits).'],
      ['Perfil: «Instalar en el móvil» ya no va en negrita, con el color de acento.', 'Profile: “Install on your phone” is no longer bold, in the accent colour.'],
      ['«Funcional · 3 días»: el remo o la bici son un solo bloque de 10 minutos y los días duran parecido (unos 55 min en vez de 87).', '“Functional · 3 days”: the rower or bike is a single 10-minute block and the days take about the same (around 55 min instead of 87).'],
      ['WOD de referencia con escalera: el intermedio hace 15-12-9 y el avanzado 21-15-9.', 'Benchmark WOD with a ladder: intermediate does 15-12-9 and advanced 21-15-9.'],
      ['Al restaurar una copia o recibir datos de otro móvil, se queda tu idioma, tu tema y las novedades que ya viste; y una dirección con «//» ya no se confunde de pantalla.', 'Restoring a backup or receiving data from another phone keeps your language, theme and the news you already saw; and an address with “//” no longer lands on the wrong screen.'],
    ],
  },
  {
    version: '0.1.116',
    items: [
      ['Tras un parón de tres semanas o más, el ejercicio vuelve con el mismo peso y lo explica («Vuelves tras un parón»); en lineal, con las repeticiones fijas de siempre.', 'After a break of three weeks or more, an exercise comes back at the same weight and says why (“Back after a break”); in linear progression, with the usual fixed reps.'],
      ['Inicio: en el cartel, «Día 1» va pequeño y en naranja encima del nombre (también en el entreno en curso), y el nombre tiene más sitio.', 'Home: on the poster, “Day 1” is small and orange above the name (also on a workout in progress), and the name has more room.'],
      ['Comidas: junto a «−190 kcal de tus 2500» ahora se ve la meta de hoy (→ hoy 2310 kcal), la misma cifra del anillo.', 'Food: next to “−190 kcal from your 2500” you now see today’s goal (→ today 2310 kcal), the same number as the ring.'],
      ['«Lo que gastas»: un WOD cuenta como entreno intenso (8 MET) y gasta bastante más que las pesas; un AMRAP de 15 minutos con 80 kg pasa de ~50 a ~130 kcal.', '“What you burn”: a WOD counts as an intense workout (8 MET) and burns well above weights; a 15-minute AMRAP at 80 kg goes from ~50 to ~130 kcal.'],
      ['Dolor de 7 o más en un ejercicio: el aviso dice que hoy no lo fuerces, que bajes mucho el peso o lo cambies, y que lo mire un profesional si sigue.', 'Pain of 7 or more on an exercise: the warning says not to push it today, to go much lighter or swap it, and to see a professional if it persists.'],
      ['Programas «Casa» (mancuernas y peso corporal): más remo y bíceps en el día A y menos empuje, para que el tirón no quede muy por debajo.', '“Home” programs (dumbbells and bodyweight): more rowing and biceps on day A and less pushing, so pulling is not far behind.'],
      ['Amigos: un resumen con fecha de 1970 ya no se acepta, y compartir por QR también apaga el aviso del domingo.', 'Friends: a summary dated 1970 is no longer accepted, and sharing by QR also silences the Sunday reminder.'],
    ],
  },
  {
    version: '0.1.115',
    items: [
      ['La app nueva sí recarga cuando otra pestaña ya tiene la versión nueva o los datos son de solo lectura; antes se quedaba esperando un guardado que nunca llegaba.', 'The new version now reloads when another tab already has the new version or the data is read-only; before, it waited for a save that never came.'],
      ['Un entreno con solo calentamientos se descarta, salvo que tenga una molestia anotada o series de tu pareja.', 'A workout with only warm-ups is discarded, unless it has a noted discomfort or your partner’s sets.'],
      ['Tras 3 semanas o más sin hacer un ejercicio, no te propone subir el peso aunque la última vez llegaras al tope: vuelves con el mismo.', 'After 3 weeks or more without an exercise, it no longer suggests a heavier weight even if you hit the top last time: you come back with the same one.'],
      ['WOD: el AMRAP de un principiante dura entre 8 y 12 minutos.', 'WOD: a beginner’s AMRAP lasts 8 to 12 minutes.'],
      ['Inicio: con el aviso de copia a la vista, el consejo del entrenador espera; y «Día 1» ya no deja un punto suelto en el cartel.', 'Home: while the backup reminder is showing, the coach’s advice waits; and “Day 1” no longer leaves a stray dot on the poster.'],
    ],
  },
  {
    version: '0.1.114',
    items: [
      ['La app nueva no recarga si el guardado ha fallado o quedan cambios sin guardar: lo reintenta más tarde y no pierdes nada.', 'The new version no longer reloads if saving failed or changes are unsaved: it retries later and you lose nothing.'],
      ['Un entreno que dejaste abierto desde ayer ya no cuenta 16 horas: termina poco después de tu última serie.', 'A workout you left open since yesterday no longer counts 16 hours: it ends shortly after your last set.'],
      ['Entreno: un solo calentamiento antes del segundo básico pesado de otro músculo; solo calentamientos no se guarda como entreno; el aviso de descarga también sale en el modo foco, y dice «de este ejercicio» si solo es uno.', 'Workout: one warm-up set before a second heavy lift for another muscle; warm-ups alone are not saved as a workout; the deload note also shows in focus mode and says “for this exercise” if only one is deloaded.'],
      ['Descanso: una pestaña que estaba oculta cuando llegó el descanso de otra ya avisa al terminar; en la copia, los ids de las series son únicos en todo el entreno.', 'Rest: a tab that was hidden when another tab’s rest arrived now alerts when it ends; in backups, set ids are unique across the whole workout.'],
      ['Progreso: «Tus mejores marcas» pone los básicos antes que los aislados; Comidas junta «Marcar entreno» y su nota; el selector de fecha de Entrenamiento se ve al enfocarlo con el teclado.', 'Progress: “Your best lifts” puts compound lifts before isolation ones; Food groups “Mark workout” with its note; the date picker in Training shows focus when reached by keyboard.'],
    ],
  },
  {
    version: '0.1.113',
    items: [
      ['La app nueva espera a que termine de guardarse antes de recargar (antes recargaba a los 3 s y podía cortar el guardado); si falla, lo reintenta más tarde.', 'The new version waits for saving to finish before reloading (it used to reload after 3 s and could cut the save short); if it fails, it retries later.'],
      ['Copia de seguridad: más ligera (sin sangrías), ids repetidos dentro de un entreno ya no se mezclan y los días, minutos y objetivo semanal siempre son números enteros.', 'Backup: lighter (no indentation), repeated ids inside a workout no longer get mixed up, and days, minutes and weekly goal are always whole numbers.'],
      ['Rutinas: el detalle ya no repite «Llega a X reps para subir» en cada ejercicio; «Volver con calma» explica que la descarga es de todo el entreno.', 'Routines: the detail no longer repeats “Reach X reps to move up” on every exercise; “Ease back in” explains that the deload covers the whole workout.'],
      ['Importar: una hora con desfase corto («+02») se convierte bien; Escape en el temporizador no la reciben a la vez otros diálogos.', 'Import: a time with a short offset (“+02”) is converted correctly; Escape in the timer is no longer also received by other dialogs.'],
    ],
  },
  {
    version: '0.1.112',
    items: [
      ['Temporizador de intervalos y WOD: Escape pausa la cuenta en marcha (y cierra en pausa o al terminar), sin perder el entreno por una pulsación.', 'Interval timer and WOD: Escape pauses a running count (and closes when paused or finished), so one keypress never loses your workout.'],
      ['Pesos en lb: lo que apuntaste con un decimal (88,2 lb) sale igual en Récords, Ejercicios y el detalle de la rutina; el detalle de rutina usa una línea menos por ejercicio.', 'Weights in lb: what you logged with one decimal (88.2 lb) now reads the same in Records, Exercises and the routine detail; the routine detail uses one line less per exercise.'],
      ['Comidas: un día marcado a mano dice que mueve un poco la media de la semana; el menú vegetariano reconoce más carnes y mariscos (muslos, alitas, hígado, centollo…); los códigos UPC-E solo se leen si empiezan por 0.', 'Food: a day set by hand says it shifts your weekly average a little; the vegetarian menu recognises more meats and seafood (drumsticks, wings, liver, spider crab…); UPC-E codes are only read when they start with 0.'],
      ['Entrenamiento: la media de series por semana ya no sale a la cuarta parte por un entreno importado de hace años o un parón largo.', 'Training: the weekly sets average no longer drops to a quarter because of an old imported workout or a long break.'],
      ['Importar de Strong o Hevy: lee fechas con zona horaria o sin hora, descarta las imposibles, no importa un RPE fuera de 6-10 y guarda las notas de cada ejercicio; el aviso de fechas ilegibles se ve más.', 'Importing from Strong or Hevy: reads dates with a time zone or no time, discards impossible ones, skips an RPE outside 6-10 and keeps each exercise’s notes; the unreadable-dates warning is easier to see.'],
      ['Descanso: retroceder 15 s hasta agotarlo avisa como cualquier descanso, y una pestaña antigua ya no borra el descanso de otra.', 'Rest: going back 15 s until it runs out alerts like any rest, and a stale tab no longer deletes another tab’s rest.'],
      ['Comidas: lo de «Repetir lo de ayer» dice «día anterior» cuando miras otro día; «Tu rutina no cambia» ya no sale si la recuperación sí guarda una serie.', 'Food: “Repeat yesterday’s” says “previous day” when you look at another day; “Your routine stays the same” no longer shows when recovery does save a set.'],
      ['Entrenamiento: la pregunta de recuperación espera 48 h desde la última vez; el principiante no baja de 2 repeticiones en reserva en un bloque; el calentamiento de máquinas no acaba en 1 repetición; las más de 15 repeticiones no cuentan para el estancamiento.', 'Training: the recovery question waits 48 h after the last time; beginners never go below 2 reps in reserve in a block; machine warm-ups no longer end on 1 rep; sets over 15 reps do not count towards a stall.'],
      ['Programas: menos días de siete o más ejercicios casi todos a dos series, y una pasada final que cubre los mínimos semanales que queden cortos.', 'Programs: fewer days with seven or more exercises mostly at two sets, and a final pass that covers any weekly minimum still short.'],
    ],
  },
  {
    version: '0.1.111',
    items: [
      ['Temporizador de intervalos y WOD: una versión nueva de la app ya no recarga la pantalla con la cuenta en marcha.', 'Interval timer and WOD: a new app version no longer reloads the screen while the count is running.'],
      ['Descanso: si ya terminó hace rato al desbloquear el móvil, se cierra sin pitido ni voz tardíos.', 'Rest: if it ended a while ago when you unlock your phone, it closes without a late beep or voice.'],
      ['Cambiar de ejercicio: en gimnasio, las opciones con bandas dejan de salir las primeras.', 'Swapping an exercise: at the gym, band options no longer come first.'],
    ],
  },
  {
    version: '0.1.110',
    items: [
      ['5/3/1: si no haces la serie de máximas repeticiones, el máximo de entrenamiento ya no sube.', '5/3/1: if you skip the max-reps set, your training max no longer goes up.'],
      ['Perfil › Entrenamiento: el icono del calendario de las fechas se ve cuando tiene el foco.', 'Profile › Training: the calendar icon in date fields is visible when focused.'],
    ],
  },
  {
    version: '0.1.109',
    items: [
      ['Comidas: con «Lo que gastas» ya puedes marcar o quitar el entreno de hoy y de mañana.', 'Food: with “What you burn” you can now mark or remove today’s and tomorrow’s workout.'],
      ['Importar de Strong o Hevy: los nombres en japonés, ruso o polaco ya no se funden en un ejercicio, una duración absurda se queda en 24 h y avisa de las fechas ilegibles.', 'Importing from Strong or Hevy: Japanese, Russian or Polish names no longer merge into one exercise, an absurd duration is capped at 24 h and unreadable dates are reported.'],
      ['Ejercicios: la última marca de cada ejercicio lleva su unidad (kg o lb).', 'Exercises: each exercise’s last mark now shows its unit (kg or lb).'],
    ],
  },
  {
    version: '0.1.108',
    items: [
      ['Comidas: «Hoy descanso» ya funciona aunque sueles entrenar ese día, y con «Lo que gastas» mañana y la semana cuentan los días que marcaste.', 'Food: “Rest today” now works even if you usually train that day, and with “What you burn” tomorrow and the week count the days you set.'],
      ['Récords en la unidad de cada ejercicio; los códigos UPC-E se leen y una receta nunca sale con ración de 0 g.', 'Records use each exercise’s unit; UPC-E codes are read and a recipe never ends up with a 0 g portion.'],
    ],
  },
  {
    version: '0.1.107',
    items: [
      ['Programas: ningún día se queda en dos ejercicios y el pecho va menos por detrás de los femorales.', 'Programs: no day is left with only two exercises and chest trails hamstrings less.'],
      ['«Poco tiempo» acorta antes los descansos y deja fuera menos ejercicios.', '“Short on time” shortens rests first and leaves out fewer exercises.'],
      ['Quien empieza en gimnasio ya no tiene peso muerto desde el suelo ni andar a gatas; «Me costó» no baja del mínimo semanal.', 'Beginners in the gym no longer get floor deadlifts or crawls; “It was hard” never goes below the weekly minimum.'],
      ['Avisa de estancamiento aunque bajes y subas varias veces; el 5/3/1 usa la unidad de cada ejercicio y la biblioteca pregunta si tienes barra.', 'Stalls are flagged even if you drop and climb back repeatedly; 5/3/1 uses each exercise’s unit and the library asks if you have a bar.'],
      ['Menos texto repetido en Inicio, en «Volver con calma» y en el detalle de las rutinas.', 'Less repeated text on Home, in “Ease back in” and in routine details.'],
    ],
  },
  {
    version: '0.1.106',
    items: [
      ['«Poco tiempo» recorta menos: el primer ejercicio se queda en 3 series y, si sobra tiempo, vuelven series.', '“Short on time” cuts less: the first exercise keeps 3 sets and sets come back if time allows.'],
      ['La pregunta de recuperación va rotando de músculo, y la serie de más solo pasa a la rutina si la haces.', 'The recovery question rotates between muscles, and the extra set only reaches your routine if you do it.'],
      ['Los ejercicios en libras se ven en libras también en rutinas, marcas, lista, comparación e imagen de compartir.', 'Exercises logged in pounds now show in pounds in routines, records, the list, comparisons and the share image.'],
      ['Temporizador, WOD y descanso: mejor con teclado y lector de pantalla; Escape reduce el descanso.', 'Timer, WOD and rest: better with keyboard and screen reader; Escape shrinks the rest screen.'],
      ['Programas: sin saltos de verdad, bici y elíptica con sus 10 minutos, sin dominadas si no tienes barra y menos días de solo dos ejercicios.', 'Programs: really no jumps, bike and elliptical show their 10 minutes, no pull-ups without a bar and fewer two-exercise days.'],
    ],
  },
  {
    version: '0.1.105',
    items: [
      ['Al empezar un entreno: «Hoy voy con poco tiempo» lo acorta a 30, 45 o 60 minutos sin tocar tu rutina.', 'When starting a workout, “Short on time today” cuts it to 30, 45 or 60 minutes without changing your routine.'],
      ['Cada ejercicio puede apuntarse en kilos o en libras (menú del ejercicio → ajustes).', 'Each exercise can be logged in kilos or pounds (exercise menu → settings).'],
      ['Una vez por semana te pregunta cómo te recuperaste de un músculo y suma o quita una serie, sin pasarse de lo recomendado; se puede deshacer y pasa a la rutina al terminar (no en modo sencillo).', 'Once a week it asks how a muscle recovered and adds or removes a set, within the recommended limits; you can undo it and it reaches your routine when you finish (not in simple mode).'],
      ['Pausa por vacaciones, enfermedad o lesión (Perfil → Entrenamiento): no pierdes la racha ni salen avisos de entrenar, y se quita sola cuando vuelves.', 'Pause for holidays, illness or injury (Profile → Training): your streak is safe, no training reminders, and it ends by itself when you return.'],
      ['Ante un ejercicio atascado, un solo consejo a la vez: primero se prueba bajando el peso y, solo si sigue igual, se propone descargar o cambiarlo.', 'For a stuck exercise, one piece of advice at a time: first the weight is lowered, and only if it stays stuck do we suggest a deload or a swap.'],
      ['Pulidos: los retos dicen la unidad, la imagen de compartir elige tu mejor serie, la última vez en cardio muestra la distancia y al cambiar un ejercicio se conserva el tempo.', 'Polish: challenges show the unit, the share image picks your best set, last time in cardio shows the distance and swapping an exercise keeps its tempo.'],
      ['El menú vegetariano se pasa menos de calorías y tiene platos nuevos; «HIIT en casa» trabaja más la parte de atrás del muslo.', 'The vegetarian menu overshoots calories less and has new dishes; Home HIIT works the back of the thigh more.'],
      ['En gimnasio, si el tiempo da, el cardio incluye bici o elíptica; y el pecho ya no queda tan por detrás de los femorales.', 'In the gym, time permitting, cardio includes the bike or elliptical; and chest no longer trails hamstrings by so much.'],
      ['Arreglos de lectores de pantalla y teclado, de la edición de entrenos y de las sugerencias en libras.', 'Fixes for screen readers and keyboards, workout editing and suggestions in pounds.'],
      ['Más seguro con dos pestañas abiertas: no se pierden metas ni favoritos, y restaurar o borrar todo ya no se mezcla con la otra.', 'Safer with two tabs open: goals and favourites are no longer lost, and restoring or erasing everything no longer mixes with the other tab.'],
    ],
  },
  {
    version: '0.1.104',
    items: [
      ['Los programas y el menú, repasados: «HIIT en casa» con muchos menos burpees, un solo plato de huevo al día en el menú vegetariano y platos nuevos con tofu y legumbres.', 'Programs and menu reviewed: Home HIIT has far fewer burpees, the vegetarian menu has one egg dish a day and new tofu and legume dishes.'],
      ['Con un IMC de 30 o más, tampoco hay saltos en la biblioteca, el WOD ni al cambiar de ejercicio.', 'With a BMI of 30 or more, there are no jumps in the library, the WOD or exercise swaps either.'],
      ['Arreglado: un reto de equipo ya no cuenta dos veces a un amigo que se cambia el nombre, y con dos pestañas no se pierde el dolor apuntado.', 'Fixed: a team challenge no longer counts a renamed friend twice, and with two tabs logged pain is no longer lost.'],
      ['El modo foco explica por qué baja el peso, y esa bajada ya no sale en rojo en el resumen.', 'Focus mode explains why the weight drops, and that drop is no longer shown in red in the summary.'],
    ],
  },
  {
    version: '0.1.103',
    items: [
      ['Detalles: el apartado Legal se puede plegar, las tabletas pequeñas ya no ven el aviso de giro y en las series por tiempo del modo foco solo hay un botón naranja.', 'Small fixes: the Legal section can now be folded, small tablets no longer see the rotate notice and timed sets in focus mode have a single orange button.'],
    ],
  },
  {
    version: '0.1.102',
    items: [
      ['Los programas nuevos reparten mejor pecho y femoral, y el acondicionamiento ya no se queda en una sola serie.', 'New programs balance chest and hamstrings better, and conditioning is never just one set.'],
      ['Sin saltos también para quien tiene un IMC de 30 o más (según tu altura de Comidas y tu peso), aunque no sea principiante.', 'No jumps either for anyone with a BMI of 30 or more (from your height in Food and your weight), even if not a beginner.'],
    ],
  },
  {
    version: '0.1.101',
    items: [
      ['Menú vegetariano: actívalo en Comidas → Objetivo y las propuestas van sin carne ni pescado. Hay platos nuevos.', 'Vegetarian menu: turn it on in Food → Goal and suggestions have no meat or fish. There are new dishes.'],
      ['Al calcular tu objetivo, aviso si las calorías son muy pocas o si tu peso ya es saludable.', 'When working out your goal, you get a warning if the calories are very low or your weight is already healthy.'],
    ],
  },
  {
    version: '0.1.100',
    items: [
      ['El aviso de girar el móvil ya no sale en ordenadores y se puede cerrar para seguir en horizontal.', 'The rotate-your-phone notice no longer appears on computers, and you can close it to continue in landscape.'],
      ['«¡Reto ganado!» solo sale con el resultado definitivo (y dice si es empate), y al cambiar tu meta de peso se mide desde hoy.', '“Challenge won!” only appears once the result is final (and says if it is a tie), and changing your weight goal measures it from today.'],
      ['Cambiar de ejercicio y el WOD ya no proponen saltos a principiantes, y el cardio se cambia por cardio.', 'Swapping exercises and the WOD no longer suggest jumps to beginners, and cardio is swapped for cardio.'],
      ['Lo que se celebra sale arriba en Inicio, de uno en uno. Y mejor con lector de pantalla en el modo foco.', 'Celebrations now show at the top of Home, one at a time. Focus mode also works better with screen readers.'],
      ['Arreglados: la imagen para compartir en ejercicios por tiempo, las máquinas asistidas marcadas en rojo al mejorar y un parón al abrir Inicio.', 'Fixed: the share image for timed exercises, assisted machines shown in red when you improved, and a freeze when opening Home.'],
    ],
  },
  {
    version: '0.1.99',
    items: [
      ['Los programas nuevos para principiantes ya no llevan saltos (sentadilla con salto, burpees…): el acondicionamiento es de bajo impacto. Si tienes uno creado antes, genéralo otra vez para cambiarlo.', 'New programs for beginners no longer include jumps (jump squats, burpees…): conditioning is now low impact. If you made one earlier, generate it again to change it.'],
    ],
  },
  {
    version: '0.1.98',
    items: [
      ['La imagen para compartir un récord ya no sale con letra de periódico en los textos pequeños.', 'The record share image no longer uses a newspaper-style font for the small text.'],
      ['Más momentos que se celebran: al cumplir una meta de fuerza sale en el resumen con confeti dorado, e Inicio te avisa una vez de los logros de comida, cuerpo y retos, de tu meta de peso, de un reto ganado (para compartirlo) y del resumen de cada bloque terminado.', 'More moments worth celebrating: reaching a strength goal shows up in the workout summary with golden confetti, and Home tells you once about food, body and challenge achievements, your weight goal, a challenge you won (ready to share) and a recap of each finished block.'],
      ['Al llegar a la proteína del día, la barra se pone verde y da un latido.', 'When you hit your daily protein, the bar turns green and gives a pulse.'],
    ],
  },
  {
    version: '0.1.97',
    items: [
      ['Serix se usa en vertical: si giras el móvil, un aviso te pide volver a ponerlo recto (en Android instalada, además, se bloquea el giro).', 'Serix works in portrait: if you turn your phone sideways, a notice asks you to turn it back (on an installed Android app the rotation is also locked).'],
      ['Más celebración: suena un acorde al terminar el entreno (si tienes el sonido activado), el visto de cada serie rebota y se dibuja, los últimos 3 segundos del descanso laten, el resumen destaca el objetivo cumplido (puntos dorados) y los hitos de racha (4, 12, 26… semanas), e Inicio te saluda según la hora.', 'More celebration: a chord plays when you finish a workout (if sound is on), each set\'s tick bounces and draws itself, the last 3 seconds of rest pulse, the summary highlights a reached goal (golden dots) and streak milestones (4, 12, 26… weeks), and Home greets you by time of day.'],
      ['Al terminar el entreno, el resumen pone el récord y los logros arriba, un botón «Compartir» en cada récord y qué entreno toca después. En el modo foco, «Última serie» antes de la última, «ejercicio completado» al descansar y entradas suaves entre ejercicios y series.', 'When you finish, the summary puts the record and achievements first, a “Share” button on each record and which workout is next. In focus mode: “Last set” before the final one, “exercise done” while resting and smooth entrances between exercises and sets.'],
      ['Si es tu primer entreno, o vuelves tras dos semanas o más sin entrenar, el resumen te lo celebra con un mensaje.', 'If it\'s your first workout, or you\'re back after two weeks or more without training, the summary celebrates it with a message.'],
    ],
  },
  {
    version: '0.1.96',
    items: [
      ['El resumen del entreno muestra cómo va tu semana (un punto por entreno del objetivo, «objetivo cumplido» y tu racha), las cifras entran una a una, con récord el confeti es mayor y dorado, y el móvil vibra al terminar.', 'The workout summary shows how your week is going (a dot per workout of your goal, “goal reached” and your streak), the numbers come in one by one, a record brings bigger golden confetti, and the phone vibrates when you finish.'],
      ['La imagen para compartir el entreno tiene más fondo: brillo cálido tras el mapa muscular y ejercicios con puntos y líneas de separación.', 'The workout share image has more depth: a warm glow behind the muscle map and exercises with bullets and divider lines.'],
      ['Al terminar un entreno lo celebras con confeti (dos cañones y lluvia) y una insignia animada; si hay récord, sale destacado. Sin animaciones si tienes activado «reducir movimiento».', 'Finishing a workout is now celebrated with confetti (two cannons and a rain) and an animated badge; a new record is highlighted. No animations if you have “reduce motion” on.'],
      ['En el modo foco, al marcar una serie aparece la pregunta del esfuerzo (RPE) en el descanso, y también tras la última; antes solo se veía al salir del foco. Y el desplegable de tiempo del editor de rutinas tiene nombre para el lector de pantalla.', 'In focus mode, ticking a set now asks for the effort (RPE) during the rest, and after the last one too; before, you only saw it after leaving focus. And the time dropdown in the routine editor now has a name for screen readers.'],
      ['El tiempo de un ejercicio en el editor de rutinas ya no se ve como «0:15» cuando es otro (40 s de una copia, por ejemplo), y el foco dice «1 rep» en singular.', 'The time of an exercise in the routine editor no longer shows as “0:15” when it is something else (40 s from a backup, for example), and focus mode says “1 rep” in the singular.'],
    ],
  },
  {
    version: '0.1.95',
    items: [
      ['Los programas para quien empieza ya no llevan fondos en banco (cargan mucho el hombro) salvo que no haya otra opción.', 'Programmes for beginners no longer include bench dips (hard on the shoulders) unless there is no other option.'],
      ['Al tocar un tiempo ya apuntado se selecciona entero para escribir encima; en el foco, las drop sets llevan el número de su serie, los ejercicios por tiempo enseñan «Última vez» y «Hecha» apagada se lee mejor; y cerrar el aviso de descanso en una pestaña ya no para el de otra.', 'Tapping a time already logged selects it all so you can type over it; in focus mode, drop sets show their own set number, timed exercises show “Last time” and the greyed-out “Done” reads better; and dismissing the rest alert in one tab no longer stops the one in another.'],
      ['En pantallas muy estrechas, el nombre de la rutina que te toca hoy ya no se corta («Día 1 · Cuerpo…»).', 'On very narrow screens, the name of today’s routine is no longer cut off (“Day 1 · Full…”).'],
      ['En el modo foco, los ejercicios por lados cuentan una serie por pareja («Serie 2 de 3») y dicen si toca el lado izquierdo o el derecho; y puedes escribir un tiempo seguido («1:30») sin que se cierre el teclado.', 'In focus mode, one-sided exercises count one set per pair (“Set 2 of 3”) and say whether it is the left or right side; and you can type a time in one go (“1:30”) without the keyboard closing.'],
      ['En el modo foco, «Hecha» dice por qué está apagada y se lee mejor, y el aviso inicial es igual en claro y en oscuro.', 'In focus mode, “Done” says why it is off and is easier to read, and the first-time notice looks the same in light and dark.'],
      ['Al importar una copia, los entrenos con hora de fin imposible, los días que no existen y las fechas de copia en el futuro ya no dan problemas; la cámara de «Pasar a otro móvil» se apaga si falla.', 'When importing a backup, workouts with an impossible end time, days that do not exist and backup dates in the future no longer cause trouble; the camera in “Move to another phone” switches off if it fails.'],
    ],
  },
  {
    version: '0.1.94',
    items: [
      ['«Tus mejores marcas» pone primero las de barra y máquina: las dominadas y fondos ya no se mezclan con kilos levantados.', '“Your best lifts” now lists barbell and machine lifts first: pull-ups and dips are no longer mixed in with weight lifted.'],
      ['El aviso de recuperación agrupa los músculos que tardan lo mismo, en vez de repetir las horas en cada uno.', 'The recovery notice groups muscles that take the same time, instead of repeating the hours for each.'],
      ['Al importar de Strong o Hevy, «Lunges», «Overhead Press (Dumbbell)» y «Rope Pushdown» se reconocen, y se leen distancias en km o millas.', 'When importing from Strong or Hevy, “Lunges”, “Overhead Press (Dumbbell)” and “Rope Pushdown” are recognised, and distances in km or miles are read.'],
      ['En el modo foco, al desaparecer el aviso inicial ya no se mueven los botones.', 'In focus mode, the first-time notice leaving no longer makes the buttons jump.'],
      ['Los iconos de nivel del alta se ven mejor, y «¿Quieres ver más funciones?» solo sale si hay algo que mostrar.', 'The level icons in the questionnaire are easier to see, and “Want to see more features?” only shows when there is something to show.'],
      ['Los enlaces de Legal y privacidad se tocan con más facilidad.', 'The links in Legal and privacy are easier to tap.'],
    ],
  },
  {
    version: '0.1.93',
    items: [
      ['Si calculas tus calorías al empezar o quieres perder grasa, Comidas se queda en la barra de abajo.', 'If you work out your calories at the start or want to lose fat, Food stays in the bottom bar.'],
      ['Si empezaste en modo sencillo, tras unos entrenos Inicio te ofrece ver Comidas, retos y calculadoras.', 'If you started in simple mode, after a few workouts Home offers to show Food, challenges and calculators.'],
      ['Comidas sin objetivo ni nada apuntado ya no enseña «0 kcal · 0 g» como si fuera un dato.', 'Food with no goal and nothing logged no longer shows “0 kcal · 0 g” as if it were data.'],
      ['Los iconos de nivel del alta (principiante, intermedio, avanzado) quedan centrados y se distinguen mejor.', 'The level icons in the questionnaire (beginner, intermediate, advanced) are now centred and easier to tell apart.'],
      ['El aviso del modo foco ya no queda nunca encima de los botones.', 'The focus mode notice never sits on top of the buttons any more.'],
      ['Al importar de Strong o Hevy, los nombres cortos («Squat», «Curl») ya no se confunden con otros ejercicios, y se leen las cabeceras con unidad y las horas AM/PM.', 'When importing from Strong or Hevy, short names (“Squat”, “Curl”) are no longer mixed up with other exercises, and headers with units and AM/PM times are read.'],
      ['Al pasar datos con QR, si tocas «Abrir la cámara» dos veces ya no se queda la cámara encendida.', 'When moving data by QR, tapping “Open the camera” twice no longer leaves the camera on.'],
    ],
  },
  {
    version: '0.1.92',
    items: [
      ['Quien empieza de cero ve solo lo esencial: Comidas, retos y calculadoras quedan escondidos y se activan en Perfil → Mostrar más funciones.', 'Beginners now see only the essentials: Food, challenges and calculators start hidden and can be switched on in Profile → Show more features.'],
      ['La barra de abajo reparte bien las pestañas cuando escondes Comidas.', 'The bottom bar now spaces the tabs evenly when you hide Food.'],
    ],
  },
  {
    version: '0.1.91',
    items: [
      ['En el descanso del modo foco, el aviso del principio ya no tapa «Saltar descanso» en móviles Android.', 'During rest in focus mode, the first-time notice no longer covers “Skip rest” on Android phones.'],
    ],
  },
  {
    version: '0.1.90',
    items: [
      ['Si empiezas un entreno con otro abierto, ahora se avisa de cuál tienes en curso.', 'Starting a workout while another is open now tells you which one is in progress.'],
      ['Con letra muy grande en móviles pequeños: se leen los nombres de los ejercicios y nada tapa el descanso.', 'With very large text on small phones: exercise names are readable and nothing covers the rest timer.'],
      ['Se explica por qué una cantidad o un peso imposible no vale, y se avisa si tu ejercicio repite nombre.', 'It now explains why an impossible amount or weight is rejected, and warns if your exercise reuses a name.'],
    ],
  },
  {
    version: '0.1.89',
    items: [
      ['Detalles: ejes de las gráficas más claros, «Pocas series» en vez de «Poco volumen», los días del alta caben en móviles pequeños y el aviso de récord ya no tapa el modo foco.', 'Details: clearer chart axes, “Few sets” instead of “Low volume”, setup days fit small phones and the record notice no longer overlaps focus mode.'],
      ['El objetivo diario usa tu última pesada: ya no apunta como de hoy un peso antiguo, y si llegas a bajo peso deja de restar calorías.', 'The daily goal uses your latest weigh-in: it no longer logs an old weight as today’s, and stops cutting calories if you become underweight.'],
      ['En dominadas y fondos, pesar más ya no cuenta como récord.', 'On pull-ups and dips, weighing more no longer counts as a record.'],
      ['Lo que añade «Tu entrenador» llega con sus repeticiones y respeta tu nivel.', 'What “Your coach” adds now comes with fitting reps and respects your level.'],
      ['Salir de una receta o un alimento a medias pregunta antes de descartarlo.', 'Leaving a half-written recipe or food now asks before discarding it.'],
      ['Detalles: se dice qué falta para guardar el objetivo, no sale «−-0 kcal» y arreglos en favoritos, escáner, series por lados y textos.', 'Details: it tells you what is missing to save the goal, no more “−-0 kcal”, plus fixes for favourites, the scanner, per-side sets and wording.'],
    ],
  },
  {
    version: '0.1.88',
    items: [
      ['«Tu entrenador» propone ejercicios más lógicos cuando falta un grupo: en un gimnasio, con peso en vez de flexiones o aguantar contra la pared.', '“Your coach” now suggests more sensible exercises for a missing muscle group: in a gym, weighted ones instead of push-ups or wall sits.'],
      ['Sin barra de dominadas, los días cortos de un programa se completan en vez de quedarse en dos ejercicios.', 'Without a pull-up bar, short program days are now filled in instead of ending up with just two exercises.'],
    ],
  },
  {
    version: '0.1.87',
    items: [
      ['Si con días cortos el pecho o el femoral se quedan algo cortos, el programa lo dice.', 'If short days leave chest or hamstrings a bit low, the program now says so.'],
      ['El generador explica por qué, empezando, los días salen más cortos que el tiempo elegido.', 'The generator explains why, for beginners, days come out shorter than the chosen time.'],
      ['«Otra propuesta» ya no da programas descompensados, y la flexión en pino solo sale sin material.', '“Another one” no longer gives unbalanced programs, and handstand push-ups only appear without equipment.'],
      ['En un gimnasio, para cambiar un ejercicio se proponen antes pesas y poleas que bandas.', 'In a gym, weights and cables are now suggested before bands when swapping an exercise.'],
      ['Detalles: el título del entreno no deja la letra sola y no salen botones de subir peso con el peso a cero.', 'Details: the workout title no longer leaves the letter alone, and no add-weight buttons appear at zero weight.'],
      ['También: borrar la única pesada no quita el peso que dice Comidas, se avisa si un amigo se reconoce solo por el nombre, no salen tres flexiones el mismo día teniendo material y los días del alta se tocan mejor en móviles pequeños.', 'Also: deleting your only weigh-in keeps the weight set in Food, you are warned when a friend is matched by name only, no three push-up variations in a day when you have equipment, and the setup days are easier to tap on small phones.'],
    ],
  },
  {
    version: '0.1.86',
    items: [
      ['Con bajo peso ya no se propone comer menos de lo que gastas, y se avisa si la meta de peso baja de ahí.', 'With a low body weight the app no longer suggests eating less than you burn, and warns if your weight goal goes below that.'],
      ['La cámara guiada se ve bien también con el tema claro.', 'The guided camera is now readable in the light theme too.'],
      ['Al editar un entreno, «atrás» también pregunta antes de descartar los cambios.', 'When editing a workout, going back now asks before discarding changes too.'],
      ['Los saltos y el cardio ya no cuentan como series de fuerza en Progreso.', 'Jumps and cardio no longer count as strength sets in Progress.'],
      ['Al guardar un programa, tu meta semanal se ajusta a sus días.', 'Saving a program now sets your weekly goal to its days.'],
      ['Programas generados con algo más de pecho y, en gimnasio, con press de verdad en vez de flexiones.', 'Generated programs have a bit more chest work and, in the gym, real presses instead of push-ups.'],
      ['Fecha prevista de las metas con su año, y el editor de entrenos dice si el peso es ayuda, lastre o por mancuerna.', 'Estimated goal dates show the year, and the workout editor says whether the weight is assistance, added or per dumbbell.'],
    ],
  },
  {
    version: '0.1.85',
    items: [
      ['Una foto de progreso de hoy ya se puede guardar también antes de las 12:00.', 'A progress photo dated today can now be saved before 12:00 too.'],
      ['El generador ya no pone flexiones muy duras a quien empieza, ni la flexión en pino a 12-20 repeticiones, ni la inclinada a quien ya tiene nivel.', 'The generator no longer gives very hard push-ups to beginners, handstand push-ups for 12-20 reps, or incline push-ups to experienced users.'],
      ['Al borrar una medida de peso, dominadas y fondos dejan de contarla.', 'Deleting a body weight entry now removes it from pull-ups and dips too.'],
      ['Al editar un entreno, los ejercicios asistidos, por mano o por lados se apuntan como toca, con izquierda y derecha.', 'When editing a workout, assisted, per-hand and one-side exercises are logged correctly, with left and right.'],
      ['Ver un programa generado ya no cambia tu material ni tu perfil hasta que lo guardas.', 'Previewing a generated program no longer changes your equipment or profile until you save it.'],
      ['El aviso de «Deshacer» ya no tapa las preguntas de confirmación, y el avance de los logros se lee mejor.', 'The “Undo” notice no longer covers confirmation questions, and achievement progress is easier to read.'],
      ['«Tus mejores marcas» ya no deja un hueco vacío cuando aún no hay evolución que mostrar.', '“Your best lifts” no longer leaves an empty gap when there is no progress to show yet.'],
      ['Al editar un entreno, si tienes cambios sin guardar, se pregunta antes de descartarlos.', 'When editing a workout with unsaved changes, you are asked before they are discarded.'],
      ['Si las fotos de progreso no se pueden leer o exportar, la app lo dice.', 'If progress photos cannot be read or exported, the app says so.'],
      ['En los programas generados, el abdomen va al final del día y no salen dos aperturas de pecho juntas.', 'In generated programs, abs come at the end of the day and there are no two chest flys on the same day.'],
      ['Pequeños arreglos: el modo foco en pantallas bajas, lectores de pantalla y la fecha prevista de las metas muy lejanas.', 'Small fixes: focus mode on short screens, screen readers and the estimated date of very distant goals.'],
    ],
  },
  {
    version: '0.1.84',
    items: [
      ['Programas generados con más pecho: si se quedaba muy atrás, un press de hombro de la semana pasa a ser de pecho.', 'Generated programs have more chest work: if it lagged far behind, one weekly shoulder press becomes a chest press.'],
    ],
  },
  {
    version: '0.1.83',
    items: [
      ['En el modo foco, el aviso «Se abre solo…» ya no tapa el botón «Hecha».', 'In focus mode, the “Opens by itself…” notice no longer covers the “Done” button.'],
      ['En «Este mes», los datos del mes pasado ya no se parten por la mitad en pantallas pequeñas.', 'In “This month”, last month’s figures no longer break in half on small screens.'],
      ['Los amigos que añades con QR también llevan identificador, como los del enlace.', 'Friends you add by QR now carry an identifier too, like those from the link.'],
      ['Las pestañas de Progreso y los botones kg/lb de la bienvenida se tocan mejor con el dedo.', 'The Progress tabs and the kg/lb buttons in the welcome are easier to tap.'],
      ['«Fibra, azúcares y sal» se ve como un enlace en Comidas.', '“Fibre, sugars and salt” now looks like a link in Food.'],
      ['La meta de peso ya no promete fechas a décadas vista cuando el ritmo es casi nulo.', 'Weight goals no longer promise dates decades away when the pace is almost zero.'],
      ['Quien empieza en casa con bandas, suspensión o mancuernas tampoco recibe ya las flexiones más duras.', 'Beginners training at home with bands, suspension or dumbbells no longer get the harder push-ups either.'],
      ['Un ejercicio propio ya no se puede guardar con un nombre que se ve en blanco.', 'A custom exercise can no longer be saved with a name that looks blank.'],
      ['En Perfil, el número junto a «Retos con amigos» dice que son amigos, no retos.', 'In Profile, the number next to “Friend challenges” now says it counts friends, not challenges.'],
      ['Programas más equilibrados: casi no salen semanas con mucho más femoral que cuádriceps, ni con el bíceps disparado.', 'More balanced programs: weeks with far more hamstring than quad work, or with runaway biceps volume, are now rare.'],
      ['El generador avisa cuando, con el tiempo elegido, varios músculos se quedan cortos.', 'The generator now warns when, with the chosen time, several muscles fall short.'],
      ['Una copia o unos datos dañados ya no rompen las pantallas de historial ni de amigos.', 'A damaged backup or damaged data no longer breaks the history or friends screens.'],
      ['El «¡Bien!» a un amigo renombrado como «Carlos (2)» le llega con su nombre real.', 'A cheer to a friend shown as “Carlos (2)” now reaches them under their real name.'],
      ['El informe dice qué es un día «dentro de tu objetivo»: calorías a ±10 % del objetivo.', 'The report now says what a day “within your goal” means: calories within ±10% of the goal.'],
      ['Un nombre de comida guardada largo ya no corta un emoji por la mitad.', 'A long saved-meal name no longer cuts an emoji in half.'],
    ],
  },
  {
    version: '0.1.82',
    items: [
      ['«Perder grasa» de 3 días suma abdomen suficiente: un día cambia los saltos por un ejercicio de abdomen.', 'Three-day “Fat loss” programs now get enough abs work: one day swaps the jumps for an abs exercise.'],
      ['Ejercicio nuevo: elevación lateral con kettlebell, que ya sale en los programas con kettlebell.', 'New exercise: kettlebell lateral raise, which now appears in kettlebell programs.'],
      ['Quien empieza sin material ya no recibe flexiones con los pies elevados ni en pica: flexión normal o inclinada.', 'Beginners with no equipment no longer get feet-elevated or pike push-ups: regular or incline push-ups instead.'],
      ['Dos amigos con el mismo nombre ya no se pisan en Amigos, y quien cambia de nombre no sale duplicado (los enlaces nuevos llevan un identificador).', 'Two friends with the same name no longer overwrite each other in Friends, and someone who changes their name doesn’t show up twice (new links carry an identifier).'],
      ['Un entreno que se quedó abierto de ayer ya no impide que la app se actualice sola.', 'A workout left open from yesterday no longer stops the app from updating itself.'],
      ['Con muchos años de entrenos, Progreso y Amigos cuentan los récords del mes bastante más rápido.', 'With years of workouts, Progress and Friends count this month’s records much faster.'],
      ['La bienvenida de la primera visita ya no da un salto al cargar la app y se lee mejor.', 'The first-visit welcome no longer jumps when the app loads and is easier to read.'],
      ['Las filas de récords miden lo suficiente para tocarlas con el dedo, y el contador de agua cabe en pantallas pequeñas.', 'Record rows are big enough to tap with a finger, and the water counter fits on small screens.'],
      ['«Récord batido» y «récords batidos» se dicen igual en Inicio y en el informe.', '“Record broken” and “records broken” are worded the same on Home and in the report.'],
      ['A final de mes, «Este mes» compara bien con el mes anterior.', 'At the end of the month, “This month” compares correctly with the previous month.'],
      ['En máquinas asistidas, pasar de 40 a 30 kg de ayuda se ve como mejora al comparar con el entreno anterior.', 'On assisted machines, going from 40 to 30 kg of assistance now shows as a change when comparing with your last workout.'],
      ['Un peso con fecha futura ya no cuenta en la meta de peso ni en los logros del cuerpo.', 'A weight with a future date no longer counts toward the weight goal or body achievements.'],
      ['Un entreno que se cerró días después no sale como «el más largo» del año.', 'A workout that was closed days later no longer shows as your “longest” of the year.'],
      ['Si compartir una imagen falla por otra causa que cancelar, se descarga en vez de perderse.', 'If sharing an image fails for a reason other than cancelling, it downloads instead of being lost.'],
    ],
  },
  {
    version: '0.1.81',
    items: [
      ['«Perder grasa» y otros programas de gimnasio llevan elevaciones laterales en más casos, sin quitarle series al pecho.', '“Fat loss” and other gym programs include lateral raises in more cases, without taking sets away from the chest.'],
      ['Dos avisos por voz seguidos ya no se pisan: suena solo el último.', 'Two voice alerts in a row no longer overlap: only the latest plays.'],
      ['La bienvenida de la primera visita solo sale en español o inglés y no a quien ya usa la app.', 'The first-visit welcome only appears in Spanish or English and not for people already using the app.'],
      ['En Progreso, «Este mes» ya no parece una caída a principios de mes: dice lo que llevabas el mes pasado a esta altura, sin flechas.', 'In Progress, “This month” no longer looks like a drop early in the month: it shows what you had last month by now, without arrows.'],
      ['Al cambiar de pantalla con el dedo, el título ya no sale rodeado de un recuadro grande: solo se ve si navegas con teclado.', 'When you change screens with your finger, the title is no longer surrounded by a big box: it only shows if you navigate with a keyboard.'],
      ['El aviso del modo foco flota sobre la pantalla y, al irse, ya no mueve el contenido.', 'The focus mode notice floats over the screen and, when it goes away, no longer shifts the content.'],
      ['La primera vez que abres la app, la bienvenida sale casi al instante (en la 0.1.80 el navegador la bloqueaba).', 'The first time you open the app, the welcome appears almost instantly (in 0.1.80 the browser blocked it).'],
      ['Quien empieza en el gimnasio, también con las rutinas de la biblioteca, no recibe sentadilla a fondo, remo con barra ni press de hombros con barra.', 'Beginners at the gym, also with the library routines, no longer get deep squats, barbell rows or barbell shoulder press.'],
      ['Si se actualiza la app a mitad de entreno, se carga la versión nueva al volver a ella en cuanto terminas.', 'If the app updates mid-workout, the new version loads when you come back to it once you are done.'],
      ['Un peso con fecha futura ya no cuenta como tu peso en Amigos y retos.', 'A weight with a future date no longer counts as your weight in Friends and challenges.'],
    ],
  },
  {
    version: '0.1.80',
    items: [
      ['Parar el descanso desde otra pestaña ya no deja sonando el audio del aviso de pantalla bloqueada en la primera.', 'Stopping the rest from another tab no longer leaves the lock-screen alert audio playing in the first one.'],
      ['Un peso apuntado con fecha futura ya no tapa tus pesadas reales en el recordatorio de pesarse.', 'A weight logged with a future date no longer hides your real weigh-ins in the weigh-in reminder.'],
      ['Los avisos por voz del descanso no se pierden cuando uno corta al anterior.', 'Rest voice alerts are no longer lost when one cuts off the previous one.'],
      ['Al importar un CSV, «1,234,567» se lee como miles y no como cero.', 'When importing a CSV, “1,234,567” is read as thousands, not zero.'],
      ['«Legal y privacidad» tiene su título en la pestaña, y el Informe del mes tiene el mismo tamaño de texto en todas sus partes y explica mejor cuando ningún día cuadra con tu objetivo.', '“Legal and privacy” has its own tab title, and the monthly Report uses one text size throughout and explains better when no day matched your goal.'],
      ['En el gimnasio, los programas generados ya no llevan ejercicios con bandas ni de suspensión.', 'In the gym, generated programs no longer include band or suspension exercises.'],
      ['La primera vez que abres la app, la bienvenida sale casi al instante, sin esperar a que cargue todo.', 'The first time you open the app, the welcome appears almost instantly, without waiting for everything to load.'],
    ],
  },
  {
    version: '0.1.79',
    items: [
      ['Al importar un CSV, los pesos con miles («1.234,5» o «1,234.5») se leen bien en vez de quedar en cero.', 'When importing a CSV, weights with thousands separators (“1.234,5” or “1,234.5”) are read correctly instead of becoming zero.'],
      ['Copiar un día de comidas a hoy o a mañana se puede deshacer.', 'Copying a day of meals to today or tomorrow can be undone.'],
      ['En pantallas muy estrechas, los días de entreno del Perfil pasan a otra fila en vez de achicarse.', 'On very narrow screens, the training days in Profile wrap to another row instead of shrinking.'],
      ['Buscar «sentadilla completa con barra» sigue encontrando la sentadilla profunda.', 'Searching “sentadilla completa con barra” still finds the deep squat.'],
      ['Quien empieza en el gimnasio ya no recibe sentadilla con barra a fondo, remo inclinado con barra ni press en el suelo: prensa, goblet y remos en polea; y con suspensión hay elevación lateral.', 'Beginners at the gym no longer get deep barbell squats, bent-over barbell rows or floor presses: leg press, goblet squats and cable rows; and suspension programs now have a lateral raise.'],
      ['Los programas sin material (y con mancuernas) incluyen deslizamientos de isquios, que antes faltaban.', 'Programs with no equipment (and with dumbbells) include hamstring slides, which were missing before.'],
      ['Medidas, Fotos de progreso, Retos con amigos y el Informe tienen su título en la pestaña, y los nombres largos de Rutinas ocupan dos líneas.', 'Measurements, Progress photos, Friend challenges and the Report have their own tab title, and long names in Routines take two lines.'],
      ['Si el modo foco se abre solo, un aviso unos segundos te deja desactivarlo con un botón, y el descanso tras un calentamiento dice cuál toca.', 'If focus mode opens by itself, a notice for a few seconds lets you turn that off with a button, and the rest after a warm-up says which one is next.'],
      ['La sentadilla «completa» del catálogo pasa a llamarse «Sentadilla profunda con barra», para distinguirla de la «Sentadilla con barra».', 'The catalog’s “full” squat is now called “Deep barbell squat”, to tell it apart from the “Barbell squat”.'],
      ['El historial en CSV incluye una columna con la nota de cada ejercicio, si la has escrito.', 'The CSV history includes a column with each exercise’s note, if you wrote one.'],
      ['La pantalla ya no se queda encendida de más al salir del entreno o del temporizador si el permiso tardaba en llegar.', 'The screen no longer stays on after leaving the workout or timer when the permission was slow to arrive.'],
      ['Los programas generados llevan más elevaciones laterales y trabajo de deltoides posterior (hombro) cuando hay material y tiempo.', 'Generated programs now include more lateral raises and rear-delt work when there is equipment and time.'],
      ['Al terminar un entreno en pareja ya no se pierden las series de tu pareja en un ejercicio donde tú no hiciste ninguna.', 'Finishing a partner workout no longer loses your partner’s sets on an exercise where you did none.'],
      ['Escribir un tempo en la rutina ya no borra el anterior hasta que está completo, y «Guardar como rutina» conserva el tempo.', 'Typing a tempo in a routine no longer erases the old one until it is complete, and “Save as routine” keeps the tempo.'],
      ['Si el ejercicio pide un número fijo de repeticiones, el modo foco dice «8 repeticiones» y no «8-8».', 'When an exercise asks for a fixed number of reps, focus mode says “8 reps” instead of “8-8”.'],
    ],
  },
  {
    version: '0.1.78',
    items: [
      ['Repetir un entrenamiento conserva el cálculo por porcentaje o 5/3/1 y el tempo de su rutina.', 'Repeating a workout keeps the percentage or 5/3/1 calculation and the tempo of its routine.'],
      ['Una serie sin peso con más de 100 repeticiones o más de 4 horas ya se puede confirmar con «Sí, es correcto».', 'A set with no weight and over 100 reps or over 4 hours can now be confirmed with “Yes, it is right”.'],
      ['En el modo foco, el calentamiento se cuenta aparte («Calentamiento · 1 de 4») y «1 rep» va en singular.', 'In focus mode the warm-up is counted on its own (“Warm-up · 1 of 4”) and “1 rep” is singular.'],
      ['Cada pantalla del Perfil tiene su título en la pestaña y el tiempo del informe no se parte en dos líneas.', 'Each Profile screen has its own tab title, and the report time no longer wraps onto two lines.'],
    ],
  },
  {
    version: '0.1.77',
    items: [
      ['Puedes borrar alimentos propios y recetas de «Mis alimentos».', 'You can delete your own foods and recipes from “My foods”.'],
      ['Textos más claros: «lo habitual», «Volumen», «Tus retos», «ejercicios sin alternativa», suplementos en tu idioma y kg en Rachas.', 'Clearer wording: “usual”, “Volume”, “Your challenges”, “no alternative” swaps, supplements in your language and units in Streaks.'],
      ['La Liga se ve bien en pantallas estrechas y la gráfica de 8 semanas alinea las columnas.', 'The league fits narrow screens and the 8-week chart lines up its columns.'],
      ['El modo foco te dice cómo elegir el peso la primera vez.', 'Focus mode tells you how to pick your first weight.'],
      ['Cada pantalla tiene su título en la pestaña y las comidas y el informe llevan sus encabezados.', 'Each screen has its own tab title, and meals and the report have proper headings.'],
      ['Los avisos de «Perder grasa» (menores) y de recetas se asocian a su campo para lectores de pantalla.', 'The “Lose fat” (under 18) and recipe messages are tied to their field for screen readers.'],
      ['Las notas largas y los objetivos de comida altos ya no se recortan al restaurar una copia o pasar por QR.', 'Long notes and high food goals are no longer cut when you restore a backup or pass them by QR.'],
      ['El agua cabe en pantallas estrechas, el tiempo no se parte en dos líneas, la calculadora de discos tiene tope y la lista de ejercicios dice «Recientes».', 'Water fits narrow screens, durations no longer wrap, the plate calculator has a limit and the exercise list says “Recent”.'],
      ['Al compartir una rutina por enlace viajan también su nota, el tempo y la progresión (incluido el 5/3/1).', 'Sharing a routine by link now carries its note, tempo and progression (including 5/3/1).'],
      ['El título del informe recupera su tamaño y borrar un alimento quita también su favorito.', 'The report title is back to its size, and deleting a food also removes its favourite.'],
    ],
  },
  {
    version: '0.1.76',
    items: [
      ['Al pasar tus datos por QR, las series de tu pareja siguen en su ejercicio.', 'When moving your data by QR, your partner’s sets stay with their exercise.'],
      ['En Equilibrio, los press y las elevaciones ya no cuentan como tirón.', 'In Balance, presses and raises no longer count as pulling.'],
      ['Con menos de 18 años, el ajuste según el peso nunca habla de perder grasa.', 'Under 18, the weight adjustment never talks about losing fat.'],
      ['Volver tras un parón quita una serie de trabajo y no toca lo que ya iba de descarga.', 'Easing back removes a working set and leaves already deloaded exercises alone.'],
      ['El aviso de molestia repetida cuenta entrenos distintos.', 'The repeated discomfort warning counts separate workouts.'],
      ['Una comida que estás apuntando se queda en su día aunque pase la medianoche.', 'A meal you are logging stays on its day past midnight.'],
    ],
  },
  {
    version: '0.1.75',
    items: [
      ['Los cambios de ejercicio respetan el movimiento (un remo por un remo); si no hay ninguno parecido, lo dice.', 'Exercise swaps keep the movement (a row for a row); if nothing is close, it says so.'],
      ['Entrenar en pareja: sin tarjetas vacías ni sustitutos repetidos.', 'Training with a partner: no empty cards or duplicate substitutes.'],
      ['Con menos de 18 años, ningún día queda por debajo de lo que gastas.', 'Under 18, no day goes below what you burn.'],
      ['En Equilibrio, el face pull y los pájaros cuentan como tirón.', 'In Balance, face pulls and rear delt flyes count as pulling.'],
      ['Comidas: no se pierden ingredientes, «hoy» cambia a medianoche y los recordatorios siguen llegando.', 'Food: ingredients are not lost, “today” rolls over at midnight and reminders keep coming.'],
    ],
  },
  {
    version: '0.1.74',
    items: [
      ['Los cambios según dónde entrenas son más sensatos: respetan tu nivel y tu material, y puedes aplicarlos todos a la vez.', 'Swaps for where you train make more sense: they respect your level and equipment, and you can apply them all at once.'],
      ['Entrenar en pareja: sus series no se pierden y el enlace respeta máquinas asistidas y ejercicios propios.', 'Training with a partner: their sets are not lost and the link keeps assisted machines and custom exercises.'],
      ['Volver tras un parón quita una serie y no hunde los pesos pequeños.', 'Easing back after a break drops one set and no longer slashes small weights.'],
      ['El reto de mejora compara con tus últimos 3 meses.', 'The progress challenge compares with your last 3 months.'],
      ['Con menos de 18 años no se propone comer menos de lo que gastas.', 'Under 18, no eating below what you burn is suggested.'],
      ['Pantallas más cortas: logros, medidas, fotos, retos y cabecera del entreno.', 'Shorter screens: badges, measurements, photos, challenges and the workout header.'],
      ['Correcciones en medidas, fotos, avisos y accesibilidad.', 'Fixes in measurements, photos, insights and accessibility.'],
    ],
  },
  {
    version: '0.1.73',
    items: [
      ['Tu pareja puede guardar sus series en su Serix con un enlace.', 'Your partner can save their sets to their Serix with a link.'],
      ['Guarda dónde entrenas (casa, gimnasio) y te propone cambios según el material.', 'Save where you train (home, gym) and get swaps based on the equipment.'],
      ['Felicita con 👏 los récords de tus amigos.', 'Cheer your friends’ records with 👏.'],
      ['En Ajustes → General puedes apagar lo que no uses.', 'In Settings → General you can switch off what you do not use.'],
      ['Entrenar en pareja: os turnáis con un móvil, sus series van aparte de las tuyas y al terminar se las puedes enviar.', 'Train with a partner: take turns on one phone, their sets stay separate from yours and you can send them at the end.'],
      ['Las medidas se pueden editar, hay tres nuevas (hombros, antebrazo y gemelo) y puedes ponerles una meta.', 'Measurements can be edited, there are three new ones (shoulders, forearm and calf) and you can set goals for them.'],
      ['Más logros: niveles más altos, dominadas, fondos, medidas, fotos y retos.', 'More achievements: higher levels, pull-ups, dips, measurements, photos and challenges.'],
      ['Retos en equipo, retos de mejora en un ejercicio y plantillas. Todos necesitáis tener Serix actualizada.', 'Team challenges, improvement challenges on an exercise and templates. Everyone needs an updated Serix.'],
      ['Fotos de progreso: lado a lado, pase de todas y una imagen «antes y después» para compartir si tú quieres.', 'Progress photos: side by side, a slideshow and a “before and after” image to share if you want.'],
      ['El resumen del año tiene tres imágenes para compartir: cifras, tus mayores mejoras y curiosidades.', 'The year wrap-up has three images to share: numbers, biggest gains and fun facts.'],
      ['«Antes de ir» en Inicio: el material y los pesos con los que empiezas.', '“Before you go” on Home: equipment and starting weights.'],
      ['Tras dos semanas sin entrenar, puedes volver con menos peso.', 'After two weeks off, you can ease back in with less weight.'],
      ['Progreso avisa si una molestia coincidió con una subida de series.', 'Progress tells you if discomfort coincided with more sets.'],
      ['Anotar el ciclo menstrual, opcional, en Ajustes → Entrenamiento. No sale de tu móvil salvo en tus copias.', 'Optional menstrual cycle tracking in Settings → Training. It stays on your phone, except in your backups.'],
    ],
  },
  {
    version: '0.1.72',
    items: [
      ['Entreno en curso más despejado: cabecera pequeña, calentamiento plegado y, en el modo foco, −15/+15 s al descanso y la siguiente serie a la vista.', 'Cleaner live workout: small header, folded warm-up and, in focus mode, −15/+15 s rest and the next set in view.'],
      ['Progreso enseña antes el mes y solo el siguiente logro de cada serie; «Compartir resumen» se abre al tocarlo.', 'Progress shows the month first and only the next achievement of each series; “Share summary” opens on tap.'],
      ['Inicio más corto: la rutina en una línea y la racha dentro de «Esta semana».', 'Shorter Home: the routine in one line and your streak inside “This week”.'],
      ['Ajustes más a mano en Perfil, con el valor actual a la vista. «Borrar todos los datos» está ahora en «Tus datos».', 'Settings are easier to reach in Profile and show their current value. “Delete all data” now lives in “Your data”.'],
    ],
  },
  {
    version: '0.1.71',
    items: [
      ['Más de cien animaciones corregidas para que se parezcan al ejercicio real: postura, apoyos y material.', 'Over a hundred animations fixed to match the real exercise: posture, supports and equipment.'],
      ['La ficha de cada ejercicio separa «Técnica» e «Historial», y los básicos incluyen «Errores comunes».', 'Each exercise page splits "Technique" and "History", and the basic lifts include "Common mistakes".'],
      ['«Ver técnica» también durante el entreno y en el modo foco.', '"View technique" during your workout and in focus mode too.'],
      ['En Ejercicios salen primero los básicos, los filtros respetan siempre tu material y el buscador acierta mejor.', 'Exercises shows the basics first, filters always follow your equipment and search is more accurate.'],
      ['Si la app se cierra mientras creas una rutina, recibe su nombre automático al volver a Rutinas.', 'If the app closes while you are creating a routine, it gets its automatic name when you return to Routines.'],
    ],
  },
  {
    version: '0.1.70',
    items: [
      ['Colores nuevos en claro y oscuro: el naranja de siempre con fondos y carteles en tonos cálidos, también en el descanso y en las imágenes para compartir.', 'New colors in light and dark: the same orange with warmer backgrounds and posters, on the rest screen and share images too.'],
    ],
  },
  {
    version: '0.1.69',
    items: [
      ['Comidas ordenada: las comidas se ven antes; el agua, el ayuno y los suplementos están debajo.', 'Tidier Food screen: meals show sooner; water, fasting and supplements are below them.'],
      ['Las propuestas del menú ocupan menos («Ver y cambiar» enseña las cantidades) y Compra, Rehacer y Quitar están en «Opciones».', 'Menu suggestions take less room ("View and edit" shows the amounts) and Shopping, Redo and Remove are under "Options".'],
    ],
  },
  {
    version: '0.1.68',
    items: [
      ['En el temporizador, el entreno del día y el descanso a pantalla completa, los botones y el aro ya no se salen de la pantalla.', 'In the timer, the workout of the day and the full-screen rest, the buttons and the ring no longer go off the screen.'],
      ['Con letra grande, las ventanas ya no se salen por arriba de la pantalla.', 'With large text, panels no longer go off the top of the screen.'],
      ['Idioma, tema y tamaño de letra se guardan al momento, aunque recargues enseguida; las pestañas de Progreso no se cortan con letra grande.', 'Language, theme and text size are saved right away, even if you reload at once; Progress tabs are no longer cut off with large text.'],
      ['Los alimentos básicos que apuntaste salen en el idioma actual (diario, editar, Recientes y comidas guardadas); «1 semana» en singular; el buscador de ejercicios tiene nombre para el lector de pantalla.', 'The basic foods you logged show in the current language (diary, edit, Recent and saved meals); «1 week» in the singular; the exercise search has a name for screen readers.'],
      ['Letra «Muy grande»: la tabla de series y la barra de descanso ya no se solapan; los botones del menú propuesto ya no tapan su título.', 'Extra large text: the set table and the rest bar no longer overlap; the suggested menu buttons no longer cover its title.'],
      ['A 320 px y con letra grande ya no se pisan las cifras de Comidas, Inicio, Progreso y Perfil ni se cortan el agua, el modo foco, las rutinas y los récords.', 'At 320 px and with large text, figures on Food, Home, Progress and Profile no longer collide, and water, focus mode, routines and records are no longer cut off.'],
      ['Una cuenta atrás que termina mientras estás en otra pantalla marca la serie igualmente.', 'A countdown that ends while you are on another screen still ticks the set.'],
      ['Más detalles con poco ancho: calculadora de 1RM, temporizador, informe y calendario del mes, ficha de ejercicio y bienvenida; Progreso vuelve con tu pestaña a la vista.', 'More fixes on narrow screens: 1RM calculator, timer, monthly report and calendar, exercise page and welcome; Progress comes back with your tab in view.'],
      ['Modo foco: el peso ya no tapa los botones. Una cuenta atrás que termina en otra pantalla arranca el descanso y no suena si ya habías cerrado el entreno.', 'Focus mode: the weight no longer covers the buttons. A countdown that ends on another screen starts the rest, and stays silent if you had already closed the workout.'],
      ['El menú propuesto con tus platos sale en el idioma actual, y más arreglos con letra grande.', 'The suggested menu with your own dishes shows in the current language, plus more fixes with large text.'],
    ],
  },
  {
    version: '0.1.67',
    items: [
      ['Nuevo aspecto: carteles oscuros con cifras grandes en Inicio, Entreno, Comidas, Progreso y Perfil.', 'New look: dark posters with big numbers on Home, Workout, Food, Progress and Profile.'],
      ['Progreso: cada mejor marca con una mini gráfica de cómo ha subido, y las metas en una línea si aún no tienes.', 'Progress: each best lift with a mini chart of how it has gone up, and goals on one line if you have none yet.'],
      ['Comidas: las calorías en un anillo con el porcentaje dentro (y las kcal de más en rojo), y menos texto debajo.', 'Food: calories in a ring with the percentage inside (and the extra kcal in red), and less text below.'],
      ['Entreno: los ejercicios que ya has hecho se pliegan en una línea. Inicio muestra un solo consejo a la vez.', 'Workout: exercises you have already done fold into one line. Home shows one tip at a time.'],
      ['Entreno: se abre en modo foco (una serie a la vez, en grande); con «Salir del foco» ves la lista, y puedes desactivarlo en Perfil › Entrenamiento.', 'Workout: it opens in focus mode (one set at a time, big); «Exit focus» shows the list, and you can turn it off in Profile › Training.'],
      ['Modo foco con más contexto: la última vez, lo que viene después y las series que llevas; sirve también para ejercicios por tiempo y alterna las superseries (A1, A2…). Tu primer entreno se abre en la lista, y «Terminar y guardar» sale al acabar.', 'Focus mode with more context: last time, what comes next and the sets you have done; it also works for timed exercises and alternates supersets (A1, A2…). Your first workout opens on the list, and «Finish and save» appears when you are done.'],
      ['Pantallas pequeñas: los nombres ya no se parten y las tablas, el calendario y las cifras caben; la plancha tiene cuenta atrás también en el modo foco.', 'Small screens: names no longer break mid-word and tables, calendar and figures fit; timed sets have a countdown in focus mode too.'],
      ['Detalles: el exceso de hidratos o grasa se distingue, textos que se cortaban en pantallas pequeñas, nombres muy largos y varios pequeños arreglos.', 'Details: going over carbs or fat now stands out, text that got cut off on small screens, very long names and several small fixes.'],
      ['La cuenta atrás de la plancha ya no se pierde al salir del modo foco y «Hecha» apunta el tiempo que llevas.', 'The plank countdown is no longer lost when you leave focus mode, and «Done» logs the time you have actually done.'],
      ['La cuenta atrás de un ejercicio por tiempo es la misma en la lista y en el modo foco, termina bien aunque salgas y sobrevive a recargar; y más arreglos de textos cortados.', 'The countdown of a timed exercise is the same in the list and in focus mode, finishes properly even if you leave and survives a reload; plus more fixes for cut-off text.'],
      ['Inicio: «Esta semana» va dentro del cartel de hoy. Perfil: tres secciones, con la ayuda y las novedades en una sola pantalla.', 'Home: «This week» is inside today’s poster. Profile: three sections, with help and news on a single screen.'],
      ['Las novedades de cada versión ya no tapan Inicio: las encuentras en Perfil › Novedades, con una etiqueta NUEVO.', 'What is new in each version no longer covers Home: find it in Profile › What’s new, with a NEW tag.'],
      ['Perfil más compacto, con tus tres cifras en una fila; en Rutinas, dos líneas de datos limpias por rutina.', 'A more compact Profile with your three figures in a row; in Routines, two clean lines of data per routine.'],
    ],
  },
  {
    version: '0.1.66',
    items: [
      ['Nuevo aspecto: el siguiente entreno, el entreno en curso, las calorías del día y tus mejores marcas son carteles oscuros con cifras grandes y el naranja de Serix; en Rutinas, cada rutina lleva el cuerpo con los músculos que trabaja.', 'New look: your next workout, the workout in progress, the day’s calories and your best lifts are dark posters with big numbers and the Serix orange; in Routines, each routine shows the body with the muscles it works.'],
      ['En el entreno, el nombre se lee entero (hasta 2 líneas) y se edita tocándolo, el cuerpo marca el músculo del ejercicio que toca y el ejercicio actual lleva un filo naranja.', 'In the workout, the name reads in full (up to 2 lines) and you edit it by tapping it, the body highlights the muscle of the current exercise and the current exercise has an orange edge.'],
      ['Inicio: el aviso de iPhone pasa debajo del entreno de hoy y «Esta semana» tiene la cifra grande y los días hechos en naranja. Comidas: fibra, azúcares y sal en una línea.', 'Home: the iPhone notice moves below today’s workout and «This week» has the big number and the days done in orange. Food: fibre, sugars and salt on one line.'],
      ['Progreso: sin entrenos este mes sale una línea en vez de cuatro ceros, y los nombres largos de tus marcas caben en tres líneas.', 'Progress: with no workouts this month you get one line instead of four zeros, and long names of your lifts fit on three lines.'],
    ],
  },
  {
    version: '0.1.65',
    items: [
      ['Con dos pestañas abiertas, un entreno que terminas en una ya no vuelve a «en curso» porque marques una serie en la otra; el nombre y las notas también se conservan.', 'With two tabs open, a workout you finish in one no longer goes back to «in progress» because you tick a set in the other; the name and notes are kept too.'],
      ['Poleas ligeras: si estás en el máximo de repeticiones y el siguiente escalón es muy grande, la app espera a que llegues a máximo + 2 en vez de bajarte el peso por «estancamiento».', 'Light cables: if you are at the top of the rep range and the next step is very big, the app waits until you reach top + 2 instead of lowering the weight as «stalled».'],
      ['Editar un entreno: si un valor de una serie no se puede guardar (en rojo), «Guardar» se desactiva y lo dice, en vez de guardar el valor anterior sin avisar.', 'Editing a workout: if a set value cannot be saved (in red), «Save» is disabled and says so, instead of saving the previous value without warning.'],
      ['Fotos: si falla guardar o importar (por ejemplo, sin espacio) lo dice con claridad y la galería enseña lo que sí entró; la fecha de una foto tiene que ser de 2000 en adelante y no futura; «1 día» en singular y aviso si no se puede borrar.', 'Photos: if saving or importing fails (for example, out of space) it says so clearly and the gallery shows what did get in; a photo date must be from 2000 onwards and not in the future; «1 day» in the singular and a notice if it cannot be deleted.'],
      ['Zonas de toque de 44 px en «Editar rutina» y en los tipos de reto; el botón «−» ya no aparece con peso 0 o en tu barra (y en el modo foco queda desactivado); en Comidas, «Quitar entreno de hoy» y «Marcar entreno de hoy» dicen lo que hacen.', '44 px touch areas on «Edit routine» and on the challenge types; the «−» button no longer shows at weight 0 or at your bar (and is disabled in focus mode); in Food, «Remove today’s workout» and «Mark today as a workout» say what they do.'],
      ['Programas generados: ya no salen ejercicios sueltos a una sola serie salvo el acondicionamiento de «Perder grasa».', 'Generated programs: no more single-set exercises except the conditioning of «Lose fat».'],
    ],
  },
  {
    version: '0.1.64',
    items: [
      ['Escalera de pesos más fina: con mancuernas de 2,5 en 2,5, bajar (descarga, molestia, cansancio, drop set) se queda en tu juego (de 22,5 a 17,5, no a 18); todas las pantallas deducen tu juego igual; el botón «−» ya no baja de tu barra y, desde 0, «+» va directo a ella; el 5/3/1 y el «% de tu máximo» usan los pesos reales de mancuernas y kettlebells.', 'Finer weight ladder: with 2.5 kg dumbbells, going down (deload, discomfort, tiredness, drop set) stays in your set (from 22.5 to 17.5, not 18); every screen works out your set the same way; the «−» button no longer goes below your bar and, from 0, «+» goes straight to it; 5/3/1 and «% of your max» use real dumbbell and kettlebell weights.'],
      ['Poleas ligeras: si el siguiente escalón es más de un 15 % (de 10 a 12,5 kg), la app pide 2 repeticiones más que el máximo antes de subir, para no ir y volver; las columnas de peso nunca van de menos de 2,5 kg aunque tengas discos pequeños.', 'Light cables: if the next step is more than 15% (from 10 to 12.5 kg), the app asks for 2 reps above the top of the range before going up, to avoid going back and forth; weight stacks never go in steps under 2.5 kg even if you have small plates.'],
      ['Modo foco: los botones dicen cuánto suben o bajan y en las asistidas pone «de ayuda»; con teclado y lector de pantalla funciona como una ventana propia (lo de debajo queda inactivo, Escape lo cierra) y la barra de descanso va dentro del entreno.', 'Focus mode: the buttons say how much they add or remove and assisted machines say «assist»; with a keyboard and screen reader it works as its own window (what is behind becomes inactive, Escape closes it) and the rest bar is inside the workout.'],
      ['Textos más claros: «unas 7,5 series» con coma, «1 día con comida apuntada» en el informe, un día que no toca entrenar dice «día de descanso» en la tarjeta de comidas, Músculos dice qué grupos van por debajo y por qué el naranja, y el entrenador propone los ejercicios de pierna en un día de pierna.', 'Clearer texts: «about 7.5 sets» properly formatted, «1 day with food logged» in the report, a non-training day says «rest day» on the food card, Muscles says which groups are below and what the orange means, and the coach suggests leg exercises on a leg day.'],
      ['Con dos pestañas abiertas, las series marcadas en cada una y el agua de cada día se juntan en vez de perderse; mejoras de accesibilidad en el resumen del entreno, el buscador de alimentos y el nombre de la rutina.', 'With two tabs open, the sets ticked in each and the water of each day are merged instead of lost; accessibility improvements in the workout summary, the food search and the routine name.'],
      ['Programas generados más completos: si sobra sitio, el programa sube las series de los grupos que se quedaban cortos (por ejemplo el pecho en «perder grasa» de 4 días) quitándoselas a los que iban sobrados; la app abre algo antes porque la fuente de los títulos se pide desde el principio.', 'More complete generated programs: when there is room, the program adds sets to the groups that fell short (for example chest in 4-day «lose fat») taking them from those that had plenty; the app opens a bit sooner because the heading font is requested from the start.'],
    ],
  },
  {
    version: '0.1.63',
    items: [
      ['Los botones − y + de cada serie y del modo foco van al peso que existe justo al lado: con mancuernas de 22 a 24 (antes 24,5), con kettlebell de 16 a 20, y con barra sin bajar de tu barra. Si escribes un peso a mano, el siguiente toque va al real más cercano.', 'The − and + buttons of each set and of focus mode go to the weight that exists right next to it: with dumbbells from 22 to 24 (before 24.5), with a kettlebell from 16 to 20, and with a barbell never below your bar. If you type a weight by hand, the next tap goes to the nearest real one.'],
      ['El calentamiento usa pesos que existen, cada serie el más alto sin pasar de su porcentaje: con mancuernas de 2 en 2, 14 kg y no 15.', 'The warm-up uses weights that exist, each set the highest that does not exceed its percentage: with dumbbells in 2 kg steps, 14 kg and not 15.'],
    ],
  },
  {
    version: '0.1.62',
    items: [
      ['Todo lo que propone la app (progresión, descarga, «Bajar un 10 %» por molestia o cansancio, ajuste por esfuerzo, drop set, ayuda de las asistidas y el TM del 5/3/1) sale ahora de un mismo sitio y siempre es un peso que existe: mancuernas por sus pesos reales, kettlebells de la lista, barra sin bajar de tu barra de Ajustes.', 'Everything the app suggests (progression, deload, «Go 10% lighter» for discomfort or tiredness, effort adjustment, drop set, assisted help and the 5/3/1 TM) now comes from one single place and is always a weight that exists: dumbbells by their real weights, kettlebells from the list, barbell never below your bar in Settings.'],
      ['Poleas y máquinas suben y bajan con el paso de Ajustes (2,5 kg / 5 lb por defecto), el mismo de los botones: antes subían de 1 en 1 y bajaban de 0,5 en 0,5. Si tus pilas son más finas, baja el paso en Ajustes.', 'Cables and machines go up and down by the step in Settings (2.5 kg / 5 lb by default), the same as the buttons: before they went up by 1 and down by 0.5. If your stacks are finer, lower the step in Settings.'],
    ],
  },
  {
    version: '0.1.61',
    items: [
      ['Entrenador: el cardio y los saltos ya no se proponen como «una serie más» para un grupo (no cuentan en su volumen y el consejo volvía cada semana). Logros: un ejercicio en dos bloques del mismo entreno cuenta un solo récord, y el 1RM estimado no pasa de 12 repeticiones.', 'Coach: cardio and jumps are no longer suggested as «one more set» for a muscle group (they do not count toward its volume and the tip came back every week). Achievements: an exercise in two blocks of the same workout counts as a single record, and the estimated 1RM stops at 12 reps.'],
      ['Los controles del editor de rutinas (series, repeticiones, descanso, tempo, TM), de «Opciones del reto» y de la lista de alimentos tienen zona táctil de 44 px; el tipo de reto se ve entero (sin cortarse por la derecha) y la barra de la calculadora de discos se elige en una sola fila.', 'The controls of the routine editor (sets, reps, rest, tempo, TM), of «Challenge options» and of the food list have a 44 px touch area; the challenge type is fully visible (no longer cut off on the right) and the plate calculator bar is chosen in a single row.'],
      ['Progreso › Músculos: un grupo sin entrenos recientes dice «Sin entreno reciente» en vez de «Listo», y el equilibrio ya no repite los grupos sin series que ya salen en «Por debajo».', 'Progress › Muscles: a group with no recent workouts says «No recent training» instead of «Ready», and the balance no longer repeats the groups with no sets that already appear under «Below».'],
      ['Más robusta: la tarjeta de compartir no falla con caracteres de control en un nombre, la calculadora de discos acepta discos que no son múltiplos de 0,25 y un objetivo de comida desconocido (de datos de otra versión) ya no tumba Comidas.', 'More robust: the share card no longer fails with control characters in a name, the plate calculator accepts plates that are not multiples of 0.25 and an unknown food goal (from another version\'s data) no longer crashes Food.'],
      ['Programas con material: el curl nórdico en el suelo solo sale a nivel avanzado, y el de rodillas deja de salir en intermedio con mancuernas, kettlebell o bandas.', 'Programs with equipment: the floor nordic curl only appears at advanced level, and the knee version no longer appears at intermediate with dumbbells, kettlebell or bands.'],
    ],
  },
  {
    version: '0.1.60',
    items: [
      ['Repetir o guardar como rutina un entreno con descarga recuerda las series que tenía antes de recortar (antes salían 6 o 7 según la cuenta al revés).', 'Repeating or saving a workout with a deload as a routine remembers the sets it had before cutting (before it came out as 6 or 7 depending on the reverse count).'],
      ['Si falta una pantalla y no hay conexión, la app ya no se recarga en cada navegación (como mucho una vez por minuto); el aviso de series omitidas al importar de Strong o Hevy incluye el tope de 1.000 km.', 'If a screen is missing and there is no connection, the app no longer reloads on every navigation (at most once a minute); the notice of skipped sets when importing from Strong or Hevy includes the 1,000 km limit.'],
      ['Retos: al terminarlos se guarda la clasificación con tus datos del momento (un reto unido desde otra pestaña no se pierde) y tu resumen se recalcula al cambiar de día con la pantalla abierta.', 'Challenges: when they finish the standings are saved with your data at that moment (a challenge joined from another tab is not lost) and your summary is recalculated when the day changes with the screen open.'],
    ],
  },
  {
    version: '0.1.59',
    items: [
      ['Descanso con la app abierta en dos pestañas: parar o cambiar el tiempo en una lo refleja la otra, y tras un despliegue se conservan las dos versiones anteriores sin conexión (un entreno largo ya no pierde pantallas).', 'Rest with the app open in two tabs: stopping or changing the time in one is reflected in the other, and after a deploy the two previous versions are kept offline (a long workout no longer loses screens).'],
      ['Programas para quien empieza en casa: sin la sentadilla búlgara ni el peso muerto a una pierna (sentadilla, zancada y pared primero), y la semana se compensa con más tirón si el empuje se pasa.', 'Programs for beginners at home: no Bulgarian split squat or single-leg deadlift (squat, lunge and wall sit first), and the week is balanced with more pulling if pushing runs over.'],
      ['Máquinas asistidas: si completas todas las series y repeticiones, la siguiente vez te propone un escalón menos de ayuda («↓ −2,5 kg de ayuda»), con doble o lineal.', 'Assisted machines: if you complete every set and rep, next time it suggests one step less assistance («↓ −2.5 kg assistance»), with double or linear progression.'],
      ['Progreso › Músculos: el mapa se puede ver con 7 días o con 4 semanas (la misma ventana que las series por semana y el equilibrio).', 'Progress › Muscles: the map can be shown for 7 days or 4 weeks (the same window as weekly sets and balance).'],
    ],
  },
  {
    version: '0.1.58',
    items: [
      ['Programas: el curl nórdico en el suelo (Glute-Ham Raise) a 3-6 repeticiones ya solo sale en nivel avanzado, no en intermedio.', 'Programs: the floor Glute-Ham Raise at 3-6 reps now only appears at advanced level, not intermediate.'],
      ['Calculadora de discos: con discos poco habituales (por ejemplo solo 20 y 15), si el reparto de mayor a menor se queda corto busca la combinación que llega (15 + 15 en vez de 20 y falta).', 'Plate calculator: with unusual plates (for example only 20 and 15), if loading from largest to smallest falls short it looks for the combination that reaches the weight (15 + 15 instead of 20 and a shortfall).'],
    ],
  },
  {
    version: '0.1.57',
    items: [
      ['Inicio: el día que ya has entrenado, «Tu entrenador» espera al siguiente (junto a «Hoy ya has entrenado» y la copia eran tres bloques). Progreso: «Calorías y peso» se llama «Peso» si no hay comidas, y al importar de Strong un solo día no repite la fecha.', 'Home: on the day you have already trained, «Your coach» waits for the next one (next to «You already trained today» and the backup there were three blocks). Progress: «Calories and weight» is called «Weight» when there are no meals, and importing from Strong with a single day no longer repeats the date.'],
      ['Calculadora de discos: el salto mínimo dice «el doble del disco más pequeño: uno a cada lado de la barra».', 'Plate calculator: the smallest jump says «twice the smallest plate: one on each side of the bar».'],
      ['Pesos: las sugerencias por esfuerzo conocen tu juego de mancuernas, «Aumentar ayuda» sale también con una molestia en una máquina asistida, y las kettlebells más pesadas que las de la lista suben y bajan de 4 en 4 kg o de 10 en 10 lb.', 'Weights: effort-based suggestions know your dumbbell set, «Increase assistance» also appears with discomfort on an assisted machine, and kettlebells heavier than the list go up and down in 4 kg or 10 lb steps.'],
      ['Descanso: si bajas el esfuerzo y ya no queda tiempo, termina con su aviso; tras recargar a mitad de descanso el ajuste por esfuerzo no se aplica dos veces; un peso con fecha futura no tapa el aviso de pesarte.', 'Rest: if lowering the effort leaves no time, it ends with its notice; after reloading mid-rest the effort adjustment is not applied twice; a weight with a future date no longer hides the weigh-in reminder.'],
      ['Rutinas: al sustituir un ejercicio se conserva la progresión (doble o lineal) y el tempo; el TM del 5/3/1 tiene tope de 1.000 kg y un tempo o TM que no valen se marcan en rojo en vez de no guardarse en silencio.', 'Routines: when replacing an exercise the progression (double or linear) and the tempo are kept; the 5/3/1 TM is capped at 1,000 kg and a tempo or TM that is not valid is marked in red instead of silently not being saved.'],
      ['Comida: el aviso de ajustar calorías según tu peso compara tus últimas 3 semanas con las 3 anteriores y solo cuenta pesos posteriores al último ajuste; las copias antiguas ya no se rellenan con el peso del objetivo de Comidas.', 'Food: the notice to adjust calories by your weight compares your last 3 weeks with the 3 before and only counts weights after the last adjustment; old workouts are no longer filled with the weight from your Food goal.'],
    ],
  },
  {
    version: '0.1.56',
    items: [
      ['Retos: «Salir del reto» ya no vuelve a ofrecértelo mientras un amigo lo siga compartiendo, dos toques en «Crear e invitar» ya no crean dos retos, y quitar a un amigo guarda antes la clasificación de los retos terminados.', 'Challenges: «Leave challenge» no longer offers it back to you while a friend keeps sharing it, two taps on «Create and invite» no longer create two challenges, and removing a friend saves the standings of finished challenges first.'],
      ['Enlaces de amigos y de alimentos más seguros: un enlace pequeño que se descomprime a gigas se rechaza, y la clasificación final de un reto que viaja en un enlace se ignora (no se pueden inventar trofeos).', 'Friend and food links are safer: a small link that decompresses to gigabytes is rejected, and the final standings of a challenge carried in a link are ignored (trophies cannot be made up).'],
      ['Con la barra vacía (20 kg / 45 lb) en un básico, la bajada de peso y las sugerencias por esfuerzo no proponen menos de ahí, y las sugerencias no bajan más de lo que pide el esfuerzo.', 'With the empty bar (20 kg / 45 lb) on a main lift, lowering the weight and effort-based suggestions do not go below it, and suggestions no longer drop more than the effort asks.'],
      ['El aviso «Guarda una copia» de Inicio se decide en un solo sitio, con test; «Modo foco» ya está bien traducido al francés.', 'The «Back up your data» notice on Home is decided in one place, with a test; «Focus mode» is now properly translated into French.'],
    ],
  },
  {
    version: '0.1.55',
    items: [
      ['Modo foco: un solo encabezado principal y su propia región para lectores de pantalla; los campos de edad, altura y peso del objetivo llegan a 44 px y ya no enseñan «0 años / 0 cm» como si fueran valores.', 'Focus mode: a single main heading and its own region for screen readers; the age, height and weight fields of the goal reach 44 px and no longer show «0 yrs / 0 cm» as if they were values.'],
      ['«Guarda una copia» ya no sale mientras entrenas, y si llevas mucho sin guardarla (o nunca) ya no cede el sitio al aviso de recuperación: antes quien siempre se estaba recuperando no la veía jamás.', '«Back up your data» no longer shows while you train, and if you have gone a long time without one (or never) it no longer gives way to the recovery notice: before, someone who was always recovering never saw it.'],
      ['Un enlace de rutina demasiado grande dice «Los datos son demasiado grandes» y no «enlace dañado»; las sugerencias por esfuerzo no proponen un escalón mucho mayor que el ajuste con barras ligeras, y la kettlebell en libras se lee bien si la guardaste en kilos.', 'A routine link that is too large says «The data is too large» and not «damaged link»; effort-based suggestions no longer propose a step much bigger than the adjustment with light bars, and kettlebells in pounds read correctly if you saved them in kilos.'],
    ],
  },
  {
    version: '0.1.54',
    items: [
      ['Progreso › Músculos: «Equilibrio muscular» usa las mismas semanas que «Series por semana y grupo» (antes dividía siempre entre 4 y con poco historial salían la mitad de series), y los gemelos salen en las series por semana cuando los has trabajado.', 'Progress › Muscles: «Muscle balance» uses the same weeks as «Weekly sets per group» (before it always divided by 4 and with little history it showed half the sets), and calves show up in the weekly sets once you have trained them.'],
      ['Las kettlebells suben y bajan por las que existen (kg y lb: 18 → 16, 35 lb → 26), y una sesión cortada en lineal no cuenta como fallo para bajar el peso.', 'Kettlebells go up and down by the ones that exist (kg and lb: 18 → 16, 35 lb → 26), and a cut-short session in linear does not count as a failure for lowering the weight.'],
      ['Comida: el ajuste según tu peso espera a que la tendencia se repita dos semanas seguidas, y «Más calorías los días de entreno» no se ofrece si el cambio sería menor de 60 kcal.', 'Food: the weight-based adjustment waits for the trend to repeat two weeks in a row, and «More calories on training days» is not offered if the change would be under 60 kcal.'],
      ['Las hojas (Importar, Objetivo diario…) tienen el título centrado aunque el botón de un lado sea ancho, y ya no hay dos encabezados principales; los campos del objetivo son más altos.', 'Sheets (Import, Daily goal…) have the title centred even when the button on one side is wide, and there are no longer two main headings; the goal fields are taller.'],
      ['Enlaces de rutina y envíos por QR más seguros: tope de rutinas, ejercicios y tamaño al descomprimir; las copias con ids repetidos ya no pierden sesiones ni rutinas.', 'Routine links and QR transfers are safer: limits on routines, exercises and size when decompressing; backups with repeated ids no longer lose sessions or routines.'],
      ['Bajar el peso es igual en todas partes: la descarga, «Bajar un 10 %» por una molestia o por cansancio y el ajuste por esfuerzo caen siempre en pesos que existen (mancuernas de 5 en 5 lb, barra de 2,5 kg / 5 lb también en el curl), y la subida usa la misma escalera.', 'Lowering the weight works the same everywhere: the deload, «Go 10% lighter» for discomfort or tiredness and the effort-based adjustment always land on weights that exist (dumbbells in 5 lb steps, 2.5 kg / 5 lb bar even for curls), and going up uses the same ladder.'],
      ['En máquinas asistidas con poca ayuda (5 o 10 kg), la descarga y «Aumentar ayuda» suben al menos un escalón; un lastre pequeño ya no se queda en 0 en la descarga.', 'On assisted machines with little assistance (5 or 10 kg), the deload and «Increase assistance» go up at least one step; a small added weight no longer drops to 0 in the deload.'],
      ['Recuperación muscular: los gemelos aparecen cuando los has trabajado. «Por debajo» enseña primero lo que más falta, como mucho tres grupos. Inicio: el día que entrenas, «Guarda una copia» espera al siguiente.', 'Muscle recovery: calves appear once you have trained them. «Below» shows what is lacking most first, three groups at most. Home: on the day you train, «Back up your data» waits for the next day.'],
      ['Las fechas futuras (reloj adelantado, datos importados) ya no dicen «Hace -3 días», y 999,9 kg se escribe en toneladas, no «1000 kg».', 'Future dates (clock set ahead, imported data) no longer say «-3 days ago», and 999.9 kg is written in tonnes, not «1000 kg».'],
    ],
  },
  {
    version: '0.1.53',
    items: [
      ['La descarga baja a pesos que existen (la mancuerna de 24 kg a 22, no a 22,5) y también baja con pesos pequeños (un curl de 12,5 kg ya no se queda igual); las descargas ya no cuentan como historial para deducir tu juego de mancuernas.', 'The deload goes down to weights that exist (the 24 kg dumbbell to 22, not 22.5) and also goes down with small weights (a 12.5 kg curl no longer stays the same); deloads no longer count as history when working out your dumbbell set.'],
      ['Bajar el peso en poleas y máquinas de aislamiento va de 0,5 en 0,5 kg (10 kg a 9, no a 7,5), como al subir.', 'Lowering the weight on isolation cables and machines goes in 0.5 kg steps (10 kg to 9, not 7.5), like when going up.'],
      ['Recuperación muscular: la fila resumen de grupos recuperándose vuelve a enseñar su barra y pone el tramo de horas («~37–43 h») y los nombres debajo.', 'Muscle recovery: the summary row of groups that are recovering shows its bar again, with the range of hours («~37–43 h») and the names below.'],
    ],
  },
  {
    version: '0.1.52',
    items: [
      ['La progresión lineal también baja el peso tras tres sesiones sin completar (antes, con 5 o 12,5 kg decía «↓ −0 kg» y no bajaba), y la bajada va siempre a pesos que existen: mancuernas de 2,5 en 2,5 kg (20 → 17,5), de 1 en 1 por debajo de 10 kg y barras de 2,5 kg.', 'Linear progression also lowers the weight after three sessions without completing (before, at 5 or 12.5 kg it said «↓ −0 kg» and did not go down), and the drop always lands on weights that exist: dumbbells in 2.5 kg steps (20 → 17.5), 1 kg steps under 10 kg and 2.5 kg bars.'],
      ['Recuperación muscular: con tres o más grupos recuperándose, una sola fila con el tramo de horas («~36–48 h»), aunque no coincidan exactamente.', 'Muscle recovery: with three or more groups recovering, one single row with the range of hours («~36–48 h»), even when they do not match exactly.'],
    ],
  },
  {
    version: '0.1.51',
    items: [
      ['Doble progresión: la bajada por estancamiento elige un peso que existe (curl de 10 kg, mancuernas de 2 kg) y siempre baja; una sesión cortada o con esfuerzo bajo no cuenta como estancamiento.', 'Double progression: the drop for a plateau picks a weight that exists (10 kg curl, 2 kg dumbbells) and always goes down; a cut-short session or a low-effort one does not count as a plateau.'],
      ['En un ejercicio estancado ya no sale además la oferta de descarga cuando la app acaba de bajar el peso, y el detalle de rutina dice «↓ −5 kg» en vez de «Igual que antes» (que ya no se repite en cada fila).', 'On a plateaued exercise the deload offer no longer appears when the app has just lowered the weight, and the routine detail says «↓ −5 kg» instead of «Same as before» (which no longer repeats on every row).'],
      ['Importar un CSV de Strong o Hevy te dice cuántas series se han omitido por tener valores imposibles, y un ejercicio con peso negativo solo es asistido si lo son la mayoría de sus series.', 'Importing a Strong or Hevy CSV tells you how many sets were skipped for having impossible values, and an exercise with negative weight is only assisted if most of its sets are.'],
      ['Restaurar una copia de seguridad o recibir datos por QR se puede deshacer, y la copia que guardas lleva dentro su propia fecha (al restaurarla no vuelve a pedirte otra al instante).', 'Restoring a backup or receiving data by QR can be undone, and the backup you save carries its own date inside (restoring it does not ask for another one straight away).'],
      ['Progreso › Músculos resume en una línea los grupos que se recuperan al mismo tiempo, y el equilibrio muscular dice la proporción y su límite. En Inicio, el día que ya has entrenado no sale además el aviso de recuperación, y el nombre del entreno ya no se corta.', 'Progress › Muscles sums up in one line the groups recovering at the same time, and the muscle balance states the ratio and its limit. On Home, the day you have already trained the recovery notice no longer appears as well, and the workout name is no longer cut off.'],
      ['Los logros dicen qué hay que hacer (en presente, también los pendientes), la racha se escribe igual en toda la app y los miles de cuatro cifras van sin punto (1200 kcal).', 'Achievements say what to do (in the present tense, pending ones too), the streak is written the same everywhere in the app and four-digit thousands have no separator (1200 kcal).'],
      ['Comida: el ajuste según tu peso propone la parte que cabe sobre tu mínimo de calorías (antes todo o nada), y un día de entreno con cambio mínimo dice «sin cambio».', 'Food: the weight-based adjustment suggests the part that fits above your minimum calories (before it was all or nothing), and a training day with a tiny change says «no change».'],
    ],
  },
  {
    version: '0.1.50',
    items: [
      ['Si un ejercicio con doble progresión lleva tres sesiones sin mejorar con el mismo peso, la app te propone un 10 % menos y volver a empezar el rango, en vez de repetir siempre lo mismo.', 'If an exercise on double progression goes three sessions without improving at the same weight, the app suggests 10% less and restarting the range, instead of repeating the same thing forever.'],
      ['Calcular objetivo: el aviso del ajuste según tu peso dice lo que se aplica de verdad (o que no cabe por tu mínimo de calorías), sin decimales.', 'Calculate goal: the weight-based adjustment notice says what is really applied (or that it does not fit your minimum calories), without decimals.'],
      ['Importar un enlace de rutina o un CSV de Strong o Hevy es más seguro: se ignoran los datos imposibles (como 99.999.999.999 kg) y un enlace manipulado ya no puede dejar las rutinas rotas.', 'Importing a routine link or a Strong or Hevy CSV is safer: impossible data (like 99,999,999,999 kg) is ignored and a tampered link can no longer leave your routines broken.'],
      ['Los ejercicios asistidos de Strong y Hevy se importan como ayuda, no como una carga de kilos.', 'Assisted exercises from Strong and Hevy are imported as assistance, not as a load in kilos.'],
    ],
  },
  {
    version: '0.1.49',
    items: [
      ['En el detalle de una rutina, la duración ya no sale cortada: la cifra va sola y la unidad en la etiqueta («Minutos»).', 'In a routine\'s detail, the duration is no longer cut off: the number stands alone and the unit goes in the label («Minutes»).'],
      ['Comida: «Más calorías los días de entreno» enseña lo que se aplica de verdad con el mínimo de calorías, y un entreno corto ya no sale como «+-200 kcal».', 'Food: «More calories on training days» shows what is really applied with the minimum calories, and a short workout no longer shows as «+-200 kcal».'],
      ['El ajuste según tu peso se descarta si cambias de objetivo y no baja de tu mínimo de calorías al recalcular, y «Compensar al día siguiente» explica sus límites.', 'The weight-based adjustment is dropped if you change your goal and does not go below your minimum calories when recalculating, and «Make up for it the next day» explains its limits.'],
      ['El anillo de foco del interruptor rodea justo la píldora, sin hueco.', 'The focus ring of the switch hugs the pill, with no gap.'],
    ],
  },
  {
    version: '0.1.48',
    items: [
      ['Los interruptores vuelven a verse del tamaño de siempre (en la versión anterior se pintaban más grandes), y con el teclado no cambian de forma.', 'The switches look their usual size again (in the previous version they were drawn larger), and keep their shape when focused with the keyboard.'],
      ['Comida: pasarte un día ya no te baja al día siguiente por debajo de 1.200 o 1.500 kcal, ni se compensa si quieres ganar músculo, y el ajuste según el peso no propone bajar por debajo de ese mínimo.', 'Food: going over one day no longer drops the next day below 1,200 or 1,500 kcal, it is not compensated if you want to gain muscle, and the weight-based adjustment does not suggest going below that minimum.'],
      ['En el detalle de una rutina, la duración ya no sale cortada («~28 …»), y el equilibrio muscular dice «La proporción entre los dos es normal» en vez de «Bien equilibrado».', 'In a routine\'s detail, the duration is no longer cut off («~28 …»), and the muscle balance says «The ratio between the two is normal» instead of «Well balanced».'],
    ],
  },
  {
    version: '0.1.47',
    items: [
      ['La cámara guiada recuerda la postura que elegiste (Perfil o Espalda) al guardar la foto, en vez de ponerla siempre como «Frente».', 'The guided camera remembers the pose you chose (Side or Back) when saving the photo, instead of always setting it to «Front».'],
      ['Al importar fotos (.zip) ya no se pierde la segunda foto del mismo día y postura, y se ignoran las de fecha imposible.', 'When importing photos (.zip), the second photo of the same day and pose is no longer lost, and photos with an impossible date are ignored.'],
      ['Más fácil de tocar: el buscador de Ejercicios, los interruptores y el campo del nombre en Amigos, y las barras de recuperación se ven mejor.', 'Easier to tap: the Exercises search, the switches and the name field in Friends, and the recovery bars are easier to see.'],
    ],
  },
  {
    version: '0.1.46',
    items: [
      ['Progreso › Recuperación muscular pone arriba los grupos más cerca de estar listos, y las barras se ven mejor en oscuro.', 'In Progress › Muscle recovery, the groups closest to being ready come first, and the bars are easier to see in dark mode.'],
      ['En Inicio, si ya te avisa de que sigues recuperándote, el recordatorio de la copia de seguridad espera: un solo aviso a la vez.', 'On Home, if it already tells you that you are still recovering, the backup reminder waits: one notice at a time.'],
      ['En «Tus mejores marcas», las dominadas y los fondos dicen cuánto lastre llevas: «con tu peso, +10 kg».', 'In «Your best lifts», pull-ups and dips say how much added weight you used: «incl. bodyweight, +10 kg».'],
    ],
  },
  {
    version: '0.1.45',
    items: [
      ['Las descargas no cuentan como entrenos flojos en «Lo que te hace rendir mejor», y un entreno libre solo se compara con otro que tenga los mismos ejercicios.', 'Deloads no longer count as weak workouts in «What makes you perform better», and a free workout is only compared with one that has the same exercises.'],
      ['La tarjeta de tu récord en dominadas y fondos enseña el lastre añadido («+10 kg × 8») en vez del peso con tu cuerpo.', 'Your record card for pull-ups and dips shows the added weight («+10 kg × 8») instead of the weight including your body.'],
      ['«Descarga» se llama igual en toda la app (antes también «sesión de descarga»), y la bienvenida dice «más de 1.000 ejercicios».', '«Deload» is called the same everywhere in the app (it was also «deload session»), and the welcome screen says «over 1,000 exercises».'],
    ],
  },
  {
    version: '0.1.44',
    items: [
      ['En Amigos y retos, si falta tu nombre se explica junto a los botones de compartir en vez de dejarlos en gris sin motivo.', 'In Friends and challenges, if your name is missing it is explained next to the share buttons instead of leaving them greyed out with no reason.'],
      ['Si recargas la app durante un descanso, el pitido del final suena igualmente.', 'If you reload the app during a rest, the beep at the end still sounds.'],
      ['El marcador «Tu nombre» se lee mejor en el tema oscuro.', 'The «Your name» placeholder is easier to read in the dark theme.'],
      ['Guardar como rutina tampoco arrastra los entrenos libres cuando la app está en francés o portugués.', 'Saving as a routine no longer takes free workouts with it when the app is in French or Portuguese.'],
    ],
  },
  {
    version: '0.1.43',
    items: [
      ['Los programas llevan un press de verdad cada semana y en casi todos los días de cuerpo completo, y más ejercicios de hombro: los remos ya no cuentan como trabajo de hombro.', 'Programs include a real press every week and on almost every full-body day, and more shoulder exercises: rows no longer count as shoulder work.'],
      ['Si cierras la app justo después de guardar tu programa, al volver sigues donde lo dejaste en vez de empezar el cuestionario otra vez (se creaba un segundo programa).', 'If you close the app right after saving your program, you pick up where you left off instead of starting the questionnaire again (it created a second program).'],
      ['Guardar un entreno como rutina ya no se lleva tus entrenamientos libres anteriores, solo los que tienen el mismo nombre y los mismos ejercicios.', 'Saving a workout as a routine no longer takes your earlier free workouts with it, only those with the same name and the same exercises.'],
      ['Retos: el reto nuevo siempre se comparte, aunque tengas muchos terminados; la clasificación final se guarda aunque no abras la pantalla, y para compartir se pide tu nombre.', 'Challenges: the new challenge is always shared, even if you have many finished ones; the final ranking is saved even if you do not open the screen, and your name is asked before sharing.'],
      ['El círculo para marcar una serie y otros controles se ven mejor, y el borde de selección con el teclado ya no queda cortado.', 'The circle to mark a set and other controls are easier to see, and the keyboard focus outline is no longer cut off.'],
    ],
  },
  {
    version: '0.1.42',
    items: [
      ['La sentadilla hack se dibuja con su máquina: la espalda baja pegada al respaldo por el raíl y los pies apoyan en la plataforma inclinada.', 'The hack squat is drawn with its machine: the back slides down the pad along the rail and the feet rest on the angled platform.'],
      ['En el remo invertido el pecho llega a la barra (antes la cara chocaba con ella) y las aperturas empiezan con los brazos estirados sobre el pecho.', 'In the inverted row the chest reaches the bar (the face used to hit it) and flyes start with the arms straight above the chest.'],
      ['Los discos del peso muerto, el rumano y el remo con barra ya no tapan las piernas, y la zancada atrás con mancuernas empieza de pie.', 'Plates in the deadlift, Romanian deadlift and barbell row no longer hide the legs, and the dumbbell reverse lunge starts standing.'],
    ],
  },
  {
    version: '0.1.41',
    items: [
      ['Corregir un entreno ya terminado no borra las molestias que apuntaste en un ejercicio sin series.', 'Editing a finished workout no longer deletes the discomfort you logged on an exercise without sets.'],
      ['La foto con guía avisa si el navegador no da acceso a la cámara (antes se quedaba en negro) y deja repetir si la foto falla.', 'The guided photo tells you if the browser gives no camera access (it used to stay black) and lets you retry if the shot fails.'],
      ['El programa 5/3/1 no se crea con un 1RM imposible (más de 1000 kg).', 'The 5/3/1 program is not created with an impossible 1RM (over 1000 kg).'],
    ],
  },
  {
    version: '0.1.40',
    items: [
      ['Con Serix abierta en dos sitios a la vez (la app instalada y el navegador), un cambio hecho en uno justo mientras el otro guardaba ya no se pierde.', 'With Serix open in two places at once (the installed app and the browser), a change made in one right while the other was saving is no longer lost.'],
    ],
  },
  {
    version: '0.1.39',
    items: [
      ['La tarjeta de un récord muestra mejoras de menos de 1 kg (antes «+0 kg»), el número de récords de los logros coincide con el del resumen y «Lo que te hace rendir mejor» cuenta bien los días de descanso.', 'The record card shows improvements under 1 kg (it used to say "+0 kg"), the record count in achievements matches the summary, and "What makes you perform better" counts rest days correctly.'],
    ],
  },
  {
    version: '0.1.38',
    items: [
      ['El descanso ya no pita ni avisa dos veces al volver a la app, y el temporizador de intervalos mantiene la pantalla encendida aunque vayas un momento a la música.', 'The rest timer no longer beeps or announces twice when you return to the app, and the interval timer keeps the screen on even if you briefly switch to your music.'],
    ],
  },
  {
    version: '0.1.37',
    items: [
      ['Retos con amigos: abrir un enlace antiguo de un amigo ya no sustituye su resumen más reciente, y un objetivo como «50.000» kg ya no se lee como 50.', 'Friend challenges: opening an old link from a friend no longer replaces their newer summary, and a goal like "50.000" kg is no longer read as 50.'],
    ],
  },
  {
    version: '0.1.36',
    items: [
      ['Los programas de hipertrofia de 2 días ya incluyen un curl o una extensión de tríceps, también con 45 minutos.', '2-day hypertrophy programs now include a curl or a triceps extension, even with 45 minutes.'],
    ],
  },
  {
    version: '0.1.35',
    items: [
      ['Los programas generados repiten mucho menos el mismo ejercicio en días seguidos, sobre todo en casa: escaladores, zancadas y dominadas se alternan con otros.', 'Generated programs repeat the same exercise on back-to-back days far less, especially at home: mountain climbers, lunges and pull-ups alternate with others.'],
    ],
  },
  {
    version: '0.1.34',
    items: [
      ['El resumen del programa propuesto ya no corta los minutos por sesión en pantallas estrechas.', 'The proposed program summary no longer cuts off the minutes per session on narrow screens.'],
    ],
  },
  {
    version: '0.1.33',
    items: [
      ['Los puentes de glúteo suben la cadera hasta arriba, el giro ruso se ve echado atrás y la zancada con pase lleva la pesa por debajo de la pierna.', 'Glute bridges now raise the hips all the way, the Russian twist shows the lean back, and the pass-through lunge takes the weight under the leg.'],
    ],
  },
  {
    version: '0.1.32',
    items: [
      ['Revisados los dibujos de los 100 ejercicios que más salen en los programas: cada uno con su material y su gesto, no el de otro parecido.', 'Reviewed the drawings of the 100 exercises that come up most in programs: each one with its own equipment and movement, not a similar one\'s.'],
      ['Ahora se ven la puerta y la toalla del remo en casa, la mochila, el escalón de los gemelos y las máquinas hack y de gemelos.', 'You can now see the door and towel for the home row, the backpack, the calf-raise step and the hack squat and calf machines.'],
      ['La dominada se ve por detrás con el agarre abierto, la prensa recorre su guía hasta abajo, y la zancada atrás y el press alterno se distinguen de sus parecidos.', 'The pull-up is shown from behind with a wide grip, the leg press runs down its full track, and the reverse lunge and alternating press look different from their lookalikes.'],
      ['Posturas más correctas en peso muerto, remos, fondos en banco, prensa y sentadillas con carga delante, y cada ejercicio empieza donde dice su explicación.', 'More accurate positions in deadlifts, rows, bench dips, leg press and front-loaded squats, and each exercise starts where its instructions say.'],
    ],
  },
  {
    version: '0.1.31',
    items: [
      ['Pruebas automáticas más fiables al publicar: las versiones nuevas llegan sin esperas por fallos al arrancar el navegador de pruebas.', 'More reliable automated tests on release: new versions arrive without delays caused by the test browser failing to start.'],
    ],
  },
  {
    version: '0.1.30',
    items: [
      ['Ninguna rodilla se dobla ya al revés: corregidas las zancadas, subidas al banco, escaladores y curls femorales tumbados.', 'No knee bends backwards anymore: lunges, step-ups, mountain climbers and lying leg curls are fixed.'],
      ['Más ejercicios con su máquina o su gesto real: contractor de pecho, elíptica, encogimientos en máquina, rotaciones de hombro y paso carioca.', 'More exercises show their real machine or movement: pec deck, elliptical, machine shrugs, shoulder rotations and carioca.'],
    ],
  },
  {
    version: '0.1.29',
    items: [
      ['Si cambiabas de pantalla con el generador de programas abierto, la app te devolvía a Rutinas; ya te lleva a donde ibas.', 'Switching screens with the program generator open sent you back to Routines; it now takes you where you were going.'],
    ],
  },
  {
    version: '0.1.28',
    items: [
      ['Los ejercicios con máquina o material específico ya lo enseñan: bici, remo, escalera, cinta, comba, cadenas, trineo, torres de polea…', 'Exercises with machines or special gear now show them: bike, rower, stairs, treadmill, jump rope, chains, sled, cable towers…'],
      ['Las cargadas y arrancadas pasan por todas sus fases, las barras quedan sobre el pie y los press suben en línea recta.', 'Cleans and snatches go through all their phases, bars stay over the foot and presses move in a straight line.'],
      ['Los músculos de la espalda se ven de espaldas y las miniaturas de la lista distinguen mejor cada ejercicio.', 'Back muscles are shown from behind and the list thumbnails tell each exercise apart better.'],
    ],
  },
  {
    version: '0.1.27',
    items: [
      ['Muñeco nuevo en los ejercicios: cuerpo con forma, pies y manos, y una cabeza que indica hacia dónde mira.', 'New figure in the exercises: a shaped body, feet and hands, and a head that shows where it is looking.'],
      ['Cada músculo se marca en su sitio: cuádriceps delante y femoral detrás, bíceps y tríceps, pecho y espalda.', 'Each muscle is marked in its place: quads in front and hamstrings behind, biceps and triceps, chest and back.'],
    ],
  },
  {
    version: '0.1.26',
    items: [
      ['Revisados los músculos de los 1081 ejercicios: en 126 cambia el principal o los secundarios para que coincidan con lo que trabaja cada uno.', 'Muscles reviewed for all 1081 exercises: 126 now have a corrected main or secondary muscle to match what they train.'],
    ],
  },
  {
    version: '0.1.25',
    items: [
      ['Revisadas las figuras de los 1081 ejercicios: 86 corregidas para que coincidan con su descripción.', 'All 1081 exercise figures reviewed: 86 corrected to match their description.'],
      ['El multipower ya se ve con su máquina, los ejercicios con banda, cintas o pesa rusa llevan ese material y los pájaros se hacen inclinados o tumbados.', 'Smith machine exercises now show the machine, band, strap and kettlebell exercises show that gear, and rear delt raises are bent over or lying.'],
    ],
  },
  {
    version: '0.1.24',
    items: [
      ['Las listas de ejercicios muestran la figura de cada uno, así distingues de un vistazo los que trabajan el mismo músculo.', 'Exercise lists show each exercise’s figure, so you can tell apart those that work the same muscle at a glance.'],
      ['Figuras más grandes en los ejercicios tumbados o en banco, y mejor dibujados el giro en suspensión y el paseo con mancuerna a un lado.', 'Bigger figures for lying and bench exercises, and clearer drawings for the suspension twist and the suitcase carry.'],
    ],
  },
  {
    version: '0.1.23',
    items: [
      ['145 ejercicios nuevos, con pasos en español e inglés y figuras de movimiento.', '145 new exercises, with steps in Spanish and English and movement figures.'],
      ['Filtra por suspensión (TRX), multipower, landmine y barra hexagonal. También puedes generar rutinas de suspensión para casa.', 'Filter by suspension (TRX), Smith machine, landmine and trap bar. You can also generate suspension routines for home.'],
    ],
  },
  {
    version: '0.1.22',
    items: [
      ['Un número en el icono te recuerda si hoy toca entrenar; se actualiza al abrir la app y puedes desactivarlo en Avisos.', 'A number on the icon reminds you if today is a training day; it updates when you open the app and you can turn it off in Alerts.'],
      ['Anota si un ejercicio te molesta: la próxima vez puedes bajar el peso, cambiarlo o quitar el recordatorio. En Progreso ves las molestias recientes.', 'Log discomfort from an exercise: next time you can lower the weight, swap it or dismiss the reminder. See recent discomfort in Progress.'],
    ],
  },
  {
    version: '0.1.21',
    items: [
      ['La privacidad ya tiene un correo de contacto para tus consultas y derechos.', 'The privacy notice now includes a contact email for your questions and rights.'],
      ['Textos más claros en español: pesas rusas, lastre y toneladas.', 'Clearer Spanish wording for kettlebells, added weight and tonnes.'],
    ],
  },
  {
    version: '0.1.20',
    items: [
      ['El botón Atrás del móvil minimiza el entreno en curso y cierra el modo Foco, en vez de salir de la app.', 'Your phone’s Back button minimizes the current workout and closes Focus mode instead of leaving the app.'],
      ['Al crear un alimento con calorías imposibles, la app te explica qué revisar.', 'When you create a food with impossible calories, the app explains what to check.'],
    ],
  },
  {
    version: '0.1.19',
    items: [
      ['El botón Atrás del móvil cierra la hoja abierta y, en el cuestionario, vuelve al paso anterior.', 'Your phone’s Back button closes the open sheet and goes back one step in the questionnaire.'],
      ['Al añadir ejercicios, si estás empezando ves primero los básicos: press de banca, sentadilla, peso muerto…', 'When adding exercises, beginners see the basics first: bench press, squat, deadlift…'],
      ['La primera visita descarga cerca de un 35 % menos; lo secundario se guarda al usarlo.', 'The first visit downloads around 35% less; secondary features are saved when you use them.'],
    ],
  },
  {
    version: '0.1.18',
    items: [
      ['«Borrar todos los datos» ya borra también tu nombre, tus calorías y tus objetivos, y puede borrar las fotos.', '"Delete all data" now also deletes your name, calories and goals, and can delete your photos.'],
      ['Un doble toque ya no guarda dos veces un programa, un alimento o una medida, ni se salta la vista previa del programa.', 'A double tap no longer saves a program, food or measurement twice, or skips the program preview.'],
      ['En el cuestionario, tocar los días propuestos los fija (antes los quitaba).', 'In the questionnaire, tapping the suggested days sets them (before, it removed them).'],
      ['La fila de la serie ya no se mueve al escribir, los pesos y repeticiones imposibles no se apuntan, y el descanso sigue aunque se cierre la app y se para al desmarcar la serie.', 'The set row no longer moves while you type, impossible weights and reps are not logged, and rest keeps going if the app closes and stops when you untick the set.'],
      ['Después de entrenar, Inicio y Rutinas ya no dicen «Te toca hoy», y al terminar vuelves a Inicio.', 'After training, Home and Routines no longer say "Up next" for today, and finishing takes you back to Home.'],
      ['Menos jerga: «Entreno del día», la escala de cómo estás con sus extremos, y el esfuerzo del cardio sin repeticiones.', 'Less jargon: "Workout of the day", the how-you-feel scale shows its ends, and cardio effort without reps.'],
      ['Comidas: sin conexión lo dice claro, los productos del súper se reintentan solos, y recetas y alimentos con cifras imposibles avisan antes de guardar.', 'Food: offline is stated clearly, supermarket products retry by themselves, and recipes and foods with impossible numbers warn before saving.'],
      ['La privacidad está más completa (tus derechos, datos de salud, quién está detrás) y se puede leer antes de empezar.', 'The privacy notice is more complete (your rights, health data, who is behind it) and can be read before you start.'],
    ],
  },
  {
    version: '0.1.17',
    items: [
      ['Los programas de cuerpo completo llevan siempre algún press: antes había días (y algunas semanas cortas) sin ningún ejercicio de empuje.', 'Full-body programs always include a press: some days (and a few short weeks) had no pushing exercise at all.'],
      ['Guardar como rutina pide el nombre, y los entrenos anteriores con el mismo nombre pasan a la rutina: «Frente a la última vez» sigue comparando con ellos y no salen rutinas repetidas.', 'Save as routine asks for a name, and earlier workouts with the same name move to the routine: "Compared with last time" still compares with them and no duplicate routines appear.'],
      ['Repetir o guardar como rutina un entreno de la semana de descarga ya no copia las series recortadas.', 'Repeating or saving as a routine a workout from the deload week no longer copies the reduced sets.'],
      ['Comidas: la grasa se lee bien de las etiquetas con «de las cuales» en la misma línea, los platos con el mismo alimento dos veces lo juntan, y abrir dos veces un enlace de alimento ya no lo guarda dos veces.', 'Food: fat is read properly from labels with "of which" on the same line, dishes with the same food twice merge it, and opening a food link twice no longer saves it twice.'],
      ['Al escanear varios productos seguidos se avisa si las kcal de alguno no cuadran, y la cámara ya no se vuelve a encender al salir.', 'When scanning several products in a row you are warned if one\'s calories do not add up, and the camera no longer turns back on after you leave.'],
      ['Con lector de pantalla, la semana de Inicio dice cada día y si entrenaste; y la ✓ del entreno cabe en pantallas de 320 px.', 'With a screen reader, the Home week reads each day and whether you trained; and the workout ✓ fits on 320 px screens.'],
    ],
  },
  {
    version: '0.1.16',
    items: [
      ['Una receta o un alimento escaneado con valores imposibles (más de 100 g de algo en 100 g) se ajusta al guardarlo, y al restaurar una copia ya no se pierden ni el alimento ni lo apuntado con él.', 'A recipe or scanned food with impossible values (more than 100 g of something in 100 g) is adjusted when saved, and restoring a backup no longer loses the food or what you logged with it.'],
      ['El menú propuesto solo usa las comidas que tienes activadas.', 'The suggested menu only uses the meals you have turned on.'],
      ['Al corregir los valores de un alimento se conservan su fibra, sus azúcares y su sal.', 'Fixing a food\'s values keeps its fibre, sugars and salt.'],
      ['Con bandas, los curls, las extensiones y los demás ejercicios de un solo músculo también van a 12-20 repeticiones, y tres ejercicios más explican cómo anclar la banda.', 'With bands, curls, extensions and other single-muscle exercises also go to 12-20 reps, and three more exercises explain how to anchor the band.'],
      ['Con lector de pantalla, el peso, las repeticiones y el botón de marcar dicen de qué serie son; y la cabecera de las superseries cabe bien en pantallas estrechas.', 'With a screen reader, weight, reps and the tick button say which set they belong to; and the superset header fits properly on narrow screens.'],
    ],
  },
  {
    version: '0.1.15',
    items: [
      ['Los ejercicios por lados (a una mano o una pierna) ya no salen con el doble de series al añadirlos a mano, al cambiar un ejercicio por otro o al guardar un entreno como rutina.', 'Exercises done per side (one arm or one leg) no longer get twice the sets when you add them by hand, swap an exercise or save a workout as a routine.'],
      ['Al cambiar el primer ejercicio del entreno, el nuevo ya no convierte las series de calentamiento en series de trabajo.', 'When you swap the first exercise of a workout, the new one no longer turns the warm-up sets into working sets.'],
      ['Las superseries cuentan bien las rondas aunque lleven calentamiento o drop sets, y la imagen para compartir cuenta bien las series por lados.', 'Supersets count rounds properly even with warm-up or drop sets, and the share image counts per-side sets properly.'],
      ['Pasada la medianoche, una medida nueva ya lleva la fecha de hoy (antes salía la de ayer y no se podía cambiar), y los días sin entrenar se cuentan bien la semana del cambio de hora.', 'After midnight, a new measurement now gets today\'s date (it used to show yesterday and could not be changed), and days without training are counted properly in the clock-change week.'],
      ['Importar fotos: una foto dañada se salta en vez de cortar la importación a medias.', 'Importing photos: a damaged photo is skipped instead of stopping the import halfway.'],
    ],
  },
  {
    version: '0.1.14',
    items: [
      ['Un enlace roto con un «%» (cortado por una app de mensajería) ya no deja la app en blanco.', 'A broken link with a stray "%" (cut by a messaging app) no longer leaves the app blank.'],
      ['Importar de Hevy o Strong en francés o portugués ya no pierde los entrenos de los meses con tilde o con otro nombre (déc., août, fev, out…).', 'Importing from Hevy or Strong in French or Portuguese no longer drops workouts from months with accents or other names (déc., août, fev, out…).'],
      ['En las máquinas asistidas, si una serie cuesta de más, la app propone más ayuda (antes proponía menos).', 'On assisted machines, if a set is harder than planned, the app suggests more assistance (it used to suggest less).'],
      ['La exportación a CSV ya no deja que un texto se abra como fórmula en Excel, y lleva siempre la nota del entreno.', 'CSV export no longer lets text open as a formula in Excel, and always includes the workout note.'],
      ['Más arreglos: la semana del cambio de hora cuenta bien el domingo, la copia de seguridad se descarga en iPhone, no se aceptan pesos ni medidas negativas y al editar una rutina el tempo y el TM no se cambian de ejercicio.', 'More fixes: the clock-change week counts Sunday properly, backups download on iPhone, negative weights and measurements are no longer accepted, and editing a routine no longer moves tempo and TM to another exercise.'],
    ],
  },
  {
    version: '0.1.13',
    items: [
      ['Arreglado: con la letra grande o muy grande, el icono del caracol (cámara lenta) ya no ocupa toda la figura del ejercicio en iPhone.', 'Fixed: with large or extra-large text, the snail icon (slow motion) no longer fills the whole exercise figure on iPhone.'],
    ],
  },
  {
    version: '0.1.12',
    items: [
      ['Instrucciones más seguras en los ejercicios con banda: cómo anclarla (puerta cerrada que abra hacia el otro lado, o un poste) y revisar que no tenga cortes; y el curl martillo con kettlebell, cogido por el centro del asa.', 'Safer instructions for band exercises: how to anchor it (a closed door that opens away from you, or a post) and checking it for cuts; and the kettlebell hammer curl, held by the middle of the handle.'],
      ['Con bandas, todos los ejercicios a 12-20 repeticiones, y el remo invertido solo si tienes barra.', 'With bands, every exercise at 12-20 reps, and the inverted row only if you have a bar.'],
      ['Ganar músculo con 3 días o más lleva bíceps y tríceps directos, también con 45 minutos y sin gimnasio.', 'Building muscle with 3 days or more includes direct biceps and triceps work, also with 45 minutes and without a gym.'],
      ['«Quitar la descarga de hoy» ya no borra las series que añadiste después, y al terminar el entreno no se guarda la copia de antes de la descarga.', '"Undo today’s deload" no longer removes sets you added afterwards, and the pre-deload copy is not saved when you finish the workout.'],
      ['Con el teclado, lo que tiene el foco ya no queda detrás de la barra de pestañas.', 'With a keyboard, the focused element no longer hides behind the tab bar.'],
    ],
  },
  {
    version: '0.1.11',
    items: [
      ['Arreglado: el resumen del entreno ya no se rompe al guardarlo como rutina, ni Progreso › Calorías y peso al apuntar la primera comida.', 'Fixed: the workout summary no longer breaks when you save it as a routine, nor does Progress › Calories and weight when you log your first meal.'],
      ['En la semana de descarga, el resumen solo habla de descarga si algún ejercicio se descargó de verdad.', 'In a deload week, the summary only mentions the deload if some exercise was actually deloaded.'],
    ],
  },
  {
    version: '0.1.10',
    items: [
      ['Nuevos ejercicios para casa: curl y curl martillo con banda, remo, jalón y face pull con banda, curl martillo con kettlebell y zancadas y búlgaras sin gimnasio. Con bandas o kettlebell ya hay brazos y espalda de verdad.', 'New home exercises: band curl and hammer curl, band row, pulldown and face pull, kettlebell hammer curl, and lunges and split squats without a gym. With bands or kettlebells there are now real arm and back exercises.'],
      ['Programas más equilibrados día a día: menos días de torso con mucho más press que remo, nunca hip thrust y puente el mismo día, y el avanzado de 3 días en cuerpo completo (cada músculo dos o tres veces por semana).', 'Programs balanced day by day: fewer upper days with far more pressing than rowing, never hip thrust and bridge on the same day, and the 3-day advanced plan as full body (each muscle two or three times a week).'],
      ['«Quitar la descarga de hoy» devuelve las series y los pesos de antes; lo que ya has hecho se queda.', '"Undo today’s deload" brings back the sets and weights from before; what you already did stays.'],
      ['Inicio más corto: la comida del día en dos líneas y la racha, el mes y el peso movido al pie de la semana.', 'Shorter Home: today’s food in two lines, and the streak, month and weight moved at the bottom of the week card.'],
      ['La primera vez que marcas una serie, el RPE viene explicado.', 'The first time you tick a set, RPE comes explained.'],
      ['La biblioteca nombra sus días como el generador: «Empuje A … Empuje B».', 'The library names its days like the generator: "Push A … Push B".'],
    ],
  },
  {
    version: '0.1.9',
    items: [
      ['Programas comprobados en las 1500 combinaciones del cuestionario: cada día de cuerpo completo lleva un tirón, ningún día se queda en un solo ejercicio y los accesorios no se repiten en días seguidos.', 'Programs checked across all 1500 questionnaire combinations: every full-body day has a pull, no day is left with a single exercise, and accessories do not repeat on consecutive days.'],
      ['Abdomen de verdad uno por día, también en «Perder grasa» con 2 días; y sin gimnasio, con 5 o 6 días, «Estar en forma» y fuerza reparten en torso, pierna y cuerpo completo en vez de días de empuje y tirón medio vacíos.', 'Abs really one per day, also in 2-day "Lose fat"; and without a gym, with 5 or 6 days, "Get fit" and strength split into upper, lower and full body instead of half-empty push and pull days.'],
      ['Por lados, una serie cuenta si has hecho cualquiera de los dos lados, y al terminar te avisa del lado que falta por marcar.', 'Per side, a set counts if you did either side, and when you finish you are told about the side still to tick.'],
      ['El resumen de la semana de descarga lo dice siempre, aunque la rutina lleve plancha o una 5/3/1, y la ficha de la rutina muestra la duración y las series igual que el resumen.', 'The deload-week summary always says so, even if the routine has a plank or a 5/3/1, and the routine page shows duration and sets the same way as the summary.'],
      ['«Tu plan» enseña los minutos reales siempre que las sesiones salen más cortas, y el mapa de músculos vuelve a ir de suave a intenso, con contorno en el nivel 1-3.', '"Your plan" shows the real minutes whenever sessions come out shorter, and the muscle map goes from soft to intense again, with an outline on the 1-3 level.'],
    ],
  },
  {
    version: '0.1.8',
    items: [
      ['Las series cuentan igual en el entreno y en el resumen, también por lados; y descargar un solo ejercicio estancado ya no cambia el resumen de toda la sesión.', 'Sets count the same in the workout and in the summary, per side too; and deloading a single stalled exercise no longer changes the summary of the whole session.'],
      ['En descarga, si corriges un RPE alto, el descanso añadido se quita.', 'In a deload, if you correct a high RPE, the added rest is removed.'],
      ['Programas más completos: siempre hay remo o dominada (también con 30 minutos), un solo ejercicio de abdomen por día, sin press tres días seguidos para quien empieza con 6 días y los días de cuerpo completo nombrados desde la A.', 'More complete programs: there is always a row or pull-up (even with 30 minutes), a single ab exercise per day, no pressing three days in a row for 6-day beginners, and full-body days named from A.'],
      ['«Tu plan» enseña los minutos reales por sesión cuando eres principiante, y la tarjeta del mes dice «Más series» en vez de «Estrella».', '"Your plan" shows the real minutes per session when you are a beginner, and the month card says "Most sets" instead of "Top exercise".'],
      ['Detalles: «Más tarde» de la copia como texto, el nivel 1-3 del mapa de músculos se distingue mejor y la duración de las tarjetas para compartir dice «<1 min» en vez de «0 min».', 'Details: the backup "Later" is now plain text, the 1-3 level on the muscle map stands out better, and share cards say "<1 min" instead of "0 min".'],
    ],
  },
  {
    version: '0.1.7',
    items: [
      ['Semana de descarga sin malas noticias: el resumen ya no la marca en rojo como un retroceso, el descanso no se recorta con RPE bajo y los consejos de cambiar ejercicio esperan a la semana siguiente.', 'Deload week without bad news: the summary no longer shows it in red as a step back, rest is not cut with a low RPE, and exercise-swap tips wait until the following week.'],
      ['Las series se cuentan igual en todas partes: los drop sets no suman series ni en el entreno ni en el resumen, y la descarga nunca deja un ejercicio en una sola serie.', 'Sets are counted the same everywhere: drop sets do not add sets in the workout or in the summary, and a deload never leaves an exercise at a single set.'],
      ['Programas más sanos: tanto tirón como empuje, sin peso muerto en días seguidos para quien empieza, abdomen también con poco tiempo, bíceps y tríceps a la par y el abdomen al final del día.', 'Healthier programs: as much pulling as pushing, no deadlifts on consecutive days for beginners, abs even with little time, biceps and triceps on par, and abs at the end of the day.'],
      ['Progreso › Músculos más legible: lo que queda por debajo se marca en naranja, la zona tiene sus límites y las barras se distinguen bien en claro.', 'Clearer Progress › Muscles: what falls below is marked in orange, the zone shows its limits and the bars stand out in light mode.'],
      ['Inicio con una sola acción principal: la copia de seguridad ya no compite con «Empezar», y el aviso de ejercicio estancado va en gris.', 'Home with a single main action: the backup no longer competes with "Start", and the stalled-exercise notice is grey.'],
    ],
  },
  {
    version: '0.1.6',
    items: [
      ['Programas más equilibrados: los principiantes ya no pasan de 16 series por grupo, hay algo de abdomen con 45 minutos o más y, si sobra volumen, se quita del día más largo (ya no queda un día de 35 minutos junto a otro de 75).', 'More balanced programs: beginners no longer go over 16 sets per muscle group, there is some ab work with 45 minutes or more and, if there is too much volume, it comes off the longest day (no more 35-minute day next to a 75-minute one).'],
      ['Descarga más lógica: en las máquinas asistidas sube la ayuda en vez de bajarla, y el calentamiento se queda en dos series.', 'More sensible deloads: on assisted machines the assistance goes up instead of down, and the warm-up stays at two sets.'],
      ['El entreno cuenta las series igual que Inicio: por lados, una por pareja, y sin contar los drop sets.', 'The workout counts sets the same way as Home: per side, one per pair, and without counting drop sets.'],
      ['Menos avisos repetidos: un solo mensaje en un ejercicio estancado, sin «algo menos de peso» en semana de descarga, y «Movilidad 5 min» para no confundirlo con las series de calentamiento.', 'Fewer repeated notices: a single message on a stalled exercise, no "go a little lighter" in a deload week, and "Mobility 5 min" so it is not confused with warm-up sets.'],
      ['Progreso › Músculos con los colores de la app: recuperación, series y equilibrio en gris, y naranja solo en lo que pide atención.', 'Progress › Muscles in the app colours: recovery, sets and balance in grey, with orange only for what needs attention.'],
    ],
  },
  {
    version: '0.1.5',
    items: [
      ['Al marcar una serie, la pantalla baja sola hasta el RPE: ya no queda tapado por la barra de descanso.', 'When you tick a set, the screen scrolls down to the RPE by itself: it is no longer hidden behind the rest bar.'],
      ['Descarga más fina: los ejercicios por lados quedan con las mismas series en cada lado, la 5/3/1 cuenta igual en Inicio y en el entreno, y descargar un solo ejercicio se avisa en ese ejercicio.', 'Finer deloads: per-side exercises keep the same sets on each side, 5/3/1 counts the same on Home and in the workout, and deloading a single exercise is noted on that exercise.'],
      ['Vista previa del programa con cifras reales: «19–20 series / día» y «60–63′» en vez de una media que no cuadraba.', 'Program preview with real figures: "19–20 sets / day" and "60–63′" instead of an average that did not add up.'],
      ['Comidas explica que hoy cuenta como descanso hasta que entrenes o lo marques, y ya no repite la proteína.', 'Food explains that today counts as a rest day until you train or mark it, and no longer repeats the protein.'],
      ['Máquinas asistidas: la ayuda del primer día ya no dice «deja el peso en 0».', 'Assisted machines: the first-day tip no longer says "leave the weight at 0".'],
    ],
  },
  {
    version: '0.1.4',
    items: [
      ['Semana de descarga coherente: Inicio, Rutinas y el detalle cuentan las series que harás de verdad, y en el entreno sale un solo aviso, sin «para subir de peso».', 'Consistent deload week: Home, Routines and the detail count the sets you will actually do, and the workout shows a single notice, without "to move up in weight".'],
      ['«Perder grasa» cuenta el swing igual que Progreso: los programas de 5 y 6 días ya no salen pasados en femoral u hombro.', 'Fat loss counts the swing the same way as Progress: 5- and 6-day programs no longer come out over on hamstrings or shoulders.'],
      ['Botones más fáciles de tocar: el RPE en dos filas en el móvil, los accesos de antes de empezar con su zona completa, y sin «+» en las máquinas asistidas.', 'Easier buttons to tap: RPE in two rows on phones, the pre-workout shortcuts with their full touch area, and no "+" on assisted machines.'],
      ['Comidas: sin «Te quedan…» repetido cuando aún no has comido; tus días marcados cuentan como entreno también con las calorías gastadas; y las fechas, bien con el cambio de hora.', 'Food: no repeated "left" line before you eat; your marked days count as training days with burned calories too; and dates stay right across the clock change.'],
      ['Progreso › Músculos: «últimos 7 días» en el título, la leyenda se distingue en oscuro, la recuperación va en gris y no en rojo, y el abdomen se explica.', 'Progress › Muscles: "last 7 days" in the title, the legend is distinguishable in dark mode, recovery shows in grey instead of red, and abs are explained.'],
    ],
  },
  {
    version: '0.1.3',
    items: [
      ['Programas equilibrados: cada músculo recibe las series de la zona que luego marca Progreso › Músculos (ni hombro de más ni bíceps o glúteo de menos), y la espalda ya no se cuenta de más.', 'Balanced programs: each muscle gets the sets in the range Progress › Muscles shows (no extra shoulders, no missing biceps or glutes), and back is no longer over-counted.'],
      ['El entreno empieza por la serie: nombre y cuenta en una línea y los accesos de antes de empezar en una fila de chips.', 'The workout starts with the set: name and count on one line and the pre-workout shortcuts in a single row of chips.'],
      ['Inicio más corto: herramientas en una rejilla, dos últimos entrenos y sin cifras repetidas.', 'Shorter Home: tools in a grid, the last two workouts and no repeated figures.'],
      ['Los principiantes no pasan de 18 series por sesión con ningún objetivo; y al terminar, el calentamiento sin marcar ya no cuenta como series perdidas.', 'Beginners stay at 18 sets per session with any goal; and when finishing, an unticked warm-up no longer counts as lost sets.'],
      ['Comidas: con el suelo de calorías la semana sigue sumando tu objetivo, y te avisa si el déficit es muy pequeño.', 'Food: with the calorie floor the week still adds up to your goal, and it warns you if the deficit is very small.'],
      ['El entrenador da un consejo principal: si toca descarga, los cambios de ejercicio esperan; y el «+» del lastre ya no sale en las máquinas asistidas.', 'The coach gives one main tip: if a deload is due, exercise swaps wait; and the added-weight "+" no longer shows on assisted machines.'],
    ],
  },
  {
    version: '0.1.2',
    items: [
      ['Dominadas y fondos con lastre llevan su «+» en todas partes (rutinas, historial, récords, informe), también si aún no has apuntado tu peso.', 'Weighted pull-ups and dips show their "+" everywhere (routines, history, records, report), even before you log your bodyweight.'],
    ],
  },
  {
    version: '0.1.1',
    items: [
      ['En móviles pequeños, las pestañas de Progreso ya no parten las palabras por la mitad.', 'On small phones, the Progress tabs no longer split words in half.'],
      ['Informe del mes: «1 semana seguida» en singular y cada serie («20 kg × 8») en una sola línea.', 'Monthly report: "1 week in a row" in the singular and each set ("20 kg × 8") on one line.'],
      ['WOD y Ejercicios te mandan a «Perfil → Generar un programa nuevo», que es donde está ahora.', 'WOD and Exercises point to "Profile → Generate a new program", which is where it is now.'],
    ],
  },
  {
    version: '0.1.0',
    items: [
      ['Comidas, más acertada: si sueles entrenar hoy, ya cuenta como día de entreno; los días de descanso no bajan de 1200 kcal (1500 en hombres); y nunca te propone comer más de lo que gastas «para perder».', 'Food, more accurate: if you usually train today it already counts as a training day; rest days never drop below 1200 kcal (1500 for men); and it never suggests eating more than you burn "to lose".'],
      ['La proteína que ves es la que se calcula: con pocas calorías, como mucho el 35 % de ellas, también si la eliges tú.', 'The protein you see is the one calculated: on few calories, at most 35% of them, also when you choose it.'],
      ['Programas más equilibrados: con 3 días, cuerpo completo (cada músculo varias veces por semana); tríceps también en el segundo día de torso; el segundo día de pierna ya no junta prensa y hack; y femoral y core no se pierden con poco tiempo.', 'Better balanced programs: on 3 days, full body (each muscle several times a week); triceps on the second upper day too; the second leg day no longer stacks leg press and hack squat; and hamstrings and core are kept on short sessions.'],
      ['Los principiantes no pasan de 18 series por sesión aunque elijan mucho tiempo.', 'Beginners stay at 18 sets per session at most, even with plenty of time.'],
      ['Progreso › Músculos: series por semana de media (hasta 4 semanas), sin avisos de «por debajo» con la semana a medias; y el entreno cuenta las series sin el calentamiento, como Inicio y Rutinas.', 'Progress › Muscles: weekly sets as an average (up to 4 weeks), no "below" warnings mid-week; and the workout counts sets without the warm-up, like Home and Routines.'],
      ['Con teclado o lector de pantalla, al eliminar una serie el foco va a la de al lado y el primer aviso también se anuncia.', 'With a keyboard or screen reader, deleting a set moves focus to the next one and the first notice is announced too.'],
    ],
  },
  {
    version: '0.0.99',
    items: [
      ['«Perder grasa» avanzado: accesorios con 15 s menos de descanso, más trabajo en el mismo tiempo y ya distinto del intermedio.', '"Lose fat" for advanced lifters: accessories with 15 s less rest, more work in the same time and now different from intermediate.'],
      ['Por dentro: Rutinas en piezas más pequeñas (el generador, la biblioteca y el 5/3/1 aparte) y pruebas de las hojas apiladas.', 'Under the hood: Routines split into smaller pieces (generator, library and 5/3/1 apart) and tests for stacked sheets.'],
    ],
  },
  {
    version: '0.0.98',
    items: [
      ['Fuerza con 4 días: la sentadilla dos veces por semana, pesada el primer día de pierna y frontal tras el peso muerto el segundo (antes, prensa y hack seguidas).', 'Strength on 4 days: squats twice a week, heavy on the first leg day and front squats after deadlifts on the second (before, leg press and hack squat back to back).'],
      ['Las sesiones no se pasan más de 3 minutos del tiempo que eliges.', 'Sessions run at most 3 minutes over the time you choose.'],
      ['Por dentro: cada ejercicio del entreno va en su propio archivo.', 'Under the hood: each workout exercise lives in its own file.'],
    ],
  },
  {
    version: '0.0.97',
    items: [
      ['Lo que ves en la rutina es lo que hace el entreno: las mismas repeticiones serie a serie y el calentamiento ya puesto en el primer ejercicio pesado.', 'What you see in the routine is what the workout does: the same reps set by set, and the warm-up already added to the first heavy exercise.'],
      ['Los programas llenan el tiempo que eliges, con la misma cuenta de minutos que enseña la app: con 90 minutos, más series; con 60, sin pasarse.', 'Programs fill the time you choose, using the same minute count the app shows: more sets with 90 minutes, no overrun with 60.'],
      ['Comidas: al perder grasa con pocas calorías, la proteína ya no se come los hidratos, y el objetivo no baja de 1200 kcal (1500 en hombres).', 'Food: when losing fat on few calories, protein no longer crowds out carbs, and the target never drops below 1200 kcal (1500 for men).'],
      ['Progreso › Músculos: el equilibrio cuenta igual que «Series por grupo», en series por semana.', 'Progress › Muscles: balance counts the same way as "Sets per group", in sets per week.'],
      ['Programas más finos: con kettlebell, el swing cuenta como bisagra; con bandas, el torso vuelve a tener brazos; y el peso muerto convencional va a 5-8 repeticiones.', 'Finer programs: with kettlebells the swing counts as a hinge; with bands, upper days have arm work again; and conventional deadlifts go to 5-8 reps.'],
      ['Con teclado o lector de pantalla, el entreno ya no deja salir a Inicio por detrás, el foco no se pierde al marcar una serie y los avisos de deshacer se anuncian.', 'With a keyboard or screen reader, the workout no longer lets you tab into Home behind it, focus is not lost when checking off a set, and undo notices are announced.'],
    ],
  },
  {
    version: '0.0.96',
    items: [
      ['Sin material, cada día trae los ejercicios y los minutos que elegiste: con barra en casa, dominadas negativas para empezar, y gemelos a una pierna.', 'With no equipment, every day has the exercises and minutes you chose: with a bar at home, negative pull-ups to start with, and single-leg calf raises.'],
      ['Programas más finos: nórdico para el femoral sin máquinas, zancadas y búlgaras con carga si tienes pesas, sin fondos en paralelas fuera del gimnasio y, en fuerza, un básico pesado por día y banca y press militar dos veces por semana.', 'Finer programs: Nordic curls for hamstrings without machines, loaded lunges and split squats if you have weights, no parallel-bar dips outside the gym and, for strength, one heavy lift per day with bench and overhead press twice a week.'],
      ['El menú de cada ejercicio, más corto: ordenar y los ajustes van en sus propios apartados, y «Quitar ejercicio» siempre está a la vista.', 'A shorter menu for each exercise: ordering and settings have their own sections, and "Remove exercise" is always in view.'],
      ['Textos más claros: el peso movido se escribe siempre igual, la biblioteca va por niveles y en Perfil hay un solo botón para un programa nuevo.', 'Clearer wording: weight moved is always written the same way, the library is grouped by level and Profile has a single button for a new program.'],
      ['Por dentro: avisos que el lector de pantalla sí anuncia, kettlebells de 4 en 4 desde 16 kg y el entreno ordenado en piezas más pequeñas.', 'Under the hood: notices that screen readers actually announce, kettlebells in 4 kg steps from 16 kg and the workout screen split into smaller pieces.'],
    ],
  },
  {
    version: '0.0.95',
    items: [
      ['Con la semana cumplida, toda la app lo sabe: Inicio y Rutinas dejan el siguiente como opcional, Comidas lo cuenta como día de descanso y el entrenador no propone suavizarla.', 'Once your week is done, the whole app knows: Home and Routines make the next one optional, Food counts it as a rest day, and the coach no longer suggests easing it.'],
      ['El entrenador ya no corrige un programa recién creado ni cuenta el cardio como series de fuerza: espera a que lo lleves dos semanas.', 'The coach no longer corrects a brand-new program or counts cardio as strength sets: it waits until you have followed it for two weeks.'],
      ['Las mancuernas siguen en pesos que existen también tras calentar.', 'Dumbbells stay on weights that exist after warming up too.'],
      ['Con teclado o lector de pantalla, el foco llega al título también en Rutinas, Comidas, Perfil y al volver a Inicio.', 'With a keyboard or screen reader, focus reaches the title in Routines, Food, Profile and when going back to Home too.'],
    ],
  },
  {
    version: '0.0.94',
    items: [
      ['Si ya has cumplido los entrenos de la semana, Inicio te lo dice y el siguiente queda como opcional.', 'If you have already hit your workouts for the week, Home says so and the next one is optional.'],
      ['Programas más acertados: los principiantes hacen remos en vez de dominadas, las flexiones van a 12-20 desde intermedio, y con kettlebell hay curl y no un press como elevación lateral.', 'Better programs: beginners do rows instead of pull-ups, push-ups go to 12-20 from intermediate up, and with a kettlebell there is a curl and no press posing as a lateral raise.'],
      ['Las cifras cuadran: «Tu plan» cuenta los ejercicios reales, la mejor serie de una rutina ya no suma tu peso en las dominadas y «máx. estimado» se llama así.', 'The numbers add up: "Your plan" counts the real exercises, a routine\'s best set no longer adds your bodyweight on pull-ups, and "est. max" is called that.'],
      ['Con muy pocas calorías, la grasa no baja de 0,8 g por kilo, y el entrenador avisa si a un músculo solo le llega trabajo de rebote.', 'On very low calories fat stays at 0.8 g per kilo or more, and the coach tells you when a muscle only gets indirect work.'],
    ],
  },
  {
    version: '0.0.93',
    items: [
      ['Con «Perder grasa», el cardio sale todos los días, y con poco tiempo se quitan series antes que ejercicios: los brazos ya no desaparecen del programa.', 'With "Lose fat", cardio shows up every day, and when time is short sets are cut before exercises: arms no longer vanish from the program.'],
      ['Las mancuernas y las kettlebells suben a pesos que existen (de 24 a 26 kg en el curl martillo o la goblet).', 'Dumbbells and kettlebells go up to weights that exist (from 24 to 26 kg on hammer curls or goblet squats).'],
      ['Tras actualizar, Inicio enseña la novedad más útil de todas las versiones que no habías visto.', 'After an update, Home shows the most useful news from all the versions you had not seen.'],
      ['Con teclado o lector de pantalla, al cambiar de pantalla el foco va a su título.', 'With a keyboard or screen reader, focus moves to the title when you change screens.'],
    ],
  },
  {
    version: '0.0.92',
    items: [
      ['Por dentro: al retocar un texto, su traducción al francés y al portugués se conserva (antes se quedaba sin traducir).', 'Under the hood: when a text is reworded, its French and Portuguese translation is kept (before, it was left untranslated).'],
    ],
  },
  {
    version: '0.0.91',
    items: [
      ['La primera vez, la bienvenida sale antes: ya no espera a descargar los 900 ejercicios.', 'The first time, the welcome screen shows up sooner: it no longer waits for the 900 exercises to download.'],
    ],
  },
  {
    version: '0.0.90',
    items: [
      ['Con Serix abierta en dos pestañas, al juntar los cambios ya no se cuela un amigo repetido.', 'With Serix open in two tabs, merging the changes no longer lets a duplicate friend slip in.'],
      ['Por dentro: las pantallas de Comidas y del entreno, ordenadas en piezas más pequeñas, y pruebas que ejecutan de verdad la parte que funciona sin conexión.', 'Under the hood: the Food and workout screens split into smaller pieces, and tests that actually run the offline part.'],
    ],
  },
  {
    version: '0.0.89',
    items: [
      ['En el cuestionario, si intentas dejar menos de 2 días o más de 6 se avisa, y en la vista previa «Otra propuesta» ya no se parte en dos líneas.', 'In the setup you now get a message if you try to leave fewer than 2 days or more than 6, and in the preview "Another one" no longer wraps onto two lines.'],
      ['Al instalarla en Android, la ventana de instalación enseña capturas de la app.', 'When you install it on Android, the install window shows screenshots of the app.'],
      ['Con teclado, el cuestionario no salta solo de pregunta, y al terminarlo el foco va al título de Inicio.', 'With a keyboard, the setup no longer jumps to the next question on its own, and when you finish, focus goes to the Home title.'],
    ],
  },
  {
    version: '0.0.88',
    items: [
      ['Los programas de la biblioteca se ajustan a los minutos que tienes por sesión y ya no juntan peso muerto y sentadilla frontal el mismo día.', 'Library programs fit the minutes you have per session and no longer put deadlifts and front squats on the same day.'],
      ['En casa sin material: curl con mochila para el bíceps, y la segunda pierna de la semana cambia (subidas a una silla, sentadilla con mochila o pistol).', 'At home with no equipment: backpack curls for biceps, and the week\'s second leg day changes (chair step-ups, backpack squats or pistols).'],
      ['En dominadas y fondos, la gráfica de peso máximo muestra el lastre. Y los récords se celebran con trofeo.', 'On pull-ups and dips, the max weight chart shows the added weight. And records get a trophy.'],
    ],
  },
  {
    version: '0.0.87',
    items: [
      ['La app abre antes la primera vez: la letra de los títulos pesa cuatro veces menos.', 'The app opens faster the first time: the heading font is four times lighter.'],
    ],
  },
  {
    version: '0.0.86',
    items: [
      ['Inicio explica por qué cambia el objetivo de calorías el día que entrenas, y en dominadas y fondos los récords muestran el lastre («+12,5 kg»).', 'Home explains why your calorie goal changes on training days, and pull-up and dip records show the added weight ("+12.5 kg").'],
      ['El menú de cada ejercicio solo enseña lo que le aplica (sin «máquina asistida» en el peso muerto, por ejemplo).', 'Each exercise\'s menu only shows what applies to it (no "assisted machine" on deadlifts, for example).'],
    ],
  },
  {
    version: '0.0.85',
    items: [
      ['Programas en casa más exigentes desde intermedio (búlgara en vez de sentadilla al aire) y días más completos: si falta material para un ejercicio, otro parecido en su lugar.', 'Tougher home programs from intermediate up (Bulgarian split squats instead of air squats) and fuller days: if equipment is missing for an exercise, a similar one takes its place.'],
      ['En el gimnasio, la segunda sentadilla del día es prensa o hack en vez de goblet, el hip thrust va a 6-10 repeticiones y las mancuernas suben a pesos que existen (24 → 26 kg).', 'In the gym, the day\'s second squat is a leg press or hack squat instead of a goblet, hip thrusts go at 6-10 reps and dumbbells go up to weights that exist (24 → 26 kg).'],
      ['El cuestionario ya no se salta preguntas si tocas dos opciones seguidas, y el logo y los iconos de los avisos se ven también sin conexión.', 'The setup no longer skips questions if you tap two options in a row, and the logo and notification icons also show offline.'],
      ['El menú de opciones de un ejercicio se puede desplazar en pantallas pequeñas y en el cuestionario se distinguen los días sugeridos de los elegidos.', 'An exercise\'s options menu scrolls on small screens, and in the setup suggested days look different from the ones you picked.'],
    ],
  },
  {
    version: '0.0.84',
    items: [
      ['Las pestañas con muchas opciones (como el resumen para compartir) ya no cortan el texto.', 'Tabs with many options (like the shareable summary) no longer cut off their text.'],
    ],
  },
  {
    version: '0.0.83',
    items: [
      ['Programas en casa con mejor criterio: isquios de verdad sin máquina (peso muerto a una pierna), el nórdico a pocas repeticiones y nada de pino salvo para avanzados.', 'Smarter home programs: real hamstring work without machines (single-leg deadlift), Nordic curls at low reps and no handstand work unless you are advanced.'],
      ['La bienvenida carga bastante menos y en Inicio, si ya has hecho la rutina, ves tu duración media.', 'The welcome screen loads much less, and on Home you see your average time once you have done the routine.'],
    ],
  },
  {
    version: '0.0.82',
    items: [
      ['Cuestionario más útil: cada objetivo muestra sus repeticiones y descansos, el resumen te enseña tu primer entreno, puedes deslizar entre preguntas y si cierras la app vuelves donde ibas.', 'A more useful setup: each goal shows its reps and rest, the summary shows your first workout, you can swipe between questions and if you close the app you pick up where you left off.'],
    ],
  },
  {
    version: '0.0.81',
    items: [
      ['Icono nuevo: una mancuerna más clara. Si tienes la app en la pantalla de inicio, bórrala y vuelve a añadirla para verlo.', 'New icon: a clearer dumbbell. If you have the app on your home screen, remove it and add it again to see it.'],
    ],
  },
  {
    version: '0.0.80',
    items: [
      ['Arreglos para el icono de la app en iPhone.', 'Fixes for the app icon on iPhone.'],
    ],
  },
  {
    version: '0.0.79',
    items: [
      ['En el cuestionario puedes tocar los días de la semana que entrenas, y el icono para iPhone se pide de nuevo para que salga la mancuerna en vez de una letra.', 'In the setup you can tap the weekdays you train, and the iPhone icon is requested again so the dumbbell shows instead of a letter.'],
    ],
  },
  {
    version: '0.0.78',
    items: [
      ['Vista previa del programa más clara (cifras, días numerados y su duración), un paso de comidas a juego y el icono de la app mejor declarado para Android e iPhone.', 'A clearer program preview (figures, numbered days and their length), a matching food step and the app icon declared better for Android and iPhone.'],
    ],
  },
  {
    version: '0.0.77',
    items: [
      ['La app se actualiza a la última versión al abrirla: por un fallo podía quedarse una versión atrás.', 'The app updates to the latest version when you open it: a bug could leave it one version behind.'],
    ],
  },
  {
    version: '0.0.76',
    items: [
      ['Un cuestionario inicial rediseñado, con el estilo de la app: cifras grandes para elegir días y minutos, tu semana dibujada y un resumen final con tu plan.', 'A redesigned setup in the app\'s style: big numbers to choose days and minutes, your week drawn out and a final summary of your plan.'],
    ],
  },
  {
    version: '0.0.75',
    items: [
      ['Cuestionario inicial más rápido y claro: sabes en qué paso vas, el objetivo y la experiencia pasan solos al elegirlos y al final puedes tocar cualquier respuesta para cambiarla.', 'A quicker, clearer setup: you see which step you are on, goal and experience move on by themselves when chosen, and at the end you can tap any answer to change it.'],
      ['Al elegir días y minutos ves qué semana te saldrá («Torso / Pierna») y cuántos ejercicios por sesión, y cada tipo de material explica qué incluye.', 'When choosing days and minutes you see which week you will get ("Upper / Lower") and how many exercises per session, and each equipment option explains what it includes.'],
    ],
  },
  {
    version: '0.0.74',
    items: [
      ['Programas en casa más completos: remo con toalla o mochila, sin estiramientos colados como series de fuerza y en el gimnasio un peso muerto rumano o hip thrust antes que el swing.', 'More complete home programs: towel or backpack rows, no stretches sneaking in as strength sets, and in the gym a Romanian deadlift or hip thrust before the swing.'],
      ['En dominadas y fondos verás «tu peso + 12,5 kg» en vez de totales con decimales, y la columna «Última vez» del entreno ya no se corta.', 'On pull-ups and dips you will see "bodyweight + 12.5 kg" instead of totals with decimals, and the workout\'s "Last time" column no longer gets cut off.'],
      ['En ejercicios sin peso el entreno solo pide repeticiones y la progresión nunca te propone menos de lo que ya haces.', 'Bodyweight exercises only ask for reps, and progression never suggests fewer than you already do.'],
      ['Los programas de la Biblioteca ajustan series y repeticiones al ejercicio que te toca con tu material.', 'Library programs adjust sets and reps to the exercise you get with your equipment.'],
      ['Mejor con teclado y lector de pantalla: las hojas y menús se anuncian, reciben el foco y se cierran con Escape.', 'Better with keyboard and screen reader: sheets and menus are announced, take focus and close with Escape.'],
    ],
  },
  {
    version: '0.0.73',
    items: [
      ['La app se pinta antes al abrirla: los estilos van dentro de la página en vez de pedirse aparte.', 'The app draws sooner when you open it: styles come inside the page instead of a separate request.'],
      ['Calcular tus calorías en la bienvenida carga mucho menos.', 'Working out your calories in the welcome flow loads much less.'],
    ],
  },
  {
    version: '0.0.72',
    items: [
      ['Progresión en ejercicios sin peso: al llegar al máximo en todas las series, la app te propone una repetición más y, pasado el tope, una variante más difícil o lastre.', 'Progression for bodyweight exercises: once you hit the top of the range on every set, the app suggests one more rep and, past the cap, a harder variation or added weight.'],
      ['¿Entrenas en casa con barra de dominadas? Márcalo al generar el programa y tendrás dominadas en vez de solo remos.', 'Training at home with a pull-up bar? Tick it when generating your program and you will get pull-ups instead of only rows.'],
      ['El 5/3/1 avanza por semanas del calendario: si haces un básico dos veces por semana, repites la semana del ciclo en vez de acabarlo en la mitad de tiempo.', '5/3/1 now advances by calendar weeks: if you do a main lift twice a week, you repeat that week of the cycle instead of finishing it in half the time.'],
      ['La app abre más rápido: el entrenador y las novedades se cargan después de pintar Inicio.', 'The app opens faster: the coach and the news load after Home is drawn.'],
    ],
  },
  {
    version: '0.0.71',
    items: [
      ['Con la app abierta en dos pestañas, los cambios se juntan bien: lo que borras no vuelve y lo que cambias en la otra no se pierde.', 'With the app open in two tabs, changes are merged properly: what you delete stays deleted and what you change in the other tab is kept.'],
      ['Programas y Biblioteca más adecuados: sin dominadas si no tienes barra, sin nórdico ni pino para quien empieza, y un ejercicio parecido cuando falta material en vez de dejar el hueco.', 'Better programs and library: no pull-ups without a bar, no Nordic curls or handstands for beginners, and a similar exercise when equipment is missing instead of leaving a gap.'],
      ['Series y descansos según el ejercicio: goblet o prensa nunca a 3 repeticiones, aislamientos con menos descanso y cada sesión ajustada a tus minutos.', 'Sets and rests that fit each exercise: goblet squats or leg press never at 3 reps, shorter rests for isolation work and every session fitted to your minutes.'],
      ['Inicio aún más ligero: las novedades caben en una línea y el aviso para instalar solo sale si no hay otro.', 'An even lighter Home: news fits in one line and the install prompt only shows when there is no other notice.'],
      ['Cifras más claras: duración de las rutinas más realista, «con tu peso» en dominadas y fondos, toneladas levantadas en Perfil y cuánto suman o restan las calorías de cada día.', 'Clearer figures: more realistic routine durations, "incl. bodyweight" on pull-ups and dips, tonnes lifted in Profile and how much each day adds or subtracts in calories.'],
    ],
  },
  {
    version: '0.0.70',
    items: [
      ['Inicio más despejado: un solo aviso a la vez y el entrenador te enseña su consejo principal (el resto, a un toque).', 'A cleaner Home screen: one notice at a time, and the coach shows its main tip (the rest are one tap away).'],
      ['Calorías según lo que gastas: los días sin entreno restan el gasto medio de tus entrenos y nunca bajan de tu metabolismo en reposo. Si tienes días de entreno marcados, hoy ya cuenta como día de entreno.', 'Calories based on what you burn: rest days subtract your average workout burn and never go below your resting metabolism. If you have training days set, today already counts as a training day.'],
      ['Programas más adecuados: nada de ejercicios de experto ni dominadas sin barra para quien empieza, un solo básico pesado de espalda por día y como mucho 10 series de un músculo por sesión.', 'Better-fitting programs: no expert exercises or pull-ups without a bar for beginners, one heavy back-loading lift per day and at most 10 sets per muscle per session.'],
      ['El peso muerto sube de 5 en 5 kg, el modo porcentaje mira tus últimos 90 días (tras una pausa, un 10 % menos) y en el 5/3/1 un AMRAP saltado cuenta como fallido.', 'Deadlifts go up 5 kg at a time, percentage mode looks at your last 90 days (10% less after a break) and in 5/3/1 a skipped AMRAP counts as missed.'],
      ['Con la app abierta en dos pestañas, los cambios de las dos se juntan en vez de pisarse.', 'With the app open in two tabs, changes from both are combined instead of overwritten.'],
      ['Mejor con lector de pantalla: cada pantalla anuncia su título y los días de la semana se leen enteros.', 'Better with screen readers: every screen announces its title and weekdays are read in full.'],
    ],
  },
  {
    version: '0.0.69',
    items: [
      ['Perfil más corto: los ajustes van en cuatro apartados (General, Entrenamiento, Avisos y sonido, Tus datos).', 'Shorter Profile: settings are grouped into four sections (General, Training, Alerts and sound, Your data).'],
      ['Bienvenida más ligera: el nombre y el aviso de salud pasan al último paso, junto a tu plan.', 'Lighter welcome: your name and the health notice move to the last step, next to your plan.'],
      ['Calorías del entreno más realistas (cuentan los descansos) y el 5/3/1 baja el máximo un 10 % si fallas un AMRAP.', 'More realistic workout calories (rests are taken into account) and 5/3/1 lowers the training max by 10% if you miss an AMRAP.'],
      ['Saltos de peso más pequeños en sentadilla goblet y zancadas, y el modo porcentaje usa tu 1RM de los últimos 90 días.', 'Smaller weight jumps on goblet squats and lunges, and percentage mode uses your 1RM from the last 90 days.'],
      ['Con la app abierta en dos pestañas ya no se pisan los datos, y las copias antiguas se actualizan al importarlas.', 'With the app open in two tabs, data no longer gets overwritten, and old backups are updated when imported.'],
    ],
  },
  {
    version: '0.0.68',
    items: [
      ['Progresión más lista: tiene en cuenta el esfuerzo (RPE), sube menos en ejercicios de aislamiento y, si te atascas 3 veces, baja un 10 % para volver a subir.', 'Smarter progression: it takes effort (RPE) into account, uses smaller jumps on isolation exercises and, if you stall 3 times, drops 10% to climb again.'],
      ['Al marcar una serie con un toque te dice qué se ha apuntado (con «Deshacer»), el peso pasa solo a las series siguientes y avisa si una serie con barra va sin peso.', 'Ticking a set with one tap tells you what was logged (with "Undo"), the weight carries over to the next sets and it warns you if a barbell set has no weight.'],
      ['«Perder grasa» mantiene cargas pesadas en los básicos, el 5×5 hace una sola serie de peso muerto y quien empieza con 5-6 días recibe un reparto más llevadero.', '"Lose fat" keeps heavy loads on the main lifts, 5×5 does a single deadlift set and beginners choosing 5-6 days get a gentler split.'],
      ['Las actualizaciones a mitad de entreno ya no rompen ninguna pantalla, ni sin conexión.', 'Updates arriving mid-workout no longer break any screen, even offline.'],
    ],
  },
  {
    version: '0.0.67',
    items: [
      ['Más seguro con tus datos: si el móvil no deja leerlos al abrir, la app ya no guarda nada encima, y te avisa si un guardado falla.', 'Safer with your data: if the phone will not let the app read it on opening, nothing is saved over it, and you are told if a save fails.'],
      ['Marca una serie con un solo toque: si no escribes las repeticiones, se apuntan las del objetivo.', 'Tick a set with one tap: if you do not type the reps, the target reps are logged.'],
      ['Entreno e Inicio más despejados: lo que toca hoy, arriba; Perfil ordenado por grupos.', 'Cleaner workout and Home screens: today\'s workout on top; Profile organised into groups.'],
      ['Calorías más exactas los días que entrenas (no se suma el entreno dos veces) y opción «Sedentario».', 'More accurate calories on training days (the workout is no longer counted twice) and a "Sedentary" option.'],
      ['Las pruebas de los sábados se adaptan a tu nivel y los WOD indican qué peso usar.', 'Saturday tests adapt to your level and WODs suggest what weight to use.'],
      ['Botones más fáciles de tocar y mejor con lector de pantalla.', 'Buttons that are easier to tap and better screen reader support.'],
    ],
  },
  {
    version: '0.0.66',
    items: [
      ['Tu entrenador: cada semana te propone cambios concretos (cambiar un ejercicio atascado, una semana más suave, más o menos series) y los aplica con un toque.', 'Your coach: every week it suggests concrete changes (swap a stuck exercise, an easier week, more or fewer sets) and applies them with one tap.'],
      ['WOD del día: un entreno funcional distinto cada día (AMRAP, EMOM o por tiempo) con cronómetro, y una prueba los sábados para medirte.', 'Workout of the day: a different functional workout every day (AMRAP, EMOM or for time) with a timer, and a test on Saturdays to measure yourself.'],
      ['Meta de peso corporal con fecha: a qué ritmo vas y si llegas a tiempo.', 'Body weight goal with a date: your pace and whether you will make it in time.'],
      ['Liga semanal con amigos: puntos por constancia, no por kilos, y coronas para el ganador.', 'Weekly league with friends: points for consistency, not kilos, and crowns for the winner.'],
      ['Serix en francés y portugués (Perfil → Ajustes → Idioma).', 'Serix in French and Portuguese (Profile → Settings → Language).'],
      ['Usar sin conexión: descarga de una vez el escáner y los productos del súper (Perfil → Tus datos).', 'Use offline: download the scanner and supermarket products in one go (Profile → Your data).'],
      ['Inicio te avisa de los días sin entrenar y del grupo muscular que llevas tiempo sin tocar, y muñecos nuevos para hollow, L-sit, sentadilla en la pared, flexión en pica y boxeo.', 'Home tells you about days without training and the muscle group you have not trained for a while, plus new figures for hollow, L-sit, wall sit, pike push-up and boxing.'],
    ],
  },
  {
    version: '0.0.65',
    items: [
      ['46 ejercicios nuevos de funcional y para casa: burpees, wall balls, thrusters, pies a la barra, comba doble, remo con toalla, sentadilla pistol…', '46 new functional and at-home exercises: burpees, wall balls, thrusters, toes to bar, double unders, towel door rows, pistol squats…'],
      ['En Ejercicios, filtros «Funcional» y «En casa».', 'In Exercises, "Functional" and "At home" filters.'],
      ['Programas nuevos en la biblioteca: Funcional · 3 días y HIIT en casa · 3 días.', 'New programs in the library: Functional · 3 days and Home HIIT · 3 days.'],
    ],
  },
  {
    version: '0.0.64',
    items: [
      ['Modo foco en el entreno: solo la serie que toca, con números y botones grandes.', 'Focus mode in workouts: just the current set, with big numbers and buttons.'],
      ['Tempo de las repeticiones (p. ej. 3-1-1) con pitidos que marcan el ritmo.', 'Rep tempo (e.g. 3-1-1) with beeps that keep the pace.'],
      ['Mancuernas: apunta el peso de cada una y el peso movido cuenta las dos.', 'Dumbbells: log the weight of each one and the total counts both.'],
      ['Fotos de progreso con guía: tu foto anterior en transparente para ponerte igual.', 'Guided progress photos: your previous photo faded on top so you line up the same.'],
      ['«Lo que te hace rendir mejor»: sueño, hora y descanso según tus entrenos.', '"What makes you perform better": sleep, time and rest from your workouts.'],
      ['Menú de toda la semana, suplementos, ayuno intermitente y escanear varios productos seguidos.', 'A whole-week menu, supplements, intermittent fasting and scanning several products in a row.'],
      ['Retos de comida con amigos: días apuntando y días cumpliendo la proteína.', 'Food challenges with friends: days logging and days hitting protein.'],
      ['El muñeco de los ejercicios se mueve mejor: los pies y las manos de apoyo ya no patinan y la prensa de piernas apoya bien.', 'The exercise figure moves better: supporting feet and hands no longer slide and the leg press sits right.'],
    ],
  },
  {
    version: '0.0.63',
    items: [
      ['Contar un fallo o proponer una idea: escríbelo y elige si me lo mandas por Instagram, LinkedIn o GitHub.', 'Report a bug or suggest an idea: write it and choose Instagram, LinkedIn or GitHub to send it to me.'],
    ],
  },
  {
    version: '0.0.62',
    items: [
      ['Perfil → Ayuda: mis redes para contarme un fallo o una idea.', 'Profile → Help: my social links to report a bug or share an idea.'],
    ],
  },
  {
    version: '0.0.61',
    items: [
      ['Metas de fuerza en Progreso: «100 kg en banca» con previsión de cuándo llegas.', 'Strength goals in Progress: "100 kg bench" with a forecast of when you get there.'],
      ['Gráficas de todas tus medidas y la tendencia del peso (media de 7 días).', 'Charts for all your measurements and your weight trend (7-day average).'],
      ['Elige qué rutina toca cada día (Perfil → Días de entreno) y programa por % de tu máximo.', 'Choose which routine goes on each day (Profile → Training days) and program by % of your max.'],
      ['Comidas a tu manera: añade «Almuerzo» o «Recena» y renómbralas (Comidas → Más).', 'Meals your way: add mid-morning or a late snack and rename them (Food → More).'],
      ['Comparte un récord como imagen y tus alimentos o recetas con un enlace.', 'Share a record as an image and your foods or recipes with a link.'],
      ['Aviso cuando tu racha de semanas está en peligro.', 'A heads-up when your weekly streak is at risk.'],
    ],
  },
  {
    version: '0.0.60',
    items: [
      ['Si una pantalla falla, ya no se queda en blanco: puedes recargar, volver a Inicio o guardar tu copia.', 'If a screen fails it no longer goes blank: you can reload, go Home or save your backup.'],
      ['Perfil → Ayuda: cuenta un fallo o propón una idea.', 'Profile → Help: report a bug or suggest an idea.'],
      ['Letra más grande en Perfil → Ajustes.', 'Bigger text in Profile → Settings.'],
      ['Busca en tu historial por ejercicio, nombre o peso.', 'Search your history by exercise, name or weight.'],
      ['En iPhone, aviso claro: instálala para que Safari no borre tus datos.', 'On iPhone, a clear notice: install it so Safari does not delete your data.'],
    ],
  },
  {
    version: '0.0.59',
    items: [
      ['Cuenta atrás en las series por tiempo (plancha…): se marcan solas.', 'Countdown for timed sets (plank…): they tick themselves.'],
      ['Al terminar: comparación con la última vez, calorías gastadas y estiramientos guiados.', 'When you finish: comparison with last time, calories burned and guided stretches.'],
      ['Tus días de entreno en el calendario del móvil, con aviso.', 'Your training days in your phone calendar, with a reminder.'],
      ['«¿Cómo estás hoy?» antes de entrenar, informe del mes en PDF y lista de la compra de la semana.', '"How do you feel today?" before training, monthly PDF report and weekly shopping list.'],
    ],
  },
  {
    version: '0.0.58',
    items: [
      ['Edita un entreno ya terminado o apunta uno que se te olvidó (Progreso → Historial).', 'Edit a finished workout or log one you forgot (Progress → History).'],
      ['Botones −/+ para el peso, notas por serie y «Repetir este entrenamiento».', '−/+ weight buttons, notes per set and "Repeat this workout".'],
      ['Días fijos de entreno, resumen de la semana los lunes y logros de comida.', 'Fixed training days, weekly recap on Mondays and food achievements.'],
    ],
  },
  {
    version: '0.0.57',
    items: [
      ['Buscador de ejercicios que entiende plurales y nombres de gimnasio («multipower», «pájaros»…).', 'Exercise search that understands plurals and gym slang.'],
      ['Dominadas y fondos cuentan tu peso corporal en marcas y estadísticas.', 'Pull-ups and dips count your bodyweight in records and stats.'],
    ],
  },
]

export { compareVersions } from './versions'

/** Los cambios internos (no se notan al usar la app) empiezan así; no valen como titular. */
const INTERNAL = /^Por dentro:/

/**
 * La línea que se enseña en Inicio tras actualizar: la primera que se nota al usar la app de todas las versiones
 * sin ver (de la más nueva a la más vieja). Quien salta varias versiones no debe ver «Por dentro: …» y perderse
 * lo de las anteriores; si todo es interno, la primera.
 */
export function headline(releases: Release[]): [es: string, en: string] | undefined {
  const items = releases.flatMap((r) => r.items)
  return items.find(([es]) => !INTERNAL.test(es)) ?? items[0]
}

/** Lo nuevo desde la última versión vista (todas, para elegir el titular); sin haber visto ninguna, solo la actual. */
export function unseenReleases(seen: string | undefined, current: string): Release[] {
  const upTo = CHANGELOG.filter((r) => compareVersions(r.version, current) <= 0)
  if (!seen) return upTo.slice(0, 1)
  return upTo.filter((r) => compareVersions(r.version, seen) > 0)
}
