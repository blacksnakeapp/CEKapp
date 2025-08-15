
import React, { useState } from 'react';
import { StoreInfo, PartnerInfo } from '../types';
import { PlusIcon, TrashIcon } from './icons';

interface InfoFormProps {
  onSave: (storeInfo: StoreInfo, partnerInfo: PartnerInfo[]) => void;
  onCancel: () => void;
  initialStoreInfo: StoreInfo | null;
  initialPartnerInfo: PartnerInfo[] | null;
}

// Define an internal type for partner form data to handle string values from inputs
type PartnerFormDataType = Omit<PartnerInfo, 'percentage'> & {
    percentage: string;
};


const createNewPartner = (): PartnerFormDataType => ({
    id: `new_${Date.now()}`, // Use temporary string ID
    partnerName: '',
    phone: '',
    address: '',
    referral: '',
    percentage: '', 
});

export const InfoForm: React.FC<InfoFormProps> = ({ onSave, onCancel, initialStoreInfo, initialPartnerInfo }) => {
  const [storeData, setStoreData] = useState({
    storeName: initialStoreInfo?.storeName || '',
    ownerName: initialStoreInfo?.ownerName || '',
    phone: initialStoreInfo?.phone || '',
    address: initialStoreInfo?.address || '',
    percentage: initialStoreInfo?.percentage?.toString() || '',
  });

  const [partnersData, setPartnersData] = useState<PartnerFormDataType[]>(
    initialPartnerInfo && initialPartnerInfo.length > 0
      ? initialPartnerInfo.map(p => ({...p, percentage: p.percentage.toString()}))
      : [createNewPartner()]
  );

  const handleStoreChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setStoreData(prev => ({ ...prev, [name]: value }));
  };
  
  const handlePartnerChange = (id: string, e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPartnersData(prev => prev.map(p => p.id === id ? { ...p, [name]: value } : p));
  };

  const addPartner = () => {
    setPartnersData(prev => [...prev, createNewPartner()]);
  };

  const removePartner = (id: string) => {
    setPartnersData(prev => prev.filter(p => p.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeData.storeName || !storeData.ownerName || partnersData.some(p => !p.partnerName)) {
        alert("Harap isi semua kolom yang wajib diisi (Nama Warung, Nama Pemilik, dan semua Nama Mitra).");
        return;
    }
    onSave({
        ...storeData,
        percentage: Number(storeData.percentage) || 0,
    }, partnersData.map(p => ({
        ...p,
        percentage: Number(p.percentage) || 0,
    })));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="bg-white p-6 rounded-xl shadow-md ring-1 ring-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Info Warung</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="storeName" className="block text-sm font-medium text-slate-700 mb-1">Nama Warung</label>
            <input type="text" name="storeName" id="storeName" value={storeData.storeName} onChange={handleStoreChange} required className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
          </div>
          <div>
            <label htmlFor="ownerName" className="block text-sm font-medium text-slate-700 mb-1">Nama Pemilik</label>
            <input type="text" name="ownerName" id="ownerName" value={storeData.ownerName} onChange={handleStoreChange} required className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
          </div>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">No. Telp</label>
                    <input type="tel" name="phone" id="phone" value={storeData.phone} onChange={handleStoreChange} className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
                 <div>
                    <label htmlFor="storePercentage" className="block text-sm font-medium text-slate-700 mb-1">Persentase (%)</label>
                    <input type="number" name="percentage" id="storePercentage" value={storeData.percentage} onChange={handleStoreChange} min="0" max="100" className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
            </div>
          <div>
            <label htmlFor="storeAddress" className="block text-sm font-medium text-slate-700 mb-1">Alamat Warung</label>
            <textarea name="address" id="storeAddress" value={storeData.address} onChange={handleStoreChange} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 resize-y"></textarea>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md ring-1 ring-slate-200 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800">Info Mitra</h2>
          <button type="button" onClick={addPartner} className="p-1.5 rounded-full text-indigo-600 hover:bg-indigo-100" aria-label="Tambah Mitra">
            <PlusIcon className="h-5 w-5" />
          </button>
        </div>
        
        {partnersData.map((partner) => (
          <div key={partner.id} className="border-t pt-6 space-y-6">
            {partnersData.length > 1 && (
              <div className="text-right">
                 <button type="button" onClick={() => removePartner(partner.id)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800"><TrashIcon className="h-4 w-4" /> Hapus Mitra Ini</button>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor={`partnerName-${partner.id}`} className="block text-sm font-medium text-slate-700 mb-1">Nama Mitra</label>
                <input type="text" name="partnerName" id={`partnerName-${partner.id}`} value={partner.partnerName} onChange={(e) => handlePartnerChange(partner.id, e)} required className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
              </div>
              <div>
                <label htmlFor={`partnerPhone-${partner.id}`} className="block text-sm font-medium text-slate-700 mb-1">No. Telp</label>
                <input type="tel" name="phone" id={`partnerPhone-${partner.id}`} value={partner.phone} onChange={(e) => handlePartnerChange(partner.id, e)} className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                 <div>
                    <label htmlFor={`referral-${partner.id}`} className="block text-sm font-medium text-slate-700 mb-1">Referral</label>
                    <input type="text" name="referral" id={`referral-${partner.id}`} value={partner.referral} onChange={(e) => handlePartnerChange(partner.id, e)} className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
                <div>
                    <label htmlFor={`partnerPercentage-${partner.id}`} className="block text-sm font-medium text-slate-700 mb-1">Persentase (%)</label>
                    <input type="number" name="percentage" id={`partnerPercentage-${partner.id}`} value={partner.percentage} onChange={(e) => handlePartnerChange(partner.id, e)} min="0" max="100" className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
              </div>
              <div>
                <label htmlFor={`partnerAddress-${partner.id}`} className="block text-sm font-medium text-slate-700 mb-1">Alamat</label>
                <textarea name="address" id={`partnerAddress-${partner.id}`} value={partner.address} onChange={(e) => handlePartnerChange(partner.id, e)} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 resize-y"></textarea>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-4">
        <button 
          type="button"
          onClick={onCancel}
          className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
        >
          Batal
        </button>
        <button 
          type="submit" 
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Simpan Informasi
        </button>
      </div>
    </form>
  );
};
