import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { User, CheckSession } from './types';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { CheckDetailView } from './components/CheckDetailView';
import { AdminDashboard } from './components/AdminDashboard';
import { PendingApprovalPage } from './components/PendingApprovalPage';
import { SuspendedPage } from './components/SuspendedPage';
import { GOOGLE_CLIENT_ID, ADMIN_EMAIL } from './config';
import * as fb from './services/firebaseService';

// Custom hook useSessionStorage tidak perlu diubah
const useSessionStorage = <T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
    const [storedValue, setStoredValue] = useState<T>(() => {
        try {
            const item = window.sessionStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) { console.error(error); return initialValue; }
    });

    const setValue: React.Dispatch<React.SetStateAction<T>> = useCallback((value) => {
        try {
            setStoredValue(prevValue => {
                const valueToStore = value instanceof Function ? value(prevValue) : value;
                window.sessionStorage.setItem(key, JSON.stringify(valueToStore));
                return valueToStore;
            });
        } catch (error) { console.error(error); }
    }, [key]);

    return [storedValue, setValue];
};

const App: React.FC = () => {
    // --- STATE MANAGEMENT ---
    type View = 'landing' | 'admin_dashboard' | 'app' | 'pending_approval' | 'suspended' | 'loading';
    const [view, setView] = useState<View>('loading');
    const [users, setUsers] = useState<User[]>([]);
    const [currentUser, setCurrentUser] = useSessionStorage<User | null>('cekWarungCurrentUser_v3', null);
    const [allChecks, setAllChecks] = useState<CheckSession[]>([]);
    const [activeCheckId, setActiveCheckId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const handleSignOut = useCallback(() => {
        fb.signOut();
        window.sessionStorage.clear();
        setCurrentUser(null);
        setView('landing');
    }, [setCurrentUser]);

    // --- EFFECT UTAMA: Mengelola Sesi dan Routing ---
    useEffect(() => {
        const unsubscribe = fb.onAuthStateChanged(async (firebaseUser) => {
            // Jika tidak ada user yang login di Firebase Auth
            if (!firebaseUser) {
                setIsLoading(false);
                setView('landing');
                return;
            }

            setIsLoading(true);
            const { uid, email, displayName } = firebaseUser;

            try {
                // Langkah 1: Selalu coba ambil data user dari database
                let userDoc = await fb.getUser(uid);

                // Langkah 2: Jika dokumen user tidak ada (pendaftaran pertama kali)
                if (!userDoc) {
                    // Cek apakah email ter-blacklist
                    const isBlacklisted = await fb.isEmailBlacklisted(email);
                    if (isBlacklisted) {
                        setView('suspended');
                        return; // Hentikan proses
                    }
                    
                    // Buat dokumen user baru
                    const newUser: User = {
                        uid, email, name: displayName || 'Pengguna Baru',
                        // Jadikan admin utama jika email cocok, jika tidak, pending
                        status: email === ADMIN_EMAIL ? 'admin' : 'pending_approval',
                        registeredAt: new Date().toISOString(),
                    };
                    await fb.setUser(newUser);
                    userDoc = newUser; // Gunakan data yang baru dibuat
                }
                
                // Langkah 3: Tentukan view berdasarkan status user
                setCurrentUser(userDoc);
                switch (userDoc.status) {
                    case 'admin':
                        const allUsers = await fb.getUsers(); // Hanya admin yang mengambil semua user
                        setUsers(allUsers);
                        setView('admin_dashboard');
                        break;
                    case 'suspended':
                        setView('suspended');
                        break;
                    case 'pending_approval':
                        setView('pending_approval');
                        break;
                    default: // 'member' atau 'trial'
                        const checks = await fb.getChecks(uid);
                        setAllChecks(checks);
                        setView('app');
                        break;
                }
            } catch (err) {
                console.error("Error saat memproses data pengguna:", err);
                handleSignOut(); // Jika ada error, sign out untuk keamanan
            } finally {
                setIsLoading(false);
            }
        });

        return () => unsubscribe(); // Unsubscribe saat komponen di-unmount
    }, [ADMIN_EMAIL, handleSignOut, setCurrentUser]);


    // --- HANDLERS (Tidak ada perubahan signifikan) ---
    const handleLogin = async () => {
        setIsLoading(true);
        try {
            await fb.signInWithGooglePopup();
        } catch (error: any) {
            if (error.code !== 'auth/popup-closed-by-user') console.error("Google Sign-In Error:", error);
            setIsLoading(false);
        }
    };
    
    const updateUserInDb = async (updatedUser: User) => {
        if (updatedUser.status === 'trial' && !updatedUser.nextBillingDate) {
            const trialEndDate = new Date();
            trialEndDate.setDate(trialEndDate.getDate() + 7);
            updatedUser.nextBillingDate = trialEndDate.toISOString();
        }
        await fb.setUser(updatedUser);
        setUsers(prevUsers => prevUsers.map(u => u.uid === updatedUser.uid ? updatedUser : u));
    };

    const handleMakeAdmin = async (userToPromote: User) => {
        if (!window.confirm(`Anda yakin ingin menjadikan ${userToPromote.name} sebagai admin?`)) return;
        try {
            await updateUserInDb({ ...userToPromote, status: 'admin' });
            alert(`${userToPromote.name} sekarang adalah admin.`);
        } catch (error) { console.error("Error making user admin:", error); }
    };
    
    const handleSuspendUser = async (userToSuspend: User) => {
        if (!window.confirm(`Anda yakin ingin menangguhkan ${userToSuspend.email}?`)) return;
        try {
            await fb.addEmailToBlacklist(userToSuspend.email);
            await updateUserInDb({ ...userToSuspend, status: 'suspended' });
        } catch (error) { console.error("Error suspending user:", error); }
    };

    const handleDeleteUser = async (userToDelete: User) => {
        const conf = window.prompt(`HAPUS PERMANEN ${userToDelete.name}? Ketik "HAPUS"`);
        if (conf === "HAPUS") {
            try {
                await fb.deleteUserAndAllData(userToDelete);
                setUsers(prevUsers => prevUsers.filter(u => u.uid !== userToDelete.uid));
            } catch (error) { console.error("Gagal menghapus pengguna:", error); }
        }
    };
    
    const handleReactivateUser = async (userToReactivate: User) => {
        if (!window.confirm(`Aktifkan kembali ${userToReactivate.email}?`)) return;
        try {
            await fb.removeEmailFromBlacklist(userToReactivate.email);
            await updateUserInDb({ ...userToReactivate, status: 'trial' });
        } catch (error) { console.error("Error reactivating user:", error); }
    };

    const handleStartNewCheck = async () => {
        if (!currentUser) return;
        const newCheck = await fb.addCheck(currentUser.uid, {
            createdAt: new Date().toISOString(), storeInfo: null, partnerInfo: null, inventory: [],
        });
        setAllChecks(prev => [newCheck, ...prev]);
        setActiveCheckId(newCheck.id);
    };
    
    const handleSelectCheck = (id: string) => setActiveCheckId(id);
    
    const handleDeleteCheck = async (id: string) => {
        if (!currentUser || !window.confirm("Yakin hapus?")) return;
        await fb.deleteCheck(currentUser.uid, id);
        setAllChecks(prev => prev.filter(c => c.id !== id));
    };
    
    const handleUpdateCheck = useCallback(async (updatedCheck: CheckSession) => {
        if (!currentUser) return;
        await fb.updateCheck(currentUser.uid, updatedCheck);
        setAllChecks(prev => prev.map(c => c.id === updatedCheck.id ? updatedCheck : c));
    }, [currentUser]);
    
    const handleGoToDashboard = () => setActiveCheckId(null);
    const activeCheck = useMemo(() => allChecks.find(c => c.id === activeCheckId), [allChecks, activeCheckId]);
    
    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center"><p>Memuat...</p></div>;
    }
    
    const authProps = { onSignOut: handleSignOut };

    switch (view) {
        case 'landing': return <LandingPage onLogin={handleLogin} />;
        case 'admin_dashboard': return <AdminDashboard users={users} currentUser={currentUser} onUpdateUser={updateUserInDb} onSuspendUser={handleSuspendUser} onDeleteUser={handleDeleteUser} onReactivateUser={handleReactivateUser} onMakeAdmin={handleMakeAdmin} {...authProps} />;
        case 'pending_approval': return <PendingApprovalPage user={currentUser} {...authProps} />;
        case 'suspended': return <SuspendedPage user={currentUser} {...authProps} />;
        case 'app':
            if (!currentUser) return <LandingPage onLogin={handleLogin} />;
            return activeCheck ? <CheckDetailView key={activeCheck.id} checkData={activeCheck} onUpdateCheck={handleUpdateCheck} onGoToDashboard={handleGoToDashboard} appMode={currentUser.status as 'trial' | 'member'} authProps={authProps} />
                               : <Dashboard checks={allChecks} currentUser={currentUser} onSelect={handleSelectCheck} onNew={handleStartNewCheck} onDelete={handleDeleteCheck} appMode={currentUser.status as 'trial' | 'member'} onSignOut={handleSignOut} authProps={authProps} />;
        default: return <LandingPage onLogin={handleLogin} />;
    }
};

export default App;