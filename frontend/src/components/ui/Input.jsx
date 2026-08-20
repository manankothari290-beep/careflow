import './Input.css';

export default function Input({
  label, error, helper, type = 'text', fullWidth = true,
  id, className = '', ...props
}) {
  const inputId = id || label?.toLowerCase().replace(/\s/g, '-');

  return (
    <div className={`input-group ${fullWidth ? 'input-group--full' : ''} ${className}`}>
      {label && <label htmlFor={inputId} className="input-group__label">{label}</label>}
      {type === 'textarea' ? (
        <textarea
          id={inputId}
          className={`input-group__input input-group__textarea ${error ? 'input-group__input--error' : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
      ) : (
        <input
          id={inputId}
          type={type}
          className={`input-group__input ${error ? 'input-group__input--error' : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
      )}
      {helper && !error && <p className="input-group__helper">{helper}</p>}
      {error && <p id={`${inputId}-error`} className="input-group__error" role="alert">{error}</p>}
    </div>
  );
}
