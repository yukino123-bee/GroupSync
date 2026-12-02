import { useState } from 'react'
import Field from './Field'
import { EyeIcon, LockIcon } from './icons'

export default function PasswordField({ label, ...props }) {
  const [show, setShow] = useState(false)
  return (
    <Field
      label={label}
      icon={<LockIcon />}
      type={show ? 'text' : 'password'}
      right={
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="rounded-lg p-1.5 text-teal-700 hover:bg-teal-50">
          <EyeIcon off={show} />
        </button>
      }
      {...props}
    />
  )
}
