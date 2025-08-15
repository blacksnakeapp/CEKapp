import React from 'react';
import { User, UserStatus } from '../types';
import { GoogleIcon } from './icons';

interface AdminDashboardProps {
  users: User[];
  currentUser: User | null;
  onUpdateUser: (updatedUser: User) => void;
  onSuspendUser: (userToSuspend: User) => void;
  onDeleteUser: (userToDelete: User) => void;
  onReactivateUser: (userToReactivate: User) => void;
  onMakeAdmin: (userToPromote: User) => void; // <-- Prop baru
  onSignOut: () => void;
}

const statusMap: Record<UserStatus, { title: string; color: string }> = {
  pending_approval: { title: 'Menunggu Persetujuan', color: 'bg-yellow-100 text-yellow-800' },
  trial: { title: 'Uji Coba Aktif', color: 'bg-blue-100 text-blue-800' },
  member: { title: 'Anggota Aktif', color: 'bg-green-100 text-green-800' },
  suspended: { title: 'Ditangguhkan', color: 'bg-red-100 text-red-800' },
  admin: { title: 'Admin', color: 'bg-indigo-100 text-indigo-800' },
};

interface UserCardProps {
    user: User;
    currentUser: User | null;
    onUpdateUser: (user: User) => void;
    onSuspendUser: (user: User) => void;
    onDeleteUser: (user: User) => void;
    onReactivateUser: (user: User) => void;
    onMakeAdmin: (user: User) => void; // <-- Prop baru
}

const UserCard: React.FC<UserCardProps> = ({ user, currentUser, onUpdateUser, onSuspendUser, onDeleteUser, onReactivateUser, onMakeAdmin }) => {
    
    const handleSetStatus = (status: UserStatus) => {
        onUpdateUser({ ...user, status });
    };

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onUpdateUser({ ...user, nextBillingDate: e.target.value });
    };

    const isSelf = currentUser?.email === user.email;

    const formatDateForInput = (dateString: string | undefined | null) => {
        if (!dateString) return '';
        try {
            return new Date(dateString).toISOString().split('T')[0];
        } catch (e) {
            return '';
        }
    };

    return (
        <div className="bg-white p-4 rounded-lg shadow-sm ring-1 ring-slate-200 flex flex-col justify-between">
            <div className="space-y-3">
                <div>
                    <h4 className="font-bold text-slate-800 truncate">{user.name}</h4>
                    <p className="text-sm text-slate-500 truncate">{user.email}</p>
                    <p className="text-xs text-slate-400">
                        Mendaftar: {new Date(user.registeredAt).toLocaleDateString('id-ID')}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusMap[user.status]?.color || 'bg-gray-100 text-gray-800'}`}>
                        {statusMap[user.status]?.title || user.status}
                    </span>
                </div>
                
                {(user.status === 'member' || user.status === 'trial') && (
                    <div>
                        <label className="text-xs font-medium text-slate-600">
                            {user.status === 'trial' ? 'Uji Coba Berakhir:' : 'Tgl Tagihan Berikutnya:'}
                        </label>
                        <input 
                            type="date"
                            value={formatDateForInput(user.nextBillingDate)}
                            onChange={handleDateChange}
                            className="mt-1 block w-full text-sm border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                )}
            </div>
            
            <div className="flex flex-col gap-2 pt-3 mt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                    {user.status === 'pending_approval' && (
                        <button onClick={() => handleSetStatus('trial')} className="flex-1 text-xs font-semibold bg-blue-500 text-white px-3 py-1 rounded-md hover:bg-blue-600">Setujui Uji Coba</button>
                    )}
                    {user.status === 'trial' && (
                        <button onClick={() => handleSetStatus('member')} className="flex-1 text-xs font-semibold bg-green-500 text-white px-3 py-1 rounded-md hover:bg-green-600">Jadikan Anggota</button>
                    )}
                    {user.status === 'suspended' && (
                        <button onClick={() => onReactivateUser(user)} className="flex-1 text-xs font-semibold bg-gray-500 text-white px-3 py-1 rounded-md hover:bg-gray-600">Aktifkan Kembali</button>
                    )}
                </div>

                {/* --- PERUBAHAN DI SINI: Tombol Jadikan Admin --- */}
                {!isSelf && user.status !== 'admin' && (
                    <button 
                        onClick={() => onMakeAdmin(user)}
                        className="w-full mt-2 text-xs font-semibold bg-indigo-500 text-white px-3 py-1 rounded-md hover:bg-indigo-600"
                    >
                        Jadikan Admin
                    </button>
                )}
                
                {!isSelf && (
                    <div className="mt-2 pt-2 border-t border-dashed border-red-200">
                        <div className="flex flex-wrap gap-2">
                            {user.status !== 'suspended' && (
                                <button 
                                    onClick={() => onSuspendUser(user)}
                                    className="flex-1 text-xs font-semibold bg-orange-500 text-white px-3 py-1 rounded-md hover:bg-orange-600"
                                >
                                    Tangguhkan
                                </button>
                            )}
                            <button 
                                onClick={() => onDeleteUser(user)}
                                className="flex-1 text-xs font-semibold bg-red-600 text-white px-3 py-1 rounded-md hover:bg-red-700"
                            >
                                Hapus
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ users, currentUser, onUpdateUser, onSuspendUser, onDeleteUser, onReactivateUser, onMakeAdmin, onSignOut }) => {
  const filteredUsers = (status: UserStatus) => users.filter(u => u.status === status);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
        <header className="bg-white shadow-sm sticky top-0 z-10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
                <h1 className="text-2xl font-bold text-slate-800">Dasbor Admin</h1>
                <button
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
                >
                    <GoogleIcon className="h-4 w-4" /> Keluar
                </button>
            </div>
        </header>

        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {Object.keys(statusMap).map(statusKey => {
                    const status = statusKey as UserStatus;
                    const userList = filteredUsers(status);
                    return (
                        <div key={status} className="bg-slate-100 p-4 rounded-lg">
                            <h2 className="text-lg font-bold text-slate-700 mb-4">{statusMap[status]?.title || status} ({userList.length})</h2>
                            <div className="space-y-4">
                                {userList.length > 0 ? (
                                    userList.map(user => (
                                        <UserCard 
                                            key={user.uid} 
                                            user={user} 
                                            currentUser={currentUser}
                                            onUpdateUser={onUpdateUser}
                                            onSuspendUser={onSuspendUser}
                                            onDeleteUser={onDeleteUser}
                                            onReactivateUser={onReactivateUser}
                                            onMakeAdmin={onMakeAdmin} // <-- Prop baru diteruskan
                                        />
                                    ))
                                ) : (
                                    <p className="text-sm text-slate-500 italic">Tidak ada pengguna dalam status ini.</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </main>
        <footer className="text-center mt-8 pb-8 text-sm text-slate-400">
            <p>Pengembang BSAS</p>
        </footer>
    </div>
  );
};