// API utility - uses relative paths in development (Vite proxy) or full URL in production
// This makes requests same-origin in development, so cookies work properly
export const getApiUrl = () => {
  if (import.meta.env.DEV) {
    return ''; 
  }
  return import.meta.env.VITE_API_URL || '';
};
