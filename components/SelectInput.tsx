
import React from 'react';
import { SelectOption } from '../types';

interface SelectInputProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: SelectOption[];
  className?: string;
}

const SelectInput: React.FC<SelectInputProps> = ({ id, name, label, value, onChange, options, className }) => {
  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <label htmlFor={id} className="font-medium text-base-content">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full bg-base-200 border-2 border-base-content rounded-[0.5rem_0.2rem] py-2 px-3 text-base-content focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-colors duration-300 appearance-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-base-200 text-base-content font-sans">
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SelectInput;
