export function requireThat(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}
export function label(value, field, max = 500) {
  requireThat(typeof value === 'string' && value.trim() && value.length <= max, 'Revisa el campo ' + field + '.')
  return value.trim()
}
export function amount(value, field, minimum = 0) {
  requireThat(Number.isFinite(value) && value >= minimum && value <= 1000000 &&
    Number(value.toFixed(2)) === value, 'Revisa ' + field + ' (hasta dos decimales).')
  return value
}
export function productFields(body) {
  requireThat(['material', 'servicio'].includes(body?.kind), 'Elige material o servicio.')
  return { name: label(body.name, 'nombre'), kind: body.kind, unit: label(body.unit, 'unidad'), price: amount(body.price, 'el precio') }
}
export function find(store, kind, id) {
  const value = store.get(kind, id)
  requireThat(value, 'No encontramos ese registro.', 404)
  return value
}
