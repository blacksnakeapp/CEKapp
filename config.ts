// This file centralizes all environment variables for the application.
// In a Vercel deployment, these values should be set in the Project Settings.
// The `VITE_` prefix is a convention used by the Vite build tool to expose variables to the client-side code.
// Variables are accessed via import.meta.env in Vite, not process.env.

// --- Google Cloud & APIs Configuration ---
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
export const MASTER_SPREADSHEET_ID = import.meta.env.VITE_MASTER_SPREADSHEET_ID;

// --- Application Configuration ---
export const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'admin@example.com';

// --- Firebase Configuration ---
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// --- Validation ---
if (!GOOGLE_CLIENT_ID || !MASTER_SPREADSHEET_ID || !ADMIN_EMAIL || !FIREBASE_CONFIG.apiKey) {
    console.error("One or more critical environment variables are not set. Please check your .env file or Vercel project settings.");
    // In a real app, you might want to show a more user-friendly error page.
}
