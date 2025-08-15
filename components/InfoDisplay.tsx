
import React from 'react';
import { StoreInfo, PartnerInfo } from '../types';
import { PencilIcon } from './icons';

interface InfoDisplayProps {
  storeInfo: StoreInfo;
  partnerInfo: PartnerInfo[];
  onEdit: () => void;
}

export const InfoDisplay: React.FC<InfoDisplayProps> = ({ storeInfo, partnerInfo, onEdit }) => {
  const storeInfoText = [storeInfo.storeName, storeInfo.ownerName, storeInfo.phone, storeInfo.address].filter(Boolean).join(' | ');
  
  return (
    <div className="bg-white p-6 rounded-xl shadow-md ring-1 ring-slate-200 relative">
      <div className="absolute top-4 right-4">
        <button
          onClick={onEdit}
          className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          aria-label="Ubah Informasi"
        >
          <PencilIcon className="h-5 w-5" />
        </button>
      </div>
      
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800 mb-2 border-b pb-2">Info Warung</h3>
          <p className="text-sm text-slate-800 break-words">{storeInfoText}</p>
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800 mb-2 border-b pb-2">Info Mitra</h3>
          <div className="space-y-2">
            {partnerInfo.map(partner => (
              <p key={partner.id} className="text-sm text-slate-800 break-words">
                {[partner.partnerName, partner.phone, partner.address, partner.referral].filter(Boolean).join(' | ')}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
