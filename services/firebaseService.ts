import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged as firebaseOnAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { FIREBASE_CONFIG } from '../config';
import { User, CheckSession } from './types';

// Initialize Firebase
const app = initializeApp(FIREBASE_CONFIG);
const db = getFirestore(app);
const auth = getAuth(app);

// --- Auth Management ---
export const signInWithGooglePopup = () => {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
};
export const onAuthStateChanged = (callback: (user: any) => void) => firebaseOnAuthStateChanged(auth, callback);
export const signOut = () => firebaseSignOut(auth);


// --- User Management ---
export const getUser = async (uid: string): Promise<User | null> => {
    if (!uid) return null;
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? userSnap.data() as User : null;
};

export const setUser = async (user: User): Promise<void> => setDoc(doc(db, "users", user.uid), user);

export const getUsers = async (): Promise<User[]> => {
    const usersCol = collection(db, "users");
    const userSnapshot = await getDocs(usersCol);
    return userSnapshot.docs.map(doc => doc.data() as User);
};

// Fungsi lama, hanya hapus dokumen user (shallow delete)
export const deleteUser = async (uid: string): Promise<void> => {
    if (!uid) throw new Error("UID diperlukan untuk menghapus pengguna.");
    await deleteDoc(doc(db, "users", uid));
};

// --- FUNGSI BARU UNTUK HAPUS PERMANEN ---
export const deleteUserAndAllData = async (userToDelete: User): Promise<void> => {
    const { uid, email } = userToDelete;
    if (!uid) throw new Error("UID diperlukan untuk menghapus pengguna.");

    // 1. Hapus semua dokumen di sub-koleksi 'checks'
    const checksCollectionRef = collection(db, `users/${uid}/checks`);
    const checksSnapshot = await getDocs(checksCollectionRef);
    
    if (!checksSnapshot.empty) {
        const batch = writeBatch(db);
        checksSnapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();
    }

    // 2. Hapus dokumen utama pengguna
    await deleteDoc(doc(db, "users", uid));
    
    // 3. Hapus email dari blacklist (jika ada) untuk memastikan bisa mendaftar lagi
    if (email) {
       await removeEmailFromBlacklist(email);
    }
};


// --- Blacklist Management ---
export const isEmailBlacklisted = async (email: string): Promise<boolean> => {
    if (!email) return false;
    const blacklistRef = doc(db, "blacklist", email);
    const blacklistSnap = await getDoc(blacklistRef);
    return blacklistSnap.exists();
};

export const addEmailToBlacklist = async (email: string): Promise<void> => {
    if (!email) throw new Error("Email diperlukan untuk blacklist.");
    const blacklistRef = doc(db, "blacklist", email);
    await setDoc(blacklistRef, { blacklistedAt: new Date().toISOString() });
};

export const removeEmailFromBlacklist = async (email: string): Promise<void> => {
    if (!email) throw new Error("Email diperlukan untuk menghapus dari blacklist.");
    const blacklistRef = doc(db, "blacklist", email);
    await deleteDoc(blacklistRef);
};


// --- Check Session Management ---
export const addCheck = async (uid: string, checkData: Omit<CheckSession, 'id'>): Promise<CheckSession> => {
    if (!uid) throw new Error("User UID is required to add a check.");
    const checksCol = collection(db, `users/${uid}/checks`);
    const docRef = await addDoc(checksCol, checkData);
    return { id: docRef.id, ...checkData } as CheckSession;
};

export const getChecks = async (uid: string): Promise<CheckSession[]> => {
    if (!uid) return [];
    const checksCol = collection(db, `users/${uid}/checks`);
    const checkSnapshot = await getDocs(checksCol);
    const checkList = checkSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as CheckSession);
    return checkList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const updateCheck = async (uid: string, checkData: CheckSession): Promise<void> => {
    if (!uid || !checkData.id) throw new Error("User UID and check ID are required.");
    const checkRef = doc(db, `users/${uid}/checks`, checkData.id);
    const { id, ...data } = checkData;
    await updateDoc(checkRef, data);
};

export const deleteCheck = async (uid: string, checkId: string): Promise<void> => {
    if (!uid || !checkId) throw new Error("User UID and check ID are required.");
    const checkRef = doc(db, `users/${uid}/checks`, checkId);
    await deleteDoc(checkRef);
};