import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAsync } from './useAsync'
import { login } from './useSession'

export function useLoginViewModel() {
  const navigate = useNavigate()
  const { loading, error, run } = useAsync()
  const [identity, setIdentity] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)

  async function submit() {
    const ok = await run(() => login(identity, password).then(() => true))
    if (ok) navigate('/pedidos')
  }

  return { identity, setIdentity, password, setPassword, remember, setRemember, loading, error, submit }
}
