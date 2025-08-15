

import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { InventoryTable } from './InventoryTable';
import { StoreIcon, PrinterIcon, ArrowUturnLeftIcon, ArrowDownTrayIcon, GoogleIcon } from './icons';
import { InfoForm } from './InfoForm';
import { InfoDisplay } from './InfoDisplay';
import { StoreInfo, PartnerInfo, InventoryItem, Unit, CheckSession } from '../types';
import { AddItemModal } from './AddItemModal';
import { GoogleAuth } from './GoogleAuth';
import { writeToSheet, getSheetData, batchUpdateSheet, appendToSheet } from '../services/googleApiService';
import { MASTER_SPREADSHEET_ID } from '../config';


const MASTER_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${MASTER_SPREADSHEET_ID}/edit`;


const formatNumber = (value: number) => {
  if (isNaN(value)) return '0';
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
};

const DifferenceIndicator: React.FC<{ value: number; isCurrency?: boolean }> = ({ value, isCurrency = true }) => {
    const formattedValue = isCurrency ? formatNumber(value) : new Intl.NumberFormat('id-ID').format(value);
    const className = value > 0 ? 'text-green-600' : value < 0 ? 'text-red-600' : 'text-black';
    const sign = value > 0 ? '+' : '';
    return <span className={`${className} font-medium`}>{sign}{formattedValue}</span>;
};


// --- PrintView Component ---
interface PrintViewProps {
    storeInfo: StoreInfo | null;
    partnerInfo: PartnerInfo[] | null;
    inventory: InventoryItem[];
    totals: { selisihHarga: number; selisihBarang: number; };
    onBack: () => void;
    appMode: 'trial' | 'member';
}

const PrintView: React.FC<PrintViewProps> = ({ storeInfo, partnerInfo, inventory, totals, onBack, appMode }) => {
    const handlePrint = () => window.print();

    const handleExport = () => {
        let reportData: (string | number)[][] = [];
        
        // Header Info
        reportData.push(['LAPORAN STOCK OPNAME']);
        reportData.push(['Tanggal Dibuat:', new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })]);
        reportData.push([]);

        if (storeInfo) {
            reportData.push(['INFORMASI WARUNG']);
            reportData.push(['Nama Warung:', storeInfo.storeName]);
            reportData.push(['Nama Pemilik:', storeInfo.ownerName]);
            reportData.push(['Telepon:', storeInfo.phone]);
            reportData.push(['Alamat:', storeInfo.address]);
            reportData.push([]);
        }

        if (partnerInfo && partnerInfo.length > 0) {
            reportData.push(['INFORMASI MITRA']);
            partnerInfo.forEach(p => {
                reportData.push([`Mitra: ${p.partnerName}`, `Telp: ${p.phone}`, `Alamat: ${p.address}`, `Referral: ${p.referral}`]);
            });
            reportData.push([]);
        }

        const tableHeaders = ['NAMA', 'S.AWAL', 'H.AWAL', 'H.BARU', 'S.CEK', 'T.H.STOK', 'T.H.CEK', 'SELISIH HARGA', 'SELISIH BARANG', 'SATUAN'];
        const tableBody = inventory.map(item => {
            const isNewItem = item.sAwal === 0 && item.hAwal === 0;
            const isHargaBaruEntered = item.hBaru !== 0;
            const isStokCekEntered = item.sCek !== 0;
            const isEdited = isHargaBaruEntered || isStokCekEntered || isNewItem;
            
            const hargaUntukPerhitungan = isHargaBaruEntered ? item.hBaru : item.hAwal;
            const thStok = item.sAwal * (isHargaBaruEntered ? item.hBaru : item.hAwal);
            const thCek = item.sCek * hargaUntukPerhitungan;
            const selisihHarga = isEdited ? thCek - thStok : 0;
            const selisihBarang = isEdited ? item.sCek - item.sAwal : 0;
            
            return [
                item.nama, item.sAwal, item.hAwal, item.hBaru, item.sCek,
                thStok, thCek, selisihHarga, selisihBarang, item.satuan
            ];
        });
        reportData.push(tableHeaders, ...tableBody);
        reportData.push([]);

        const totalFooter = ['', '', '', '', '', '', (totals.selisihHarga >= 0 ? 'Total Surplus' : 'Total Defisit'), totals.selisihHarga, totals.selisihBarang];
        reportData.push(totalFooter);
        
        if (storeInfo && partnerInfo && totals.selisihHarga > 0) {
            reportData.push(['', '', '', '', '', '', 'Bagian Warung', totals.selisihHarga * (storeInfo.percentage / 100), '']);
             partnerInfo.forEach(p => {
                reportData.push(['', '', '', '', '', '', `Bagian Mitra ${p.partnerName}`, totals.selisihHarga * (p.percentage / 100), '']);
            });
        }
        if (storeInfo && partnerInfo && totals.selisihHarga < 0) {
            partnerInfo.forEach(p => {
                const totalPartnerPercentage = partnerInfo.reduce((sum, current) => sum + current.percentage, 0);
                const partnerShare = totalPartnerPercentage > 0 ? (p.percentage / totalPartnerPercentage) : (1 / partnerInfo.length);
                const partnerDefisit = totals.selisihHarga * partnerShare;
                reportData.push(['', '', '', '', '', '', `Tanggungan Mitra ${p.partnerName}`, partnerDefisit, '']);
            });
        }

        const worksheet = XLSX.utils.aoa_to_sheet(reportData);
        worksheet['!cols'] = [
            { wch: 40 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 10 },
            { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 10 }
        ];

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Opname");
        
        const today = new Date().toISOString().slice(0, 10);
        XLSX.writeFile(workbook, `laporan_opname_${storeInfo?.storeName || 'report'}_${today}.xlsx`);
    };

    return (
        <div className="min-h-screen bg-slate-100 font-sans p-4 sm:p-8 print-view-wrapper">
            <div className="max-w-4xl mx-auto">
                <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg ring-1 ring-slate-200 print-content-container">
                    <div className="mb-8 print-hidden">
                        <h2 className="text-2xl font-bold text-slate-800">Laporan Stock Opname</h2>
                        <p className="text-slate-500">Pratinjau dokumen untuk dicetak atau diekspor.</p>
                         {appMode === 'trial' && (
                             <div className="mt-4 p-3 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 rounded-r-lg">
                                <p className="font-bold">Mode Uji Coba</p>
                                <p className="text-sm">Laporan ini bersifat sementara dan tidak disimpan ke database pusat.</p>
                            </div>
                        )}
                        <div className="flex items-center gap-4 mt-4 flex-wrap">
                            <button onClick={onBack} className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                                <ArrowUturnLeftIcon className="h-5 w-5"/> Kembali
                            </button>
                            {appMode === 'member' && MASTER_SPREADSHEET_URL && (
                                <a href={MASTER_SPREADSHEET_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-green-700 shadow-sm ring-1 ring-inset ring-green-300 hover:bg-green-50">
                                    <GoogleIcon className="h-5 w-5"/> Buka Database Induk
                                </a>
                            )}
                            <button onClick={handleExport} className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500">
                                <ArrowDownTrayIcon className="h-5 w-5"/> Ekspor Excel
                            </button>
                             <button onClick={handlePrint} className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">
                                <PrinterIcon className="h-5 w-5"/> Cetak / Simpan PDF
                            </button>
                        </div>
                    </div>

                    <header className="border-b-2 border-slate-900 pb-4 mb-6 text-center">
                         <h1 className="text-3xl font-bold text-slate-900">{storeInfo?.storeName || 'Laporan Stock Opname'}</h1>
                         <p className="text-slate-600">{storeInfo?.address}</p>
                         <p className="text-slate-600">Pemilik: {storeInfo?.ownerName} | Telp: {storeInfo?.phone}</p>
                    </header>
                    
                    {partnerInfo && partnerInfo.length > 0 && (
                        <section className="mb-6">
                            <h3 className="text-xl font-semibold text-slate-800 mb-2 border-b pb-1">Informasi Mitra</h3>
                            {partnerInfo.map(p => (
                                <p key={p.id} className="text-sm text-slate-700">
                                    <strong>{p.partnerName}</strong> | {p.phone} | {p.address} | {p.referral}
                                </p>
                            ))}
                        </section>
                    )}

                    <table className="w-full text-sm text-black">
                        <thead className="text-xs text-black uppercase bg-slate-200">
                            <tr>
                                {['NAMA', 'S.AWAL', 'H.AWAL', 'H.BARU', 'S.CEK', 'T.H.STOK', 'T.H.CEK', 'SELISIH HARGA', 'SELISIH BARANG'].map(h => 
                                    <th key={h} scope="col" className="px-2 py-3 text-right first:text-left">{h}</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {inventory.map(item => {
                                const isNewItem = item.sAwal === 0 && item.hAwal === 0;
                                const isHargaBaruEntered = item.hBaru !== 0;
                                const isStokCekEntered = item.sCek !== 0;
                                const isEdited = isHargaBaruEntered || isStokCekEntered || isNewItem;
                                
                                const hargaUntukPerhitungan = isHargaBaruEntered ? item.hBaru : item.hAwal;
                                const thStok = item.sAwal * (isHargaBaruEntered ? item.hBaru : item.hAwal);
                                const thCek = item.sCek * hargaUntukPerhitungan;
                                const selisihHarga = isEdited ? thCek - thStok : 0;
                                const selisihBarang = isEdited ? item.sCek - item.sAwal : 0;

                                return (
                                <tr key={item.id} className="border-b">
                                    <td className="px-2 py-2 font-medium text-left">{item.nama} ({item.satuan})</td>
                                    <td className="px-2 py-2 text-right">{formatNumber(item.sAwal)}</td>
                                    <td className="px-2 py-2 text-right">{formatNumber(item.hAwal)}</td>
                                    <td className="px-2 py-2 text-right">{formatNumber(item.hBaru)}</td>
                                    <td className="px-2 py-2 text-right">{formatNumber(item.sCek)}</td>
                                    <td className="px-2 py-2 text-right">{formatNumber(thStok)}</td>
                                    <td className="px-2 py-2 text-right font-semibold">{formatNumber(thCek)}</td>
                                    <td className="px-2 py-2 text-right">{selisihHarga === 0 ? '-' : <DifferenceIndicator value={selisihHarga}/>}</td>
                                    <td className="px-2 py-2 text-right">{selisihBarang === 0 ? '-' : <DifferenceIndicator value={selisihBarang} isCurrency={false}/>}</td>
                                </tr>
                                )
                            })}
                        </tbody>
                        <tfoot className="text-black text-sm font-bold border-t-2 border-slate-900">
                             <tr>
                                <td colSpan={7} className="px-2 py-2 text-right uppercase">{totals.selisihHarga >= 0 ? 'Total Surplus' : 'Total Defisit'}</td>
                                <td className="px-2 py-2 text-right"><DifferenceIndicator value={totals.selisihHarga} /></td>
                                <td className="px-2 py-2 text-right"><DifferenceIndicator value={totals.selisihBarang} isCurrency={false}/></td>
                             </tr>
                             {storeInfo && partnerInfo && totals.selisihHarga > 0 && (
                                <>
                                    <tr>
                                        <td colSpan={7} className="px-2 pt-2 pb-1 text-right font-semibold italic text-slate-600">
                                            Bagian Warung
                                        </td>
                                        <td className="px-2 pt-2 pb-1 text-right text-green-700">
                                            {formatNumber(totals.selisihHarga * (storeInfo.percentage / 100))}
                                        </td>
                                        <td />
                                    </tr>
                                    {partnerInfo.map(p => (
                                        <tr key={p.id}>
                                            <td colSpan={7} className="px-2 py-1 text-right font-semibold italic text-slate-600">
                                                Bagian Mitra {p.partnerName}
                                            </td>
                                            <td className="px-2 py-1 text-right text-green-700">
                                                {formatNumber(totals.selisihHarga * (p.percentage / 100))}
                                            </td>
                                            <td />
                                        </tr>
                                    ))}
                                </>
                            )}
                             {storeInfo && partnerInfo && totals.selisihHarga < 0 && (
                                <>
                                    {partnerInfo.map(p => {
                                        const totalPartnerPercentage = partnerInfo.reduce((sum, current) => sum + current.percentage, 0);
                                        const partnerShare = totalPartnerPercentage > 0 ? (p.percentage / totalPartnerPercentage) : (1 / partnerInfo.length);
                                        const partnerDefisit = totals.selisihHarga * partnerShare;

                                        return (
                                        <tr key={p.id}>
                                            <td colSpan={7} className="px-2 py-1 text-right font-semibold italic text-slate-600">
                                                Tanggungan Mitra {p.partnerName}
                                            </td>
                                            <td className="px-2 py-1 text-right text-red-700">
                                                {formatNumber(partnerDefisit)}
                                            </td>
                                            <td />
                                        </tr>
                                        );
                                    })}
                                </>
                            )}
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}

const initialNewItemFormState = {
    name: '',
    purchaseUnitId: '',
    stockPurchaseUnitQty: '',
    conversionRate: '1',
    stockSellingUnitQty: '',
    sellingUnitId: '',
    totalPurchasePrice: '',
};

// --- CheckDetailView Component ---
interface CheckDetailViewProps {
    checkData: CheckSession;
    onUpdateCheck: (updatedCheck: CheckSession) => void;
    onGoToDashboard: () => void;
    appMode: 'trial' | 'member';
    authProps: {
        tokenClient: any;
        gapiToken: any;
        setGapiToken: (token: any) => void;
        googleProfile: any;
        setGoogleProfile: (profile: any) => void;
        onSignOut: () => void;
    };
}
export const CheckDetailView: React.FC<CheckDetailViewProps> = ({ checkData, onUpdateCheck, onGoToDashboard, appMode, authProps }) => {
  const { storeInfo, partnerInfo, inventory } = checkData;
  const [isEditingInfo, setIsEditingInfo] = useState(!storeInfo);
  const [isPrintView, setIsPrintView] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);
  
  const [units, setUnits] = useState<Unit[]>([
    {id: '1', name: 'Pcs'}, {id: '2', name: 'Dus'}, {id: '3', name: 'Botol'}, {id: '4', name: 'Pack'}, {id: '5', name: 'Rim'}, {id: '6', name: 'Lembar'}
  ]);
  const [newItemFormData, setNewItemFormData] = useState(initialNewItemFormState);

  const totals = useMemo(() => {
    return inventory.reduce((acc, item) => {
        const isNewItem = item.sAwal === 0 && item.hAwal === 0;
        const isHargaBaruEntered = item.hBaru !== 0;
        const isStokCekEntered = item.sCek !== 0;
        const isEdited = isHargaBaruEntered || isStokCekEntered || isNewItem;

        if (isEdited) {
            const hargaUntukPerhitungan = isHargaBaruEntered ? item.hBaru : item.hAwal;
            const thStok = item.sAwal * (isHargaBaruEntered ? item.hBaru : item.hAwal);
            const thCek = item.sCek * hargaUntukPerhitungan;
            
            const selisihHarga = thCek - thStok;
            const selisihBarang = item.sCek - item.sAwal;
            
            acc.selisihHarga += selisihHarga;
            acc.selisihBarang += selisihBarang;
        }

        return acc;
    }, { selisihHarga: 0, selisihBarang: 0 });
  }, [inventory]);

  useEffect(() => {
    if (isPrintView) {
        document.body.classList.add('print-view-active');
    } else {
        document.body.classList.remove('print-view-active');
    }
    return () => {
        document.body.classList.remove('print-view-active');
    };
  }, [isPrintView]);

  const handleFinishCheck = async () => {
        if (appMode === 'trial') {
            alert("Mode Uji Coba: Data tidak disimpan ke Google Sheets.");
            setIsPrintView(true);
            return;
        }

        const { tokenClient, gapiToken, googleProfile } = authProps;
        if (!gapiToken?.access_token) {
            alert("Untuk sinkronisasi dengan Google Sheets, silakan masuk dengan akun Google Anda.");
            tokenClient?.requestAccessToken({ prompt: 'consent' });
            return;
        }
        
        if (!MASTER_SPREADSHEET_ID) {
            alert("Konfigurasi Aplikasi Belum Selesai. Harap hubungi pengembang untuk mengatur ID Google Sheet utama.");
            return;
        }

        setIsSaving(true);
        try {
            const spreadsheetId = MASTER_SPREADSHEET_ID;
            const appIdentifier = "Cek Warung App";
            const sheetName = 'Sheet1';
            const userEmail = googleProfile?.email || 'unknown_user';

            // 1. Get existing sheet data
            const remoteData = await getSheetData(gapiToken.access_token, spreadsheetId, sheetName);
            const remoteHeaders = remoteData.values ? (remoteData.values.shift() || []) : [];
            const nameColIndex = remoteHeaders.indexOf('Nama');

            // Handle case where sheet is new or empty by writing headers
            if (nameColIndex === -1) {
                console.warn("Header 'Nama' tidak ditemukan di Sheet, menganggap sheet baru. Menulis header...");
                const headers = [['Nama', 'Harga Lama', 'Harga Baru', 'Update']];
                await writeToSheet(gapiToken.access_token, spreadsheetId, headers, sheetName);
            }
            
            const sheetMap = new Map<string, { values: any[], rowIndex: number }>();
            if(remoteData.values) {
              remoteData.values.forEach((row, index) => {
                  const name = row[nameColIndex];
                  if (name) {
                      // +2 because sheet rows are 1-based and we shifted headers
                      sheetMap.set(name, { values: row, rowIndex: index + 2 });
                  }
              });
            }

            // 2. Identify items to sync from the app's inventory
            const itemsToSync = inventory.filter(item => {
                const isNewInApp = item.sAwal === 0 && item.hAwal === 0;
                const priceOrStockChanged = item.hBaru > 0 || item.sCek > 0;
                return isNewInApp || priceOrStockChanged;
            });
            
            const updatePayload: any[] = [];
            const appendPayload: any[][] = [];

            for (const item of itemsToSync) {
                const itemName = item.nama.startsWith('+ ') ? item.nama.substring(2).trim() : item.nama.trim();
                if (!itemName) continue;

                const updateTimestamp = `${new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} oleh ${appIdentifier} (${userEmail})`;
                const newRowData = [itemName, item.hAwal, item.hBaru > 0 ? item.hBaru : '', updateTimestamp];
                
                const existing = sheetMap.get(itemName);
                if (existing) {
                    updatePayload.push({
                        range: `${sheetName}!A${existing.rowIndex}`,
                        values: [newRowData]
                    });
                } else {
                    appendPayload.push(newRowData);
                }
            }
            
            // 3. Execute writes
            let updatedCount = 0;
            let addedCount = 0;

            if (updatePayload.length > 0) {
                await batchUpdateSheet(gapiToken.access_token, spreadsheetId, updatePayload);
                updatedCount = updatePayload.length;
            }
            if (appendPayload.length > 0) {
                await appendToSheet(gapiToken.access_token, spreadsheetId, sheetName, appendPayload);
                addedCount = appendPayload.length;
            }

            alert(`Sinkronisasi dengan Database Induk berhasil! ${updatedCount} data diperbarui, ${addedCount} data baru ditambahkan.`);
            setIsPrintView(true);

        } catch (error: any) {
            console.error("Error syncing with Google Sheets:", error);
            alert(`Gagal menyinkronkan data: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };


  const handleSaveInfo = (storeData: StoreInfo, partnerData: PartnerInfo[]) => {
      onUpdateCheck({ ...checkData, storeInfo: storeData, partnerInfo: partnerData });
      setIsEditingInfo(false);
  };
  
  const handleItemChange = (id: string, field: keyof InventoryItem, value: string | number) => {
    const updatedInventory = inventory.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    );
    onUpdateCheck({ ...checkData, inventory: updatedInventory });
  };
  
  const handleSaveNewItem = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newItemFormData.name || !newItemFormData.sellingUnitId) {
        alert("Nama barang dan satuan jual wajib diisi.");
        return;
    }

    const sellingUnit = units.find(u => u.id === newItemFormData.sellingUnitId);
    if (!sellingUnit) {
        alert("Satuan jual yang dipilih tidak valid.");
        return;
    }
    
    const newStockPurchaseQty = parseFloat(newItemFormData.stockPurchaseUnitQty) || 0;
    const conversion = parseFloat(newItemFormData.conversionRate) || 1;
    const existingStockQty = parseFloat(newItemFormData.stockSellingUnitQty) || 0;
    const newStockPurchasePrice = parseFloat(newItemFormData.totalPurchasePrice) || 0;
    const newStockAddedInSellingUnits = newStockPurchaseQty * conversion;
    const totalStock = existingStockQty + newStockAddedInSellingUnits;

    let updatedInventory;
    if (itemToEdit) {
        const oldStockValue = existingStockQty * itemToEdit.hAwal;
        const newTotalValue = oldStockValue + newStockPurchasePrice;
        const newAveragePrice = totalStock > 0 ? Math.round(newTotalValue / totalStock) : 0;
        
        const updatedItem: InventoryItem = {
            ...itemToEdit,
            nama: newItemFormData.name,
            sAwal: totalStock,
            hAwal: newAveragePrice,
            satuan: sellingUnit.name,
            hBaru: 0,
            sCek: 0,
        };
        updatedInventory = inventory.map(item => item.id === itemToEdit.id ? updatedItem : item);
    } else {
        const pricePerSellingUnit = newStockAddedInSellingUnits > 0
            ? Math.round(newStockPurchasePrice / newStockAddedInSellingUnits)
            : 0;

        const newItem: InventoryItem = {
            id: `item_${Date.now()}`, // Generate unique string ID
            nama: `+ ${newItemFormData.name}`,
            sAwal: 0,
            hAwal: 0,
            hBaru: pricePerSellingUnit,
            sCek: totalStock,
            satuan: sellingUnit.name,
        };
        updatedInventory = [...inventory, newItem];
    }
    onUpdateCheck({ ...checkData, inventory: updatedInventory });
    handleCloseAddItemModal();
  };
  
  const handleDeleteItem = (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus barang ini?")) {
      const updatedInventory = inventory.filter(item => item.id !== id);
      onUpdateCheck({ ...checkData, inventory: updatedInventory });
    }
  };
  
  const handleImportInventory = (importedData: any[]) => {
    if (!importedData || importedData.length === 0) {
        alert("File impor kosong atau format tidak didukung.");
        return;
    }

    const firstItem = importedData[0];
    const headers = Object.keys(firstItem);
    const isUpdateFile = headers.includes('id');
    const isInitialLoadFile = ['nama', 'sAwal', 'hAwal', 'satuan'].every(h => headers.includes(h));

    if (isUpdateFile) {
        // --- Logic for updating existing inventory (re-importing an exported file) ---
        try {
            const inventoryMap = new Map(inventory.map(item => [item.id, { ...item }]));
            const newItems: InventoryItem[] = [];
            let updatedCount = 0, addedCount = 0;

            for (const row of importedData) {
                const id = String(row.id);
                if (!id) continue;
                const itemToUpdate = inventoryMap.get(id);
                if (itemToUpdate) { // Update existing item
                    const sCek = parseInt(row.sCek, 10);
                    const hBaru = parseInt(row.hBaru, 10);
                    if (!isNaN(sCek)) itemToUpdate.sCek = sCek;
                    if (!isNaN(hBaru)) itemToUpdate.hBaru = hBaru;
                    if (typeof row.nama === 'string') itemToUpdate.nama = row.nama;
                    if (typeof row.satuan === 'string') itemToUpdate.satuan = row.satuan;
                    inventoryMap.set(id, itemToUpdate);
                    updatedCount++;
                } else { // Add new item from file (it has an ID)
                    newItems.push({
                        id: id,
                        nama: row.nama || 'Barang Baru',
                        sAwal: parseInt(row.sAwal, 10) || 0,
                        hAwal: parseInt(row.hAwal, 10) || 0,
                        hBaru: parseInt(row.hBaru, 10) || 0,
                        sCek: parseInt(row.sCek, 10) || 0,
                        satuan: row.satuan || 'Pcs',
                    });
                    addedCount++;
                }
            }
            const updatedInventory = [...Array.from(inventoryMap.values()), ...newItems];
            onUpdateCheck({ ...checkData, inventory: updatedInventory });
            alert(`Impor pembaruan selesai. ${updatedCount} baris diperbarui, ${addedCount} baris baru ditambahkan.`);
        } catch (error) {
            console.error("Gagal mengimpor data pembaruan:", error);
            alert("Terjadi kesalahan saat mengimpor file pembaruan. Periksa konsol untuk detail.");
        }
    } else if (isInitialLoadFile) {
        // --- Logic for replacing inventory with new initial data ---
        if (!window.confirm("File ini tampaknya berisi data awal inventaris. Apakah Anda ingin mengganti daftar inventaris saat ini dengan data dari file ini?")) {
            return;
        }
        try {
            const newInventory: InventoryItem[] = importedData.map((row, index) => ({
                id: `import_${Date.now()}_${index}`, // Generate new unique string ID
                nama: String(row.nama || 'Nama Tidak Valid'),
                sAwal: parseInt(String(row.sAwal), 10) || 0,
                hAwal: parseInt(String(row.hAwal), 10) || 0,
                satuan: String(row.satuan || 'Pcs'),
                hBaru: 0,
                sCek: 0,
            }));
            onUpdateCheck({ ...checkData, inventory: newInventory });
            alert(`Impor data awal berhasil. ${newInventory.length} barang telah dimuat.`);
        } catch (error) {
            console.error("Gagal mengimpor data awal:", error);
            alert("Terjadi kesalahan saat memuat file data awal. Periksa konsol untuk detail.");
        }
    } else {
        alert("Format file tidak dikenali. Pastikan file Excel Anda memiliki kolom yang benar.\n\n- Untuk Pembaruan: 'id', 'nama', 'sCek' (opsional), 'hBaru' (opsional).\n- Untuk Data Awal: 'nama', 'sAwal', 'hAwal', 'satuan'.");
    }
  };

  const handleAddUnit = (newUnitName: string): boolean => {
    if (newUnitName && !units.find(u => u.name.toLowerCase() === newUnitName.toLowerCase())) {
        const newUnit = { id: `unit_${Date.now()}`, name: newUnitName };
        setUnits(prev => [...prev, newUnit]);
        setNewItemFormData(prev => ({ ...prev, purchaseUnitId: newUnit.id, sellingUnitId: newUnit.id }));
        return true;
    } else if (newUnitName) {
        alert("Satuan tersebut sudah ada.");
        return false;
    }
    return false;
  };
  const handleOpenAddItemModal = () => { setItemToEdit(null); setNewItemFormData(initialNewItemFormState); setIsAddItemModalOpen(true); };
  const handleOpenEditModal = (item: InventoryItem) => {
    setItemToEdit(item);
    const unit = units.find(u => u.name.toLowerCase() === item.satuan.toLowerCase());
    const unitId = unit ? unit.id : '';
    const formData = { name: item.nama, purchaseUnitId: unitId, stockPurchaseUnitQty: '', conversionRate: '1', stockSellingUnitQty: item.sAwal.toString(), sellingUnitId: unitId, totalPurchasePrice: '' };
    setNewItemFormData(formData); setIsAddItemModalOpen(true);
  }
  const handleCloseAddItemModal = () => { setIsAddItemModalOpen(false); setItemToEdit(null); };

  if (isPrintView) {
    return <PrintView storeInfo={storeInfo} partnerInfo={partnerInfo} inventory={inventory} totals={totals} onBack={() => setIsPrintView(false)} appMode={appMode}/>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans main-app-container">
      <main className="container mx-auto px-4 py-8">
        <header className="mb-8 flex items-center justify-between">
            <button onClick={onGoToDashboard} className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                <ArrowUturnLeftIcon className="h-4 w-4"/> Dashboard
            </button>
            <div className="flex-grow flex flex-col items-center">
                <div className="flex items-center justify-center gap-3 mb-2">
                    <StoreIcon className="h-8 w-8 text-slate-600" />
                    <h1 className="text-4xl font-bold text-slate-800 tracking-tight">Cek Warung App</h1>
                </div>
                <p className="text-slate-500 text-lg">
                    {appMode === 'member' 
                        ? "Asisten digital Anda untuk stock opname."
                        : <span className="font-semibold text-yellow-800 bg-yellow-100 px-3 py-1 rounded-full inline-block">Mode Uji Coba</span>
                    }
                </p>
            </div>
            <div className="min-w-[150px] flex-shrink-0">
                <GoogleAuth {...authProps} />
            </div>
        </header>
        
        <div className="mb-8">
            {isEditingInfo ? (
                <InfoForm onSave={handleSaveInfo} onCancel={() => setIsEditingInfo(false)} initialStoreInfo={storeInfo} initialPartnerInfo={partnerInfo} />
            ) : storeInfo && partnerInfo ? (
                <InfoDisplay storeInfo={storeInfo} partnerInfo={partnerInfo} onEdit={() => setIsEditingInfo(true)} />
            ) : (
                <div className="bg-white p-6 rounded-xl shadow-md ring-1 ring-slate-200 text-center">
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Mulai Stock Opname</h2>
                    <p className="text-slate-500 mb-4">Masukkan informasi warung dan mitra untuk memulai.</p>
                    <button onClick={() => setIsEditingInfo(true)} className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">Masukkan Informasi</button>
                </div>
            )}
        </div>

        <div className="bg-white rounded-xl shadow-md ring-1 ring-slate-200 overflow-hidden">
            <InventoryTable 
                inventory={inventory} 
                storeInfo={storeInfo} 
                partnerInfo={partnerInfo} 
                onItemChange={handleItemChange} 
                onAddNewItem={handleOpenAddItemModal} 
                onEditItem={handleOpenEditModal} 
                onDeleteItem={handleDeleteItem} 
                onImportInventory={handleImportInventory} 
                onFinishCheck={handleFinishCheck} 
                totals={totals}
                isSaving={isSaving}
             />
        </div>
        
        <footer className="text-center mt-12 text-sm text-slate-400"><p>Pengembang BSAS</p></footer>
      </main>

      {isAddItemModalOpen && (
         <AddItemModal isOpen={isAddItemModalOpen} onClose={handleCloseAddItemModal} itemToEdit={itemToEdit} inventory={inventory} units={units} newItemFormData={newItemFormData} setNewItemFormData={setNewItemFormData} handleAddUnit={handleAddUnit} handleSaveNewItem={handleSaveNewItem} />
      )}
    </div>
  );
};