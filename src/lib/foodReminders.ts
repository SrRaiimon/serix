import { useEffect, useState } from 'react'
import { t } from './i18n'
import { activeMeals, dayKey, mealLabel, type FoodEntry, type MealKey } from './nutrition'

// Recordatorio de apuntar las comidas. Una web no puede programar avisos con la app cerrada sin un
// servidor de notificaciones (y Serix no tiene servidor), así que:
// - dentro de la app, pasada la hora de una comida sin nada apuntado, se recuerda en Inicio y en Comidas;
// - si la app sigue abierta en segundo plano y hay permiso, a esa hora llega una notificación.

/** Hora (horario español) a partir de la cual se recuerda cada comida. */
export const REMINDER_AT: Record<MealKey, [number, number]> = { breakfast: [10, 30], brunch: [12, 30], lunch: [15, 30], snack: [18, 30], dinner: [22, 30], supper: [23, 45] }

const at = (meal: MealKey, now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), ...REMINDER_AT[meal]).getTime()
export const reminderTime = (meal: MealKey) => REMINDER_AT[meal].map((n) => String(n).padStart(2, '0')).join(':')

/** Comidas de hoy cuya hora ya ha pasado y no tienen nada apuntado. */
export function dueMeals(entries: FoodEntry[], now = new Date()): MealKey[] {
  const today = dayKey(now)
  const logged = new Set(entries.filter((e) => e.day === today).map((e) => e.meal))
  return activeMeals().filter((m) => now.getTime() >= at(m, now) && !logged.has(m))
}

/** El siguiente aviso: el próximo de hoy o, pasados todos, el primero de mañana. */
export function nextReminder(now = new Date()): { m: MealKey; when: number } | undefined {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return [now, tomorrow].flatMap((day) => activeMeals().map((m) => ({ m, when: at(m, day) })))
    .filter((x) => x.when > now.getTime()).sort((a, b) => a.when - b.when)[0]
}

/** Avisa con una notificación a la hora de cada comida, mientras la app esté abierta (aunque no a la vista). */
export function useFoodReminders(enabled: boolean, entries: FoodEntry[]) {
  // Al saltar uno se programa el siguiente: sin esto, con la app abierta solo llegaba el primero.
  const [fired, setFired] = useState(0)
  useEffect(() => {
    if (!enabled || typeof Notification === 'undefined') return
    const now = new Date()
    const next = nextReminder(now)
    if (!next) return
    const timer = window.setTimeout(() => {
      setFired((n) => n + 1)
      if (!document.hidden || Notification.permission !== 'granted') return
      if (!dueMeals(entries).includes(next.m)) return
      void navigator.serviceWorker?.ready.then((r) => r.showNotification('Serix', {
        body: t(`¿Qué has comido? Aún no has apuntado: ${mealLabel(next.m).toLowerCase()}.`, `What did you eat? You have not logged: ${mealLabel(next.m).toLowerCase()}.`),
        tag: `food-${next.m}`,
        icon: 'icons/serix-192.png',
        data: { url: './#/food' },
      }))
    }, Math.min(next.when - now.getTime() + 1000, 2 ** 31 - 1))
    return () => window.clearTimeout(timer)
  }, [enabled, entries, fired])
}

/** La comida que toca por la hora: hasta las 12 desayuno, hasta las 17 comida, hasta las 20:30 merienda. */
export function mealByTime(now = new Date()): MealKey {
  const m = now.getHours() * 60 + now.getMinutes()
  return m < 12 * 60 ? 'breakfast' : m < 17 * 60 ? 'lunch' : m < 20 * 60 + 30 ? 'snack' : 'dinner'
}

// Acceso directo «Apuntar comida»: Comidas abre el buscador de la comida que toca al montarse.
let pendingAdd: MealKey | undefined
export const requestAdd = (meal: MealKey) => { pendingAdd = meal }
export const takePendingAdd = () => { const m = pendingAdd; pendingAdd = undefined; return m }
