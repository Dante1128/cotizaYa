import { useCatalogoViewModel, unitOptions } from '@/viewmodels/useCatalogoViewModel'
import { Link } from 'react-router-dom'
import type { ProductKind } from '@/models/types'
import { num } from '@/utils/format'

export default function CatalogoView() {
  const vm = useCatalogoViewModel()
  return (
    <div className="page">
      <div className="head">
        <div><h1>Tu catálogo</h1><p className="muted">Estos son los únicos precios que usa la cotización. Si cambias uno, las cotizaciones nuevas lo usan solas.</p></div>
      </div>
      {vm.error && <p className="error" role="alert">{vm.error}</p>}

      <section className="stack">
        <label className="field">Buscar producto
          <input className="input" type="search" placeholder="Ej. banner" value={vm.query} onChange={(e) => vm.setQuery(e.target.value)} />
        </label>
        <div className="scroll-x">
          <table className="t">
            <thead><tr><th>Producto</th><th>Tipo</th><th>Unidad</th><th className="r">Precio (Bs)</th><th><span className="sr">Quitar</span></th></tr></thead>
            <tbody>
              {vm.filtered.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.name}</b></td>
                  <td>{p.kind === 'material' ? 'Producto' : 'Servicio'}</td>
                  <td>{p.unit}</td>
                  <td className="r">
                    <input className="input num" aria-label={`Precio de ${p.name}`} inputMode="decimal" key={`${p.id}-${p.price}`} defaultValue={num(p.price)} onBlur={(e) => vm.changePrice(p.id, e.target.value)} />
                  </td>
                  <td><button className="x" type="button" aria-label={`Quitar ${p.name}`} onClick={() => vm.remove(p.id)}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">¿Tienes muchos? Súbelos con una foto, PDF o audio desde <Link to="/negocio">Negocio</Link>.</p>
      </section>

      <form className="card" onSubmit={(e) => { e.preventDefault(); vm.add() }}>
        <h2>Agregar producto</h2>
        <div className="form-grid">
          <label className="field">Nombre<input className="input" type="text" value={vm.form.name} onChange={(e) => vm.setForm({ ...vm.form, name: e.target.value })} /></label>
          <label className="field">Tipo
            <select className="input" value={vm.form.kind} onChange={(e) => vm.setForm({ ...vm.form, kind: e.target.value as ProductKind })}>
              <option value="material">Producto</option><option value="servicio">Servicio</option>
            </select>
          </label>
          <label className="field">Unidad
            <input className="input" list="unidades" required value={vm.form.unit} onChange={(e) => vm.setForm({ ...vm.form, unit: e.target.value })} />
            <datalist id="unidades">{unitOptions.map((u) => <option key={u} value={u} />)}</datalist>
          </label>
          <label className="field">Precio (Bs)<input className="input" type="text" inputMode="decimal" value={vm.form.price} onChange={(e) => vm.setForm({ ...vm.form, price: e.target.value })} /></label>
        </div>
        {vm.formError && <p className="error" role="alert">{vm.formError}</p>}
        <button className="btn sm" type="submit" style={{ alignSelf: 'flex-start' }}>Agregar al catálogo</button>
      </form>
    </div>
  )
}
