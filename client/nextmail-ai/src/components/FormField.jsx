import { useId } from 'react';

const FormField = ({ label, error, ...inputProps }) => {
    const id = useId();

    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-gray-700">
                {label}
            </label>
            <input
                id={id}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`input mt-1 ${error ? 'border-red-500' : 'border-gray-300'}`}
                {...inputProps}
            />
            {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
};

export default FormField;
