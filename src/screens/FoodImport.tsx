import { Utensils } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, Empty, NavBar } from '../components/ui'
import { num, uid } from '../lib/format'
import { decodeFood } from '../lib/foodShare'
import { t } from '../lib/i18n'
import { recipeValues, type MyFood } from '../lib/nutrition'
import { navigate } from '../lib/router'
import { update, useData } from '../lib/store'

/** Abrir un alimento o una receta que te han pasado por enlace y guardarlo en «Mis alimentos». */
export function FoodImportScreen({ code }: { code: string }) {
  const data = useData()
  const [food, setFood] = useState<MyFood | null>()
  useEffect(() => { decodeFood(code).then(setFood, () => setFood(null)) }, [code])
  if (food === undefined) return <><NavBar title={t('Alimento', 'Food')} /><div className="screen with-nav" /></>
  if (food === null) {
    return (
      <>
        <NavBar title={t('Alimento', 'Food')} />
        <div className="screen with-nav">
          <Empty icon={Utensils} title={t('Enlace no válido', 'Invalid link')} message={t('El enlace está incompleto o dañado. Pide que te lo vuelvan a mandar.', 'The link is incomplete or damaged. Ask for it to be sent again.')}
            action={<button className="btn primary" onClick={() => navigate('food')}>{t('Ir a Comidas', 'Go to Food')}</button>} />
        </div>
      </>
    )
  }
  const v = food.per100
  const recipe = food.recipe && recipeValues(food.recipe)
  // Abrir dos veces el mismo enlace lo guardaba dos veces: si ya tienes uno igual (nombre y valores), no se repite.
  const same = (f: MyFood) => f.name === food.name && (['kcal', 'p', 'c', 'f'] as const).every((k) => f.per100[k] === v[k])
  const saved = data.nutrition.foods.some(same)
  const save = () => {
    update((d) => { if (!d.nutrition.foods.some(same)) d.nutrition.foods.push({ ...food, id: uid(), source: 'mine' }) })
    navigate('food')
  }
  return (
    <>
      <NavBar title={food.recipe ? t('Receta', 'Recipe') : t('Alimento', 'Food')} />
      <div className="screen with-nav">
        <h1 style={{ margin: 0 }}>{food.name}</h1>
        {food.brand && <span className="muted">{food.brand}</span>}
        <Card title={t('Por 100 g', 'Per 100 g')}>
          <span>{t(`${Math.round(v.kcal)} kcal · ${num(v.p)} g proteína · ${num(v.c)} g hidratos · ${num(v.f)} g grasa`, `${Math.round(v.kcal)} kcal · ${num(v.p)} g protein · ${num(v.c)} g carbs · ${num(v.f)} g fat`)}</span>
          {food.portion && <span className="small muted">{t(`Ración: ${food.portion.label || ''} ${food.portion.g} g`, `Portion: ${food.portion.label || ''} ${food.portion.g} g`)}</span>}
        </Card>
        {food.recipe && recipe && (
          <Card title={food.recipe.servings === 1 ? t('Ingredientes (1 ración)', 'Ingredients (1 serving)') : t(`Ingredientes (${food.recipe.servings} raciones)`, `Ingredients (${food.recipe.servings} servings)`)}>
            {food.recipe.items.map((i, n) => <span key={n} className="small">{i.name}: {num(i.grams)} g</span>)}
            <span className="small muted">{t(`Total: ${Math.round(recipe.total.kcal)} kcal · ración de ${Math.round(recipe.portionG)} g`, `Total: ${Math.round(recipe.total.kcal)} kcal · ${Math.round(recipe.portionG)} g serving`)}</span>
          </Card>
        )}
        {saved
          ? <>
            <span className="small muted">{t('Ya lo tienes en Mis alimentos.', 'It is already in My foods.')}</span>
            <button className="btn primary" onClick={() => navigate('food')}>{t('Ir a Comidas', 'Go to Food')}</button>
          </>
          : <>
            <button className="btn primary" onClick={save}>{t('Guardar en Mis alimentos', 'Save to My foods')}</button>
            <button className="btn plain" onClick={() => navigate('food')}>{t('Ahora no', 'Not now')}</button>
          </>}
        <p className="small muted" style={{ margin: 0 }}>{t('Los valores los ha puesto quien te lo pasa: revísalos si algo no cuadra.', 'The values were entered by whoever sent it: check them if something looks off.')}</p>
      </div>
    </>
  )
}
