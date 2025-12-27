import React from 'react';

interface TextInputProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: 'text' | 'textarea';
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
}

const TextInput: React.FC<TextInputProps> = ({ id, name, label, value, onChange, type = 'text', disabled = false, placeholder, rows = 3 }) => {
  const commonClasses = "w-full bg-base-200 border-2 border-base-content rounded-[0.5rem_0.2rem] py-2 px-3 text-base-content focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-colors duration-300 disabled:opacity-50 disabled:bg-base-300 disabled:cursor-not-allowed";

  return (
    <div className="flex flex-col gap-2 w-full">
      {label && <label htmlFor={id} className="font-medium text-base-content">
        {label}
      </label>}
      {type === 'textarea' ? (
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          rows={rows}
          className={commonClasses}
          disabled={disabled}
          placeholder={placeholder}
        />
      ) : (
        <input
          type="text"
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          className={commonClasses}
          disabled={disabled}
          placeholder={placeholder}
        />
      )}
    </div>
  );
};

export default TextInput;