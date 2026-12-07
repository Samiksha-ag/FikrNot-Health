import { useState } from 'react';
import FormField from './FormField';
import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// Password input with a show/hide (eye) button
export default function PasswordField(props) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          aria-pressed={visible}
          className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} className="h-5 w-5" />
        </button>
      }
    />
  );
}
