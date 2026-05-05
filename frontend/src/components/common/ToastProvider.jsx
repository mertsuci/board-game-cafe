import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ToastContext = createContext({ showToast: () => {} });

const toneClasses = {
  error: 'border-red-400/40 bg-red-500/15 text-red-50',
  success: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-50',
  info: 'border-sky-400/40 bg-sky-500/15 text-sky-50',
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'error') => {
    const toast = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      message,
      type,
    };
    setToasts((current) => [...current, toast]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
    }, 3600);
  };

  useEffect(() => {
    const handleToast = (event) => {
      const { message, type } = event.detail || {};
      if (message) {
        showToast(message, type || 'error');
      }
    };

    window.addEventListener('app-toast', handleToast);
    return () => window.removeEventListener('app-toast', handleToast);
  }, []);

  const value = useMemo(() => ({ showToast }), []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-5 top-5 z-[100] space-y-3">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto min-w-[280px] max-w-sm rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-xl ${toneClasses[toast.type] || toneClasses.error}`}
          >
            <p className="text-sm font-medium leading-6">{toast.message}</p>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
