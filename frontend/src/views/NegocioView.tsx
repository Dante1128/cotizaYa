import { Link } from 'react-router-dom'
import { useNegocioViewModel } from '@/viewmodels/useNegocioViewModel'
import type { ProductKind } from '@/models/types'

export default function NegocioView() {
  const vm = useNegocioViewModel()
  const b = vm.business
  const whole = (v: string) => Math.max(0, parseInt(v, 10) || 0)
  return (
    <div className="page">
      <div className="head">
        <div>
          <h1>{b && !b.configured ? 'Configura tu negocio' : 'Tu negocio'}</h1>
          <p className="muted">Cuéntalo como te sea más fácil. La IA llena lo demás y tú solo corriges.</p>
        </div>
      </div>
      {vm.error && <p className="error" role="alert">{vm.error}</p>}

      <section className="card">
        <h2>1. Cuenta qué vendes y tus precios</h2>
        <label className="field">Escríbelo o pega tu lista
          <textarea className="input area" rows={4} value={vm.text} onChange={(e) => vm.setText(e.target.value)}
            placeholder="Ej. Hago banners a 45 Bs el m², tarjetas a 80 Bs el ciento y cobro 50 Bs por el diseño." />
        </label>
        <div className="row">
          <label className="btn ghost sm filebtn">Subir foto o PDF de precios
            <input className="sr" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => { vm.addFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
          </label>
          <button className="btn ghost sm" type="button" onClick={vm.toggleRecording}>{vm.recording ? 'Detener grabación' : 'Contarlo por audio'}</button>
        </div>
        {vm.files.length > 0 && (
          <ul className="files">
            {vm.files.map((f, i) => (
              <li key={i}>{f.name}<button className="x" type="button" aria-label={`Quitar ${f.name}`} onClick={() => vm.removeFile(i)}>×</button></li>
            ))}
          </ul>
        )}
        <button className="btn" type="button" disabled={vm.reading || vm.recording || (!vm.text.trim() && !vm.files.length)} onClick={vm.read}>
          {vm.reading ? 'Leyendo…' : 'Llenar con IA'}
        </button>
      </section>

      {b && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); vm.save() }}>
          {vm.rows.length > 0 && (
            <section className="card">
              <h2>2. Revisa los precios</h2>
              {vm.missing > 0 && <p className="notice">Falta el precio de {vm.missing}. Los que dejes vacíos no se guardan.</p>}
              <div className="scroll-x">
                <table className="t">
                  <thead><tr><th>Producto o servicio</th><th>Tipo</th><th>Unidad</th><th className="r">Precio (Bs)</th><th><span className="sr">Quitar</span></th></tr></thead>
                  <tbody>
                    {vm.rows.map((r) => (
                      <tr key={r.key} className={r.price ? '' : 'hl'}>
                        <td><input className="input" aria-label="Nombre" required value={r.name} onChange={(e) => vm.patchRow(r.key, { name: e.target.value })} /></td>
                        <td>
                          <select className="input" aria-label={`Tipo de ${r.name}`} value={r.kind} onChange={(e) => vm.patchRow(r.key, { kind: e.target.value as ProductKind })}>
                            <option value="material">Producto</option><option value="servicio">Servicio</option>
                          </select>
                        </td>
                        <td><input className="input" aria-label={`Unidad de ${r.name}`} required value={r.unit} onChange={(e) => vm.patchRow(r.key, { unit: e.target.value })} /></td>
                        <td className="r"><input className="input num" aria-label={`Precio de ${r.name}`} inputMode="decimal" placeholder="¿Precio?" value={r.price} onChange={(e) => vm.patchRow(r.key, { price: e.target.value })} /></td>
                        <td><button className="x" type="button" aria-label={`Quitar ${r.name}`} onClick={() => vm.removeRow(r.key)}>×</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="card">
            <h2>{vm.rows.length > 0 ? '3. ' : ''}Datos del negocio</h2>
            <div className="form-grid">
              <label className="field">Nombre<input className="input" required value={b.name} onChange={(e) => vm.patch({ name: e.target.value })} /></label>
              <label className="field">Teléfono (opcional)<input className="input" type="tel" value={b.phone} onChange={(e) => vm.patch({ phone: e.target.value })} /></label>
            </div>
            <label className="field">Qué hace<input className="input" value={b.description} onChange={(e) => vm.patch({ description: e.target.value })} /></label>
            <label className="field">Qué debe preguntar el agente<input className="input" placeholder="Ej. medidas, material, cantidad, fecha de entrega" value={b.questions} onChange={(e) => vm.patch({ questions: e.target.value })} /></label>
            <details>
              <summary>Más opciones: anticipo, plazos y reglas</summary>
              <div className="stack" style={{ marginTop: 14 }}>
                <div className="form-grid">
                  <label className="field">Anticipo (%)<input className="input" type="number" min={0} max={100} value={b.depositPercent} onChange={(e) => vm.patch({ depositPercent: whole(e.target.value) })} /></label>
                  <label className="field">Días de entrega<input className="input" type="number" min={1} max={365} value={b.deliveryDays} onChange={(e) => vm.patch({ deliveryDays: whole(e.target.value) })} /></label>
                  <label className="field">Días de validez<input className="input" type="number" min={1} max={365} value={b.validDays} onChange={(e) => vm.patch({ validDays: whole(e.target.value) })} /></label>
                </div>
                <label className="field">Reglas para cotizar<textarea className="input area" rows={3} placeholder="Ej. Se cobra mínimo 1 m². La instalación va aparte." value={b.rules} onChange={(e) => vm.patch({ rules: e.target.value })} /></label>
              </div>
            </details>
            <label className="check"><input type="checkbox" checked={b.agentEnabled} onChange={(e) => vm.patch({ agentEnabled: e.target.checked })} />El agente responde solo por WhatsApp</label>
            {vm.saved && <p className="banner" role="status">Guardado. Puedes ver tus precios en el <Link to="/catalogo">catálogo</Link>.</p>}
            <button className="btn" type="submit" disabled={vm.saving}>{vm.saving ? 'Guardando…' : 'Guardar'}</button>
          </section>
        </form>
      )}
    </div>
  )
}
