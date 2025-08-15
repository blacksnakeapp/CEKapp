import React, { useState, useMemo } from 'react';
import { CheckSession, User } from '../types';
import { GoogleIcon, ChevronDownIcon } from './icons'; // Pastikan Anda punya ikon ChevronDown

interface DashboardProps {
  checks: CheckSession[];
  currentUser: User | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  appMode: 'trial' | 'member';
  onSignOut: () => void;
  authProps: any;
}

// --- Helper Icon (Tambahkan ini jika belum ada di file icons.tsx Anda) ---
// Jika sudah ada, Anda bisa menghapus bagian ini.
const ChevronDownIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
  </svg>
);


// --- Komponen-komponen UI (Tidak banyak berubah) ---

const TrialBanner: React.FC<{ expiryDate: string | null | undefined }> = ({ expiryDate }) => {
    if (!expiryDate) return null;
    const endDate = new Date(expiryDate);
    const now = new Date();
    endDate.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    let message = '', bgColor = 'bg-blue-100', textColor = 'text-blue-800';
    if (diffDays > 1) message = `Masa uji coba Anda akan berakhir dalam ${diffDays} hari.`;
    else if (diffDays === 1) { message = 'Masa uji coba Anda berakhir besok.'; bgColor = 'bg-yellow-100'; textColor = 'text-yellow-800'; }
    else if (diffDays === 0) { message = 'Masa uji coba Anda berakhir hari ini.'; bgColor = 'bg-yellow-100'; textColor = 'text-yellow-800'; }
    else { message = 'Masa uji coba Anda telah berakhir. Hubungi admin untuk menjadi anggota.'; bgColor = 'bg-red-100'; textColor = 'text-red-800'; }
    return <div className={`text-center p-2 text-sm font-medium ${bgColor} ${textColor}`}>{message}</div>;
};

// --- KOMPONEN BARU UNTUK MENAMPILKAN RIWAYAT PER TOKO ---

const StoreHistoryCard: React.FC<{
  storeName: string;
  sessions: CheckSession[];
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ storeName, sessions, onSelect, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Mengurutkan sesi dari yang terbaru ke terlama
  const sortedSessions = useMemo(() => 
    sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [sessions]
  );

  const latestCheckDate = sortedSessions.length > 0 ? new Date(sortedSessions[0].createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';

  return (
    <div className="bg-white rounded-lg shadow-sm ring-1 ring-slate-200">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex justify-between items-center text-left hover:bg-slate-50 rounded-t-lg"
      >
        <div>
          <p className="font-semibold text-slate-800">{storeName}</p>
          <p className="text-sm text-slate-500">
            Total {sessions.length} kali pengecekan. Terakhir pada: {latestCheckDate}
          </p>
        </div>
        <ChevronDownIcon className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="border-t border-slate-200">
          <ul className="divide-y divide-slate-200">
            {sortedSessions.map(session => (
              <li key={session.id} className="px-4 py-3 flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm text-slate-700">Pengecekan pada:</p>
                  <p className="text-sm text-slate-600">{new Date(session.createdAt).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onSelect(session.id)}
                    className="text-xs font-semibold bg-indigo-500 text-white px-3 py-1 rounded-md hover:bg-indigo-600"
                  >
                    Lihat
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(session.id); }}
                    className="text-xs font-semibold bg-red-100 text-red-700 px-3 py-1 rounded-md hover:bg-red-200"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};


// --- Komponen Utama Dashboard (Logika diubah di sini) ---

export const Dashboard: React.FC<DashboardProps> = ({ checks, currentUser, onSelect, onNew, onDelete, appMode, onSignOut }) => {

  // --- LOGIKA BARU: Mengelompokkan sesi pengecekan berdasarkan nama toko ---
  const groupedChecks = useMemo(() => {
    return checks.reduce((acc, check) => {
      const storeName = check.storeInfo?.storeName || 'Tidak ada informasi toko';
      if (!acc[storeName]) {
        acc[storeName] = [];
      }
      acc[storeName].push(check);
      return acc;
    }, {} as Record<string, CheckSession[]>);
  }, [checks]);

  const storeNames = Object.keys(groupedChecks);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
        {appMode === 'trial' && <TrialBanner expiryDate={currentUser?.nextBillingDate} />}
        
        <header className="bg-white shadow-sm sticky top-0 z-10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Dasbor Pengguna</h1>
                    <span className={`mt-1 inline-block px-2 py-0.5 text-xs font-medium rounded-full ${appMode === 'trial' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                        Mode: {appMode === 'trial' ? 'Uji Coba' : 'Anggota'}
                    </span>
                </div>
                <button
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
                >
                    <GoogleIcon className="h-4 w-4" /> Keluar
                </button>
            </div>
        </header>

        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex justify-end mb-6">
                <button
                    onClick={onNew}
                    className="text-sm font-semibold bg-indigo-600 text-white px-4 py-2 rounded-md shadow-sm hover:bg-indigo-700"
                >
                    + Buat Sesi Cek Baru
                </button>
            </div>

            <div className="p-0 sm:p-6 sm:bg-white sm:rounded-lg sm:shadow-sm sm:ring-1 sm:ring-slate-200">
                <h2 className="text-lg font-bold text-slate-700 mb-4 px-4 sm:px-0">Riwayat Sesi Cek per Toko</h2>
                <div className="space-y-4">
                    {checks.length > 0 ? (
                        storeNames.map(storeName => (
                            <StoreHistoryCard 
                              key={storeName}
                              storeName={storeName} 
                              sessions={groupedChecks[storeName]} 
                              onSelect={onSelect} 
                              onDelete={onDelete} 
                            />
                        ))
                    ) : (
                        <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-lg bg-white">
                            <p className="text-slate-500">Anda belum memiliki sesi cek.</p>
                            <p className="text-sm text-slate-400 mt-1">Klik tombol di atas untuk memulai.</p>
                        </div>
                    )}
                </div>
            </div>
        </main>
         <footer className="text-center mt-8 pb-8 text-sm text-slate-400">
            <p>Pengembang BSAS</p>
        </footer>
    </div>
  );
};