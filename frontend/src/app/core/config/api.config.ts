export const API_ORIGIN = 'http://localhost:3000';
export const API_URL = `${API_ORIGIN}/api`;

/** The API returns uploaded files as relative paths (/uploads/...). */
export const fileUrl = (path: string): string => `${API_ORIGIN}${path}`;
