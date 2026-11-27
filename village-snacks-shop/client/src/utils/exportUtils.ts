// src/utils/exportUtils.ts - Export helpers for PDF, Excel, and CSV
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function exportToCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows || rows.length === 0) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToExcel(filename: string, sheets: { name: string; data: Record<string, any>[] }[]) {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.data);
    XLSX.utils.book_append_sheet(workbook, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function generateClosingPDF(title: string, closingData: any, items: any[]) {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text(title, 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
  doc.text(`Employee: ${closingData.employee_name || 'N/A'} | Status: ${(closingData.status || '').toUpperCase()}`, 14, 34);

  // Financial summary block
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Expected Sales: INR ${Number(closingData.expected_sales_amount || 0).toFixed(2)}`, 14, 44);
  doc.text(`Actual Total Collected: INR ${Number(closingData.total_collected || 0).toFixed(2)}`, 14, 50);
  
  const diff = Number(closingData.difference || 0);
  const diffText = diff >= 0 ? `+INR ${diff.toFixed(2)} (Excess)` : `-INR ${Math.abs(diff).toFixed(2)} (Shortage)`;
  doc.setTextColor(diff < 0 ? 220 : 22, diff < 0 ? 38 : 101, diff < 0 ? 38 : 52);
  doc.text(`Closing Difference: ${diffText}`, 14, 56);

  // Table
  const tableData = items.map(item => [
    item.item_name || item.itemName,
    item.issued_quantity || item.issuedQuantity || 0,
    item.returned_quantity || item.returnedQuantity || 0,
    item.sold_quantity || item.soldQuantity || 0,
    `INR ${Number(item.selling_price || item.sellingPrice || 0).toFixed(2)}`,
    `INR ${Number(item.expected_sales_value || item.expectedSalesValue || 0).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: 64,
    head: [['Item Name', 'Issued', 'Returned', 'Sold', 'Unit Price', 'Expected Value']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [245, 158, 11] }
  });

  doc.save(`${title.replace(/\s+/g, '_')}.pdf`);
}
