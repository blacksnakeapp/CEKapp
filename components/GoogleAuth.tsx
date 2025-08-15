import React from 'react';
import { GoogleIcon } from './icons';

declare const google: any;

interface GoogleAuthProps {
    tokenClient: any;
    gapiToken: any;
    setGapiToken: (token: any) => void;
    googleProfile: any;
    setGoogleProfile: (profile: any) => void;
    onSignOut: () => void;
}

export const GoogleAuth: React.FC<GoogleAuthProps> = ({ tokenClient, gapiToken, googleProfile, onSignOut }) => {
    
    const handleSignIn = () => {
        if (tokenClient) {
            tokenClient.requestAccessToken({ prompt: '' });
        } else {
            alert('Google Client tidak terinisialisasi. Coba muat ulang halaman.');
        }
    };

    if (gapiToken && googleProfile) {
        return (
            <div className="text-right text-sm">
                <p className="font-semibold text-slate-700 truncate" title={googleProfile.email}>
                    {googleProfile.name}
                </p>
                <button
                    onClick={onSignOut}
                    className="text-indigo-600 hover:text-indigo-800 font-medium"
                >
                    Keluar
                </button>
            </div>
        );
    }

    return (
        <button
            onClick={handleSignIn}
            className="inline-flex w-full justify-center items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 transition-colors"
        >
            <GoogleIcon className="h-5 w-5" />
            Masuk
        </button>
    );
};
