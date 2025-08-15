// --- Google Sheets API Service ---
// Fungsi-fungsi di bawah ini dikosongkan untuk menonaktifkan fitur tanpa menyebabkan error pada aplikasi.
// Mereka mengembalikan Promise kosong agar tidak mengganggu alur program yang mungkin memanggilnya.

const API_BASE_URL = "https://sheets.googleapis.com/v4/spreadsheets";

/**
 * Creates a new Google Sheet. (DISABLED)
 */
export const createSpreadsheet = async (accessToken: string, title: string): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> => {
    console.warn("createSpreadsheet function is disabled.");
    return Promise.resolve({ spreadsheetId: '', spreadsheetUrl: '' });
};

/**
 * Writes data to a specific range in a Google Sheet. (DISABLED)
 */
export const writeToSheet = async (accessToken: string, spreadsheetId: string, values: (string | number)[][], sheetName: string): Promise<any> => {
    console.warn("writeToSheet function is disabled.");
    return Promise.resolve();
};

/**
 * Gets all data from a specific sheet. (DISABLED)
 */
export const getSheetData = async (accessToken: string, spreadsheetId: string, sheetName: string): Promise<{values: any[][]}> => {
     console.warn("getSheetData function is disabled.");
     return Promise.resolve({ values: [] });
};


/**
 * Updates multiple ranges in a sheet. (DISABLED)
 */
export const batchUpdateSheet = async (accessToken: string, spreadsheetId: string, data: any[]): Promise<any> => {
    console.warn("batchUpdateSheet function is disabled.");
    return Promise.resolve();
};

/**
 * Appends new rows of data to a sheet. (DISABLED)
 */
export const appendToSheet = async (accessToken: string, spreadsheetId: string, sheetName: string, values: any[][]): Promise<any> => {
    console.warn("appendToSheet function is disabled.");
    return Promise.resolve();
};