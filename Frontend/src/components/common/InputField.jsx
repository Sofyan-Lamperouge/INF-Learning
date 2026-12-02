export default function InputField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  error = '',
  autoComplete,
  autoFocus = false,
  maxLength,
  inputMode,
}) {
  return (
    <div className="input-field">

      <label htmlFor={name}>
        {label}
      </label>


      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        maxLength={maxLength}
        inputMode={inputMode}
        className={
          error
            ? 'input-error'
            : ''
        }
      />

    </div>
  );
}
