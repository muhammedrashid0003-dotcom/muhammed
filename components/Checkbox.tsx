import React from 'react';

interface CheckboxProps {
  id: string;
  name: string;
  label: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const Checkbox: React.FC<CheckboxProps> = ({ id, name, label, checked, onChange }) => {
  return (
    <div className="flex items-center gap-3">
      <input
        type="checkbox"
        id={id}
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-5 w-5 rounded-[0.2rem] border-2 border-base-content/70 text-brand-primary bg-base-200 focus:ring-brand-primary focus:ring-offset-base-100"
      />
      <label htmlFor={id} className="font-medium text-base-content cursor-pointer">
        {label}
      </label>
    </div>
  );
};

export default Checkbox;