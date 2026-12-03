import { t } from './i18n'

// Fallos de técnica más habituales en los básicos (los de POPULAR_EXERCISE_IDS). Redacción propia.
// Son funciones para que el texto salga en el idioma elegido en ese momento.
export const COMMON_MISTAKES: Readonly<Record<string, () => string[]>> = {
  'Barbell_Bench_Press_-_Medium_Grip': () => [
    t('Codos abiertos del todo, a la altura de los hombros.', 'Elbows flared right out, level with your shoulders.'),
    t('Rebotar la barra en el pecho.', 'Bouncing the bar off your chest.'),
  ],
  'Barbell_Squat': () => [
    t('Las rodillas se meten hacia dentro al subir.', 'Knees caving in on the way up.'),
    t('Redondear la parte baja de la espalda abajo.', 'Rounding your lower back at the bottom.'),
    t('Levantar los talones del suelo.', 'Letting your heels come off the floor.'),
  ],
  'Barbell_Deadlift': () => [
    t('Tirar con la espalda redondeada.', 'Pulling with a rounded back.'),
    t('Separar la barra de las piernas.', 'Letting the bar drift away from your legs.'),
    t('Echarse hacia atrás al terminar arriba.', 'Leaning back at the top.'),
  ],
  'Standing_Military_Press': () => [
    t('Arquear la zona lumbar para empujar.', 'Arching your lower back to press.'),
    t('Empujar la barra hacia delante en vez de recta.', 'Pressing the bar forwards instead of straight up.'),
  ],
  'Pullups': () => [
    t('Quedarse a medio recorrido, sin estirar los brazos.', 'Doing half reps without straightening your arms.'),
    t('Balancearse para coger impulso.', 'Swinging to build momentum.'),
  ],
  'Bent_Over_Barbell_Row': () => [
    t('Levantar el tronco a cada repetición.', 'Raising your torso on every rep.'),
    t('Redondear la espalda.', 'Rounding your back.'),
  ],
  'Wide-Grip_Lat_Pulldown': () => [
    t('Echarse muy atrás y tirar con el cuerpo.', 'Leaning far back and pulling with your body.'),
    t('Bajar la barra por detrás de la nuca.', 'Pulling the bar behind your neck.'),
  ],
  'Barbell_Curl': () => [
    t('Balancear el tronco para subir la barra.', 'Swinging your torso to lift the bar.'),
    t('Adelantar los codos al subir.', 'Letting your elbows travel forwards.'),
  ],
  'Triceps_Pushdown': () => [
    t('Separar los codos del cuerpo.', 'Letting your elbows drift away from your sides.'),
    t('Cargar el peso del cuerpo sobre la polea.', 'Putting your bodyweight into the cable.'),
  ],
  'Leg_Press': () => [
    t('Despegar la cadera del respaldo abajo.', 'Letting your hips peel off the pad at the bottom.'),
    t('Bloquear las rodillas de golpe arriba.', 'Slamming your knees locked at the top.'),
  ],
  'Dumbbell_Lunges': () => [
    t('Dar un paso tan corto que el talón se levanta.', 'Stepping so short that your front heel lifts.'),
    t('Dejar que la rodilla de delante se meta hacia dentro.', 'Letting the front knee cave in.'),
  ],
  'Barbell_Hip_Thrust': () => [
    t('Arquear la espalda en vez de subir la cadera.', 'Arching your back instead of driving your hips up.'),
    t('Poner los pies tan lejos que trabaja solo el isquio.', 'Setting your feet so far that only the hamstrings work.'),
  ],
  'Side_Lateral_Raise': () => [
    t('Coger impulso con las piernas o el tronco.', 'Using your legs or torso for momentum.'),
    t('Encoger los hombros hacia las orejas.', 'Shrugging your shoulders towards your ears.'),
  ],
  'Plank': () => [
    t('Dejar caer la cadera.', 'Letting your hips sag.'),
    t('Aguantar la respiración.', 'Holding your breath.'),
  ],
  'Crunches': () => [
    t('Tirar del cuello con las manos.', 'Pulling on your neck with your hands.'),
    t('Subir de golpe, con impulso.', 'Jerking up with momentum.'),
  ],
  'Dumbbell_Bench_Press': () => [
    t('Bajar las mancuernas sin control.', 'Dropping the dumbbells without control.'),
    t('Despegar los glúteos del banco.', 'Lifting your glutes off the bench.'),
  ],
  'Incline_Dumbbell_Press': () => [
    t('Poner el banco tan vertical que trabaja el hombro.', 'Setting the bench so upright that your shoulders take over.'),
    t('Abrir los codos del todo.', 'Flaring your elbows right out.'),
  ],
  'Seated_Cable_Rows': () => [
    t('Mecer el tronco adelante y atrás.', 'Rocking your torso back and forth.'),
    t('Subir los hombros al tirar.', 'Shrugging as you pull.'),
  ],
  'Dumbbell_Shoulder_Press': () => [
    t('Arquear la zona lumbar para empujar.', 'Arching your lower back to press.'),
    t('Bajar muy poco las mancuernas.', 'Barely lowering the dumbbells.'),
  ],
  'Romanian_Deadlift': () => [
    t('Doblar las rodillas como en una sentadilla.', 'Bending your knees as in a squat.'),
    t('Bajar redondeando la espalda para llegar más abajo.', 'Rounding your back to reach lower.'),
  ],
  'Leg_Extensions': () => [
    t('Lanzar el peso con un golpe.', 'Kicking the weight up.'),
    t('Despegarse del asiento.', 'Lifting off the seat.'),
  ],
  'Lying_Leg_Curls': () => [
    t('Levantar la cadera del banco.', 'Lifting your hips off the pad.'),
    t('Dejar caer el peso al volver.', 'Letting the weight drop on the way back.'),
  ],
  'Seated_Leg_Curl': () => [
    t('Despegar la espalda del respaldo.', 'Coming off the backrest.'),
    t('Dejar caer el peso al volver.', 'Letting the weight drop on the way back.'),
  ],
  'Standing_Calf_Raises': () => [
    t('Rebotar abajo sin pararse.', 'Bouncing at the bottom without pausing.'),
    t('Hacer un recorrido muy corto.', 'Using a very short range of motion.'),
  ],
  'Hammer_Curls': () => [
    t('Balancear el tronco para subir el peso.', 'Swinging your torso to lift the weight.'),
    t('Adelantar los codos al subir.', 'Letting your elbows travel forwards.'),
  ],
  'One-Arm_Dumbbell_Row': () => [
    t('Girar el tronco para subir la mancuerna.', 'Twisting your torso to lift the dumbbell.'),
    t('Redondear la espalda.', 'Rounding your back.'),
  ],
  'Dips_-_Chest_Version': () => [
    t('Bajar más de lo que el hombro aguanta sin dolor.', 'Going deeper than your shoulders can without pain.'),
    t('Encoger los hombros hacia las orejas.', 'Shrugging your shoulders towards your ears.'),
  ],
  'Pushups': () => [
    t('Dejar caer la cadera o subirla en punta.', 'Letting your hips sag or pike up.'),
    t('Abrir los codos del todo.', 'Flaring your elbows right out.'),
  ],
  'Face_Pull': () => [
    t('Bajar los codos y convertirlo en un remo.', 'Dropping your elbows and turning it into a row.'),
    t('Echarse atrás para mover más peso.', 'Leaning back to move more weight.'),
  ],
  'Cable_Crossover': () => [
    t('Doblar y estirar los codos, como en un press.', 'Bending and straightening your elbows, as in a press.'),
    t('Dejar que las poleas tiren de los hombros hacia atrás sin control.', 'Letting the cables yank your shoulders back.'),
  ],
}
