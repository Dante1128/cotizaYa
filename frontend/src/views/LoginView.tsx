import { useLoginViewModel } from '@/viewmodels/useLoginViewModel'

const steps = ['Traes el chat', 'Revisas las partidas', 'Envías la cotización']

export default function LoginView() {
  const vm = useLoginViewModel()
  return (
    <div className="login">
      <section className="login-brand">
        <b className="logo">Cotiza Ya<span>.</span></b>
        <div className="login-mid">
          <h1>Del pedido por WhatsApp a la cotización aceptada.</h1>
          <p>Trae el chat del cliente, la IA propone las partidas con los precios de tu catálogo y tú envías el PDF.</p>
        </div>
        <ol className="login-steps">
          {steps.map((s, i) => <li key={s}><span>{i + 1}</span>{s}</li>)}
        </ol>
      </section>
      <section className="login-form-side">
        <form className="login-form" onSubmit={(e) => { e.preventDefault(); vm.submit() }}>
          <div>
            <h2>Inicia sesión</h2>
            <p className="muted">Entra a la cuenta de tu taller.</p>
          </div>
          <label className="field">Correo o celular
            <input className="input" type="text" autoComplete="username" placeholder="mario@carpinteria.bo" value={vm.identity} onChange={(e) => vm.setIdentity(e.target.value)} />
          </label>
          <label className="field">Contraseña
            <input className="input" type="password" autoComplete="current-password" placeholder="Tu contraseña" value={vm.password} onChange={(e) => vm.setPassword(e.target.value)} />
          </label>
          <div className="row between">
            <label className="check"><input type="checkbox" checked={vm.remember} onChange={(e) => vm.setRemember(e.target.checked)} />Recordarme</label>
            <a href="#" onClick={(e) => e.preventDefault()}>¿Olvidaste tu contraseña?</a>
          </div>
          {vm.error && <p className="error" role="alert">{vm.error}</p>}
          <button className="btn block" type="submit" disabled={vm.loading}>{vm.loading ? 'Entrando…' : 'Entrar'}</button>
          <div className="or"><span />¿Primera vez?<span /></div>
          <button className="btn ghost block" type="button">Crear la cuenta de mi taller</button>
        </form>
      </section>
    </div>
  )
}
