import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { InventoryItem, StoreInfo, PartnerInfo } from '../types';
import { PlusIcon, EllipsisVerticalIcon, PencilIcon, TrashIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, DocumentCheckIcon } from './icons';

interface InventoryTableProps {
  inventory: InventoryItem[];
  storeInfo: StoreInfo | null;
  partnerInfo: PartnerInfo[] | null;
  onItemChange: (id: string, field: keyof InventoryItem, value: string | number) => void;
  onAddNewItem: () => void;
  onEditItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onImportInventory: (data: any[]) => void;
  onFinishCheck: () => void;
  totals: { selisihHarga: number; selisihBarang: number; };
  isSaving: boolean;
}

const TABLE_HEADERS = [
  { name: 'NAMA', align: 'left' },
  { name: 'S.AWAL', align: 'right' },
  { name: 'H.AWAL', align: 'right' },
  { name: 'H.BARU', align: 'right' },
  { name: 'S.CEK', align: 'right' },
  { name: 'T.H.STOK', align: 'right' },
  { name: 'T.H.CEK', align: 'right' },
  { name: 'SELISIH HARGA', align: 'right' },
  { name: 'SELISIH BARANG', align: 'right' },
  { name: 'SATUAN', align: 'left' },
  { name: 'AKSI', align: 'center' }
];

const formatNumber = (value: number) => {
  if (isNaN(value)) return '0';
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
};

// --- Sub-Components ---

const DifferenceIndicator: React.FC<{ value: number; isCurrency?: boolean }> = ({ value, isCurrency = true }) => {
    const formattedValue = isCurrency ? formatNumber(value) : new Intl.NumberFormat('id-ID').format(value);
    if (value > 0) {
        return <span className="text-green-600 font-medium">+{formattedValue}</span>;
    }
    if (value < 0) {
        return <span className="text-red-600 font-medium">{formattedValue}</span>;
    }
    return <span className="text-black">{value}</span>;
};

const NumericInput: React.FC<{ value: number; onChange: (newValue: number) => void; "data-row"?: number; "data-col"?: string; }> = ({ value, onChange, ...props }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(parseInt(e.target.value, 10) || 0);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={value === 0 ? '' : value}
      onChange={handleChange}
      placeholder="0"
      className="w-20 bg-transparent p-0 text-right focus:ring-1 focus:ring-indigo-500 focus:bg-indigo-50 rounded"
      {...props}
    />
  );
};

const CurrencyInput: React.FC<{ value: number; onChange: (newValue: number) => void; "data-row"?: number; "data-col"?: string; }> = ({ value, onChange, ...props }) => {
    const [displayValue, setDisplayValue] = useState(() => value === 0 ? '' : formatNumber(value));

    useEffect(() => {
        const currentNumInState = parseInt(displayValue.replace(/\./g, ''), 10) || 0;
        if (value !== currentNumInState) {
            setDisplayValue(value === 0 ? '' : formatNumber(value));
        }
    }, [value]);

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/\./g, '');
        setDisplayValue(rawValue);
        e.target.select();
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        const numValue = parseInt(rawValue, 10) || 0;
        onChange(numValue);
        setDisplayValue(numValue === 0 ? '' : formatNumber(numValue));
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        setDisplayValue(rawValue);
    };

    return (
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="0"
        className="w-24 bg-transparent p-0 text-right focus:ring-1 focus:ring-indigo-500 focus:bg-indigo-50 rounded"
        {...props}
      />
    );
};


