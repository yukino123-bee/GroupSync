import { useEffect, useState } from 'react'
import api from '../api/client'
import { errorText } from './errorText'

// { data, error } for a GET; data stays null while loading
export function useFetch(url, params) {
  const [state, setState] = useState({ data: null, error: '' })
  const key = JSON.stringify(params || {})
  useEffect(() => {
    api.get(url, { params: JSON.parse(key) }).then(
      (r) => setState({ data: r.data, error: '' }),
      (err) => setState({ data: null, error: errorText(err) }),
    )
  }, [url, key])
  return state
}
