import React, { useRef, useEffect, useMemo } from 'react';
import { InventoryItem, Unit } from '../types';
import { XMarkIcon, PlusIcon } from './icons';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemToEdit: InventoryItem | null;
  inventory: InventoryItem[];
  // Props for the new form
  units: Unit[];
  newItemFormData: any; // Using any for flexibility as per user's code structure
  setNewItemFormData: (data: any) => void;
  handleAddUnit: (name: string) => boolean;
  handleSaveNewItem: (e: React.FormEvent) => void;
}

const formatNumber = (value: number) => {
  if (isNaN(value) || !isFinite(value)) return '0';
  return new Intl.NumberFormat('id-ID').format(value);
};

const CurrencyInput: React.FC<{ value: string; onChange: (newValue: string) => void; label: string; }> = ({ value, onChange, label }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        onChange(rawValue);
    };

    const displayValue = formatNumber(parseInt(value, 10) || 0);

    return (
        <input
          id={label}
          aria-label={label}
          className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
          type="text"
          inputMode="numeric"
          value={value === '' ? '' : displayValue}
          onChange={handleChange}
          placeholder="0"
        />
    );
};


export const AddItemModal: React.FC<AddItemModalProps> = ({ 
    isOpen, 
    onClose, 
    itemToEdit,
    inventory,
    units,
    newItemFormData,
    setNewItemFormData,
    handleAddUnit,
    handleSaveNewItem
}) => {
  const [isAddingUnit, setIsAddingUnit] = React.useState(false);
  const [newUnitName, setNewUnitName] = React.useState('');
  const newUnitInputRef = useRef<HTMLInputElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setIsAddingUnit(false);
      setNewUnitName('');
      setTimeout(() => firstInputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isAddingUnit && newUnitInputRef.current) {
        newUnitInputRef.current.focus();
    }
  }, [isAddingUnit]);

  const localHandleAddUnit = () => {
    if (newUnitName.trim() === '') return;
    if(handleAddUnit(newUnitName.trim())) {
        setNewUnitName('');
        setIsAddingUnit(false);
    }
  };

  const handleNewUnitKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        localHandleAddUnit();
    }
  };

  const pricePerSellingUnit = useMemo(() => {
    const total = parseFloat(newItemFormData.totalPurchasePrice) || 0;
    const qty = parseFloat(newItemFormData.stockPurchaseUnitQty) || 0;
    const conversion = parseFloat(newItemFormData.conversionRate) || 1;
    const totalSmallestUnits = qty * conversion;
    if (!total || !totalSmallestUnits) return 0;
    return total / totalSmallestUnits;
  }, [newItemFormData.totalPurchasePrice, newItemFormData.stockPurchaseUnitQty, newItemFormData.conversionRate]);
  
  const totalStock = useMemo(() => {
      const purchaseQty = parseFloat(newItemFormData.stockPurchaseUnitQty) || 0;
      const conversion = parseFloat(newItemFormData.conversionRate) || 1;
      const remainingQty = parseFloat(newItemFormData.stockSellingUnitQty) || 0;
      return (purchaseQty * conversion) + remainingQty;
  }, [newItemFormData.stockPurchaseUnitQty, newItemFormData.conversionRate, newItemFormData.stockSellingUnitQty]);


  if (!isOpen) return null;

  const isEditMode = !!itemToEdit;

  // Class constants for Tailwind
  const formLabelClass = "block text-sm font-medium text-slate-700 mb-1";
  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500";
  const selectClass = `${inputClass} bg-white`;
  const buttonPrimaryClass = "rounded-md shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
  const buttonOutlineClass = "rounded-md shadow-sm text-sm font-semibold text-slate-900 bg-white ring-1 ring-inset ring-slate-300 hover:bg-slate-50";
  
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-start pt-10 md:pt-20 p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl transform transition-all" onClick={e => e.stopPropagation()}>
        
        <header className="px-6 py-5 border-b border-slate-200 flex justify-between items-center sticky top-0 bg-white rounded-t-2xl z-10">
          <h3 className="text-xl font-bold text-slate-800">{isEditMode ? 'Ubah Barang' : 'Barang Baru'}</h3>
          <button onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100" aria-label="Tutup">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </header>

        <form onSubmit={handleSaveNewItem} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6">
                
                {/* Nama */}
                <div className="md:col-span-2">
                    <label htmlFor="item-name" className={formLabelClass}>Nama *</label>
                    <input id="item-name" 
                        ref={firstInputRef} 
                        className={inputClass} 
                        type="text" value={newItemFormData.name} 
                        onChange={e => setNewItemFormData({ ...newItemFormData, name: e.target.value })} 
                        required 
                        list="item-name-suggestions"
                    />
                     <datalist id="item-name-suggestions">
                        {inventory.map((item) => (
                            <option key={item.id} value={item.nama.startsWith('+ ') ? item.nama.substring(2) : item.nama} />
                        ))}
                    </datalist>
                </div>
                
                {/* Qty Beli & Jumlah */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label htmlFor="item-purchase-unit" className={`${formLabelClass} mb-0`}>Qty Beli *</label>
                            {!isAddingUnit && (
                                <button type="button" onClick={() => setIsAddingUnit(true)} className="p-1.5 rounded-full text-indigo-600 hover:bg-indigo-100" title="Tambah Satuan Baru">
                                    <PlusIcon className="h-4 w-4"/>
                                </button>
                            )}
                        </div>
                        <select id="item-purchase-unit" className={selectClass} value={newItemFormData.purchaseUnitId} onChange={e => setNewItemFormData({ ...newItemFormData, purchaseUnitId: e.target.value, sellingUnitId: e.target.value, conversionRate: '1' })} required>
                            <option value="" disabled>Pilih</option>
                            {units.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                        {isAddingUnit && (
                            <div className="mt-2 space-y-2">
                                <input
                                    ref={newUnitInputRef}
                                    type="text"
                                    value={newUnitName}
                                    onChange={(e) => setNewUnitName(e.target.value)}
                                    onKeyDown={handleNewUnitKeyDown}
                                    placeholder="Nama satuan baru"
                                    className={inputClass}
                                />
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={localHandleAddUnit} className={`${buttonPrimaryClass} py-1 px-3 text-xs`}>Simpan</button>
                                    <button type="button" onClick={() => setIsAddingUnit(false)} className={`${buttonOutlineClass} py-1 px-3 text-xs`}>Batal</button>
                                </div>
                            </div>
                        )}
                    </div>
                     <div>
                       <label htmlFor="item-stock-purchase-unit" className={formLabelClass}>Jumlah (Satuan Beli)</label>
                       <input id="item-stock-purchase-unit" aria-label="Jumlah dalam satuan beli" className={inputClass} type="number" min="0" value={newItemFormData.stockPurchaseUnitQty} onChange={e => setNewItemFormData({...newItemFormData, stockPurchaseUnitQty: e.target.value})} />
                    </div>
                </div>

                {/* Isi Konversi */}
                <div>
                    <label htmlFor="item-conversion" className={formLabelClass}>Isi Konversi</label>
                    <input id="item-conversion" className={inputClass} type="number" value={newItemFormData.conversionRate} onChange={e => setNewItemFormData({ ...newItemFormData, conversionRate: e.target.value })} min="1" />
                </div>
                
                {/* Sisa (Satuan Jual) */}
                <div>
                   <label htmlFor="item-stock-selling-unit" className={formLabelClass}>Sisa (Satuan Jual)</label>
                   <input id="item-stock-selling-unit" aria-label="Sisa dalam satuan jual" className={inputClass} type="number" min="0" value={newItemFormData.stockSellingUnitQty} onChange={e => setNewItemFormData({...newItemFormData, stockSellingUnitQty: e.target.value})} />
                </div>
            </div>
            
            <div className="border-t pt-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6">
                    {/* Qty Jual & Total Harga Beli */}
                     <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                        <div>
                            <label htmlFor="item-selling-unit" className={formLabelClass}>Qty Jual *</label>
                            <select id="item-selling-unit" className={selectClass} value={newItemFormData.sellingUnitId} onChange={e => setNewItemFormData({ ...newItemFormData, sellingUnitId: e.target.value })} required>
                                <option value="" disabled>Pilih Satuan</option>
                                {units.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="totalPurchasePrice" className={formLabelClass}>Total Harga Beli</label>
                            <CurrencyInput 
                                value={newItemFormData.totalPurchasePrice} 
                                onChange={(val) => setNewItemFormData({...newItemFormData, totalPurchasePrice: val})}
                                label="totalPurchasePrice"
                            />
                        </div>
                     </div>
                    {/* Total Stok & Harga per Qty */}
                    <div>
                         <label className={formLabelClass}>Total Stok</label>
                         <div className="w-full px-3 py-2 border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-semibold text-right">
                            {formatNumber(totalStock)}
                         </div>
                    </div>
                    <div>
                         <label className={formLabelClass}>Harga per Qty/satuan</label>
                         <div className="w-full px-3 py-2 border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-semibold text-right">
                            {formatNumber(Math.round(pricePerSellingUnit))}
                         </div>
                    </div>
                 </div>
            </div>


            <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={onClose} className={`${buttonOutlineClass} px-4 py-2`}>Batal</button>
                <button type="submit" className={`${buttonPrimaryClass} px-4 py-2`}>{isEditMode ? 'Simpan Perubahan' : 'Simpan Barang'}</button>
            </div>
        </form>
      </div>
    </div>
  );
};