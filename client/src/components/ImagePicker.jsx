import { useEffect, useRef, useState } from 'react';
import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';
import { IMAGE_TYPES, MAX_FILE_MB } from '../constants/doctor';

// One preview thumbnail. Creates a temporary browser URL for the file and frees it on unmount.
function Thumb({ file, onRemove, removeLabel }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="group relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 shadow hover:text-red-600 dark:hover:text-red-400"
      >
        <Icon name="x" className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * files:    File[] currently chosen
 * onChange: called with the new File[]
 * max:      how many files are allowed
 * capture:  'user' (front camera, selfie) or 'environment' (back camera). On phones this
 *           opens the camera directly, so the photo is taken live instead of picked from old ones.
 */
export default function ImagePicker({ id, label, hint, error, files, onChange, max = 1, capture }) {
  const { t } = useLanguage();
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');

  const handleSelect = (event) => {
    const chosen = Array.from(event.target.files || []);
    event.target.value = ''; // allows picking the same file again after removing it

    const bad = chosen.find((file) => !IMAGE_TYPES.includes(file.type));
    if (bad) return setLocalError(t('picker.wrongType'));
    const tooBig = chosen.find((file) => file.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) return setLocalError(t('picker.tooBig', { mb: MAX_FILE_MB }));

    setLocalError('');
    onChange([...files, ...chosen].slice(-max)); // keep only the newest `max` files
  };

  const remove = (index) => onChange(files.filter((_, i) => i !== index));
  const shownError = localError || error;
  const canAddMore = files.length < max;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
        {max > 1 && (
          <span className="text-xs text-slate-400">
            {files.length}/{max}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {files.map((file, index) => (
          <Thumb
            key={`${file.name}-${file.lastModified}-${index}`}
            file={file}
            onRemove={() => remove(index)}
            removeLabel={t('picker.remove')}
          />
        ))}

        {canAddMore && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={`flex h-24 w-24 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-xs font-semibold transition ${
              shownError
                ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-400'
            }`}
          >
            <Icon name={capture ? 'camera' : 'upload'} className="h-6 w-6" />
            {capture ? t('picker.takePhoto') : t('picker.choose')}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        capture={capture}
        multiple={max > 1}
        onChange={handleSelect}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      {hint && !shownError && <p className="text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
      {shownError && <p className="text-sm font-medium text-red-600 dark:text-red-400">{shownError}</p>}
    </div>
  );
}
