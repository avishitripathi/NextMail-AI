const Alert = ({ children }) =>
    children ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {children}
        </div>
    ) : null;

export default Alert;