const TextInput: React.FC<{ value: string; onChange: (newValue: string) => void; widthClass?: string;}> = ({ value, onChange, widthClass="w-full" }) => {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${widthClass} bg-transparent p-0 focus:ring-1 focus:ring-indigo-500 focus:bg-indigo-50 rounded text-left font-semibold text-black`}
    />
  );
}


const ActionMenu: React.FC<{ onEdit: () => void; onDelete: () => void; }> = ({ onEdit, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="p-2 rounded-full hover:bg-slate-200 text-slate-700">
        <EllipsisVerticalIcon className="h-5 w-5" />
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-20">
          <div className="py-1">
            <button onClick={() => { onEdit(); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-3">
              <PencilIcon className="h-4 w-4" /> Ubah
            </button>
            <button onClick={() => { onDelete(); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3">
              <TrashIcon className="h-4 w-4" /> Hapus
            </button>
          </div>
        </div>
      )}
    </div>
  )
};


// --- Main Table Component ---

export const InventoryTable: React.FC<InventoryTableProps> = ({ inventory, storeInfo, partnerInfo, onItemChange, onAddNewItem, onEditItem, onDeleteItem, onImportInventory, onFinishCheck, totals, isSaving }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const handleExport = () => {
    const headers = [
        'id', 'NAMA', 'S.AWAL', 'H.AWAL', 'H.BARU', 'S.CEK',
        'T.H.STOK', 'T.H.CEK', 'SELISIH HARGA', 'SELISIH BARANG', 'SATUAN'
    ];

    const dataToExport = inventory.map((item, index) => {
        const rowIndex = index + 2; // Excel rows are 1-based, plus a header row
        const sAwal = `C${rowIndex}`;
        const hAwal = `D${rowIndex}`;
        const hBaru = `E${rowIndex}`;
        const sCek = `F${rowIndex}`;
        const thStok = `G${rowIndex}`;
        const thCek = `H${rowIndex}`;

        const hargaHitung = `IF(${hBaru}>0,${hBaru},${hAwal})`;
        // This condition checks if H.BARU or S.CEK have data in Excel.
        const checkCondition = `OR(${hBaru}>0, ${sCek}>0)`;

        return [
            item.id,
            item.nama,
            item.sAwal,
            item.hAwal,
            item.hBaru, // Editable field
            item.sCek,  // Editable field
            // These formulas will result in a blank cell unless the condition is met.
            { t: 'n', f: `IF(${checkCondition}, ${sAwal}*(${hargaHitung}), "")` }, // T.H.STOK
            { t: 'n', f: `${sCek}*(${hargaHitung})` },                             // T.H.CEK (unchanged as per original logic)
            { t: 'n', f: `IF(${checkCondition}, ${thCek}-${thStok}, "")` },       // SELISIH HARGA
            { t: 'n', f: `IF(${checkCondition}, ${sCek}-${sAwal}, "")` },         // SELISIH BARANG
            item.satuan
        ];
    });

    const finalData = [headers, ...dataToExport];
    const worksheet = XLSX.utils.aoa_to_sheet(finalData);

    // Apply number formatting to relevant columns
    const numberFormat = '#,##0';
    for (let i = 1; i < finalData.length; i++) { // Start from row 2 (index 1)
        worksheet[XLSX.utils.encode_cell({r: i, c: 3})].z = numberFormat; // H.AWAL
        worksheet[XLSX.utils.encode_cell({r: i, c: 4})].z = numberFormat; // H.BARU
        worksheet[XLSX.utils.encode_cell({r: i, c: 6})].z = numberFormat; // T.H.STOK
        worksheet[XLSX.utils.encode_cell({r: i, c: 7})].z = numberFormat; // T.H.CEK
        worksheet[XLSX.utils.encode_cell({r: i, c: 8})].z = numberFormat; // SELISIH HARGA
    }

    worksheet['!cols'] = [
        { wch: 8 },   // id
        { wch: 40 },  // NAMA
        { wch: 10 },  // S.AWAL
        { wch: 15 },  // H.AWAL
        { wch: 15 },  // H.BARU
        { wch: 10 },  // S.CEK
        { wch: 15 },  // T.H.STOK
        { wch: 15 },  // T.H.CEK
        { wch: 15 },  // SELISIH HARGA
        { wch: 15 },  // SELISIH BARANG
        { wch: 10 },  // SATUAN
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventaris");
    
    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `inventaris_opname_${today}.xlsx`);
  };


  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as any[];

        // Normalize header keys from Excel ('S.CEK') to camelCase ('sCek') to match application state
        const normalizedJson = json.map(row => {
            const newRow: { [key: string]: any } = {};
            for (const key in row) {
                if (Object.prototype.hasOwnProperty.call(row, key)) {
                    // Converts 'S.CEK' to 'sCek', 'H.BARU' to 'hBaru', etc.
                    const normalizedKey = key.toLowerCase().replace(/\./g, '_').replace(/_([a-z])/g, (g) => g[1].toUpperCase());
                    newRow[normalizedKey] = row[key];
                }
            }
            return newRow;
        });

        onImportInventory(normalizedJson);
      } catch (error) {
        console.error("Error parsing Excel file:", error);
        alert("Gagal memproses file Excel. Pastikan formatnya benar.");
      } finally {
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
      }
    };
    reader.onerror = () => {
        alert('Gagal membaca file.');
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }
    reader.readAsArrayBuffer(file);
  };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const navigableKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        if (!navigableKeys.includes(e.key)) return;

        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' || !target.hasAttribute('data-row') || !target.hasAttribute('data-col')) {
            return;
        }

        e.preventDefault();

        let currentRow = parseInt(target.getAttribute('data-row')!, 10);
        let currentCol = target.getAttribute('data-col')!;
        const maxRows = inventory.length;

        switch (e.key) {
            case 'ArrowUp':
                currentRow = Math.max(0, currentRow - 1);
                break;
            case 'ArrowDown':
                currentRow = Math.min(maxRows - 1, currentRow + 1);
                break;
            case 'ArrowLeft':
                if (currentCol === 'sCek') currentCol = 'hBaru';
                break;
            case 'ArrowRight':
                if (currentCol === 'hBaru') currentCol = 'sCek';
                break;
            default:
                return;
        }

        const nextSelector = `input[data-row="${currentRow}"][data-col="${currentCol}"]`;
        const nextEl = tableContainerRef.current?.querySelector(nextSelector) as HTMLInputElement | null;
        
        if (nextEl) {
            nextEl.focus();
            nextEl.select();
        }
    };

  return (
    <div className="overflow-x-auto" ref={tableContainerRef} onKeyDown={handleKeyDown}>
      <table className="w-full text-sm text-black table-auto">
        <thead className="text-xs text-black uppercase bg-slate-100" style={{ fontWeight: 600 }}>
          <tr>
            {TABLE_HEADERS.map((header) => (
              <th key={header.name} scope="col" className={`px-4 py-4 whitespace-nowrap text-${header.align}`}>
                {header.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {inventory.map((item, index) => {
            const isNewItem = item.sAwal === 0 && item.hAwal === 0;
            const isHargaBaruEntered = item.hBaru !== 0;
            const isStokCekEntered = item.sCek !== 0;
            
            const isEdited = isHargaBaruEntered || isStokCekEntered || isNewItem;

            const hargaUntukPerhitungan = isHargaBaruEntered ? item.hBaru : item.hAwal;
            
            const thStok = item.sAwal * (isHargaBaruEntered ? item.hBaru : item.hAwal);
            const thCek = item.sCek * hargaUntukPerhitungan;
            
            const selisihHarga = thCek - thStok;
            const selisihBarang = item.sCek - item.sAwal;
            
            return (
              <tr key={item.id} className={`border-b last:border-b-0 transition-colors duration-150 ${isNewItem ? 'bg-indigo-50' : 'bg-white hover:bg-slate-50'}`}>
                <th scope="row" className="px-4 py-3 font-medium text-black text-left">
                  {isNewItem ? (
                    <TextInput 
                      value={item.nama}
                      onChange={(val) => onItemChange(item.id, 'nama', val)}
                    />
                  ) : (
                    item.nama
                  )}
                </th>
                <td className="px-4 py-3 text-right text-black">{formatNumber(item.sAwal)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-black">{formatNumber(item.hAwal)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                   <CurrencyInput
                      value={item.hBaru}
                      onChange={(val) => onItemChange(item.id, 'hBaru', val)}
                      data-row={index}
                      data-col="hBaru"
                    />
                </td>
                <td className="px-4 py-3 text-right">
                   <NumericInput
                      value={item.sCek}
                      onChange={(val) => onItemChange(item.id, 'sCek', val)}
                      data-row={index}
                      data-col="sCek"
                    />
                </td>
                <td className={`px-4 py-3 text-right whitespace-nowrap transition-colors duration-200 ${isHargaBaruEntered ? 'text-black font-medium' : 'text-slate-400'}`}>
                  {formatNumber(thStok)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap font-semibold text-black">
                  {isEdited ? formatNumber(thCek) : <span className="text-slate-400">-</span>}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {isEdited ? <DifferenceIndicator value={selisihHarga} /> : <span className="text-slate-400">-</span>}
                </td>
                <td className="px-4 py-3 text-right">
                   {isEdited ? <DifferenceIndicator value={selisihBarang} isCurrency={false}/> : <span className="text-slate-400">-</span>}
                </td>
                <td className="px-4 py-3 text-left">
                  {isNewItem ? (
                      <TextInput
                        value={item.satuan}
                        onChange={(val) => onItemChange(item.id, 'satuan', val)}
                        widthClass="w-20"
                      />
                  ) : (
                    <span className="text-black">{item.satuan}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  <ActionMenu onEdit={() => onEditItem(item)} onDelete={() => onDeleteItem(item.id)} />
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="text-black text-sm">
            <tr className="border-t-2 border-slate-300 bg-slate-100 font-bold uppercase">
                <td colSpan={7} className="px-4 py-3 text-right">
                    {totals.selisihHarga >= 0 ? 'Total Surplus' : 'Total Defisit'}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                    <DifferenceIndicator value={totals.selisihHarga} />
                </td>
                <td className="px-4 py-3 text-right">
                    <DifferenceIndicator value={totals.selisihBarang} isCurrency={false}/>
                </td>
                <td colSpan={2} />
            </tr>

            {storeInfo && partnerInfo && totals.selisihHarga > 0 && (
                <>
                    <tr className="bg-slate-100 font-semibold">
                        <td colSpan={7} className="px-4 pt-2 pb-1 text-right text-slate-600 italic">
                            Bagian Warung ({storeInfo.percentage}%)
                        </td>
                        <td className="px-4 pt-2 pb-1 text-right whitespace-nowrap text-green-700">
                            {formatNumber(totals.selisihHarga * (storeInfo.percentage / 100))}
                        </td>
                        <td colSpan={3} />
                    </tr>
                    {partnerInfo.map(p => (
                        <tr key={p.id} className="bg-slate-100 font-semibold">
                            <td colSpan={7} className="px-4 py-1 text-right text-slate-600 italic">
                                Bagian Mitra {p.partnerName} ({p.percentage}%)
                            </td>
                            <td className="px-4 py-1 text-right whitespace-nowrap text-green-700">
                                {formatNumber(totals.selisihHarga * (p.percentage / 100))}
                            </td>
                            <td colSpan={3} />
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
                        <tr key={p.id} className="bg-slate-100 font-semibold">
                            <td colSpan={7} className="px-4 py-1 text-right text-slate-600 italic">
                                Tanggungan Mitra {p.partnerName}
                            </td>
                            <td className="px-4 py-1 text-right whitespace-nowrap text-red-700">
                                {formatNumber(partnerDefisit)}
                            </td>
                            <td colSpan={3} />
                        </tr>
                        );
                    })}
                </>
            )}

            <tr className="bg-slate-50 font-normal normal-case">
              <td colSpan={11} className="px-4 py-3">
                <div className="flex items-center gap-x-6 gap-y-2 flex-wrap">
                    <button 
                      onClick={onAddNewItem}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      <PlusIcon className="h-5 w-5" />
                      Barang Baru
                    </button>
                    <button 
                      onClick={handleExport}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      <ArrowUpTrayIcon className="h-5 w-5" />
                      Ekspor ke Excel
                    </button>
                     <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".xlsx, .xls"
                        className="hidden"
                        aria-hidden="true"
                      />
                      <button 
                        onClick={handleImportClick}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <ArrowDownTrayIcon className="h-5 w-5" />
                        Impor dari Excel
                      </button>
                      <button 
                        onClick={onFinishCheck}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-green-600 hover:text-green-800 transition-colors disabled:opacity-50 disabled:cursor-wait"
                      >
                        <DocumentCheckIcon className={`h-5 w-5 ${isSaving ? 'animate-spin' : ''}`} />
                        {isSaving ? 'Menyimpan...' : 'Selesai Cek'}
                      </button>
                </div>
              </td>
            </tr>
        </tfoot>
      </table>
    </div>
  );
};