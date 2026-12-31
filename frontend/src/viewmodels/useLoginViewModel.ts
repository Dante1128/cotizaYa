import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync } from './useAsync'
import { login } from './useSession'

export function useLoginViewModel() {
  const navigate = useNavigate()
  const { loading, error, run } = useAsync()
  const [identity, setIdentity] = useState('')
  const [password, setPassword] = useState('')

  async function submit() {
    const business = await run(() => login(identity, password).then(() => services.business.get()))
    if (business) navigate(business.configured ? '/pedidos' : '/negocio')
  }

  return { identity, setIdentity, password, setPassword, loading, error, submit }
}
