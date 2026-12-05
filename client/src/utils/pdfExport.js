import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { mergeConsecutiveClasses } from './routineHelpers';

export function downloadRoutinePdf({ batchSection, entries, version = '5.1' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(80, 90, 100);
  doc.text('Powered By CSE Department', 40, 42);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(13, 148, 136); // Teal-600
  doc.text('Daffodil International University', 40, 66);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Routine Version ${version}`, pageWidth - 40, 42, { align: 'right' });
  doc.text('DIU CSE Routine Hub', pageWidth - 40, 56, { align: 'right' });

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(`Class Schedule : ${batchSection}`, pageWidth / 2, 105, { align: 'center' });

  const merged = mergeConsecutiveClasses(entries);

  // Group rows by day for clean rowSpan
  const dayCounts = {};
  for (const item of merged) {
    dayCounts[item.day] = (dayCounts[item.day] || 0) + 1;
  }

  const seenDays = new Set();
  const bodyRows = merged.map((item) => {
    const courseText = `${item.course_name} - ${item.course_code}(${item.section_raw})`;
    const row = [];
    if (!seenDays.has(item.day)) {
      seenDays.add(item.day);
      row.push({
        content: item.day,
        rowSpan: dayCounts[item.day],
        styles: { valign: 'middle', halign: 'center', fontStyle: 'bold', fillColor: [248, 250, 252] },
      });
    }
    row.push(courseText);
    row.push({ content: item.time_slot, styles: { halign: 'center', valign: 'middle' } });
    row.push({ content: item.room, styles: { halign: 'center', valign: 'middle' } });
    row.push({ content: item.teacher_initial, styles: { halign: 'center', valign: 'middle', fontStyle: 'bold' } });
    return row;
  });

  autoTable(doc, {
    startY: 124,
    head: [['Day', 'Course', 'Time Slot', 'Room', 'Teacher']],
    body: bodyRows,
    theme: 'grid',
    headStyles: {
      fillColor: [13, 148, 136],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 10,
      cellPadding: 7,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [30, 41, 59],
      cellPadding: 6,
      lineColor: [203, 213, 225],
      lineWidth: 0.6,
    },
    columnStyles: {
      0: { cellWidth: 68 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 74 },
      3: { cellWidth: 82 },
      4: { cellWidth: 54 },
    },
    margin: { left: 36, right: 36 },
  });

  doc.save(`${batchSection}_Course_Information.pdf`);
}
