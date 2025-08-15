export interface InventoryItem {
  id: string; // Changed to string for Firestore compatibility
  nama: string;
  sAwal: number; // Stok Awal
  hAwal: number; // Harga Awal
  hBaru: number; // Harga Baru
  sCek: number;  // Stok Cek
  satuan: string;
}

export interface StoreInfo {
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  percentage: number;
}

export interface PartnerInfo {
  id: string; // Changed to string for Firestore compatibility
  partnerName: string;
  phone: string;
  address: string;
  referral: string;
  percentage: number;
}

export interface Unit {
  id: string; // Changed to string for Firestore compatibility
  name: string;
}

export interface CheckSession {
    id: string; // Changed to string for Firestore compatibility
    createdAt: string;
    storeInfo: StoreInfo | null;
    partnerInfo: PartnerInfo[] | null;
    inventory: InventoryItem[];
}

// --- NEW SaaS User Management Types ---

export type UserStatus = 'pending_approval' | 'trial' | 'member' | 'suspended' | 'admin';

export interface User {
  uid: string; // TAMBAHKAN BARIS INI
  email: string;
  name: string;
  status: UserStatus;
  registeredAt: string;
  nextBillingDate?: string | null;
}

export interface CheckSession {
  id: string;
  createdAt: string;
  storeInfo: any; // Ganti dengan tipe yang lebih spesifik jika ada
  partnerInfo: any; // Ganti dengan tipe yang lebih spesifik jika ada
  inventory: any[]; // Ganti dengan tipe yang lebih spesifik jika ada
}

