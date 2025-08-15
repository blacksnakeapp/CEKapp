import React from 'react';
import { GoogleIcon } from './icons';

// Komponen Ikon Email (SVG)
const EmailIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

// Komponen Ikon WhatsApp (SVG)
const WhatsAppIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M19.05 4.94A10 10 0 0 0 12 2C6.48 2 2 6.48 2 12c0 1.67.41 3.24 1.18 4.65l-1.32 4.85 4.99-1.31A10 10 0 0 0 12 22c5.52 0 10-4.48 10-10 0-2.76-1.12-5.26-2.95-7.06zM12 20.18c-1.5 0-2.92-.38-4.19-1.07l-.3-.18-3.12.82.83-3.04-.2-.32A8.1 8.1 0 0 1 3.88 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8.18zm4.49-5.73c-.26-.13-1.52-.75-1.76-.83s-.42-.13-.6.13c-.18.26-.66.83-.81 1s-.29.18-.54.05c-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.25-1.5-1.4-1.76s-.05-.42.08-.54c.12-.12.26-.29.39-.44s.18-.26.26-.42c.08-.18.04-.34-.02-.47s-.6-.72-.82-.98c-.22-.26-.45-.22-.6-.22h-.54c-.18 0-.47.08-.72.34s-.98.96-.98 2.34c0 1.38 1 2.71 1.13 2.91s1.98 3.01 4.8 4.25c.71.3 1.25.48 1.68.61.68.21 1.29.18 1.78.11.54-.08 1.52-.62 1.73-1.22s.21-1.11.15-1.22c-.06-.11-.22-.18-.47-.31z"/>
    </svg>
);

interface LandingPageProps {
  onLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full text-center">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-slate-800">Cek Warung App</h1>
          <p className="mt-2 text-slate-600">
            Platform manajemen inventaris dan harga dengan kontrol admin terpusat untuk bisnis Anda.
          </p>
        </header>

        <main className="bg-white p-8 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold text-slate-800">Selamat Datang!</h2>
          <p className="mt-2 text-sm text-slate-500 mb-6">
            Masuk atau daftar untuk memulai.
          </p>
          
          <button
            onClick={onLogin}
            className="w-full inline-flex items-center justify-center gap-3 rounded-md bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 transition-colors"
          >
            <GoogleIcon className="h-5 w-5" />
            <span>Daftar / Masuk dengan Google</span>
          </button>

          <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mt-6">
            <h3 className="font-semibold text-blue-800 mb-3">Butuh Bantuan atau Ingin Bertanya?</h3>
            <div className="flex justify-center gap-4">
              <a href="mailto:blacksnakeapp@gmail.com" className="bg-blue-600 text-white p-3 rounded-full hover:bg-blue-700 transition-colors" aria-label="Email">
                <EmailIcon className="h-5 w-5" />
              </a>
              <a href="https://wa.me/6285773080443" target="_blank" rel="noopener noreferrer" className="bg-green-500 text-white p-3 rounded-full hover:bg-green-600 transition-colors" aria-label="WhatsApp">
                <WhatsAppIcon className="h-5 w-5" />
              </a>
            </div>
          </div>
        </main>
        
        <footer className="mt-8 text-sm text-slate-400">
          <p>Pengembang BSAS</p>
        </footer>
      </div>
    </div>
  );
};
