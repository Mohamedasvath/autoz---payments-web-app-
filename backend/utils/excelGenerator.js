import ExcelJS from 'exceljs';

/**
 * Generates and streams a formatted Excel (.xlsx) report workbook.
 */
export async function streamReportExcel(res, payload) {
  const {
    companyName = 'Autoz Fleet',
    periodLabel = 'All Time',
    summary = { totalEarnings: 0, totalReceived: 0, pendingBalance: 0 },
    earnings = [],
    payments = [],
    ownerBreakdown = [],
    fileName = 'autoz-report.xlsx',
  } = payload;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = companyName;
  workbook.created = new Date();

  // Sheet 1: Summary
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 28 },
    { header: 'Value', key: 'value', width: 24 },
  ];
  summarySheet.addRows([
    { metric: 'Organization', value: companyName },
    { metric: 'Period', value: periodLabel },
    { metric: 'Total Earnings', value: summary.totalEarnings },
    { metric: 'Total Received', value: summary.totalReceived },
    { metric: 'Pending Balance', value: summary.pendingBalance },
    { metric: 'Earnings Count', value: earnings.length },
    { metric: 'Payments Count', value: payments.length },
  ]);
  styleHeaderRow(summarySheet.getRow(1));
  [4, 5, 6].forEach((rowIdx) => {
    summarySheet.getCell(`B${rowIdx}`).numFmt = '#,##0.00';
  });

  // Sheet 2: Owner Summary (if present)
  if (ownerBreakdown.length > 0) {
    const ownerSheet = workbook.addWorksheet('Owner Breakdown');
    ownerSheet.columns = [
      { header: 'Owner Name', key: 'name', width: 24 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Vehicle Number', key: 'vehicleNumber', width: 18 },
      { header: 'Total Earnings', key: 'totalEarnings', width: 18 },
      { header: 'Total Received', key: 'totalReceived', width: 18 },
      { header: 'Pending Balance', key: 'pendingBalance', width: 18 },
    ];
    ownerBreakdown.forEach((row) => {
      ownerSheet.addRow({
        name: row.name,
        email: row.email,
        vehicleNumber: row.vehicleNumber || '-',
        totalEarnings: row.totalEarnings,
        totalReceived: row.totalReceived,
        pendingBalance: row.pendingBalance,
      });
    });
    styleHeaderRow(ownerSheet.getRow(1));
    ['D', 'E', 'F'].forEach((col) => {
      ownerSheet.getColumn(col).numFmt = '#,##0.00';
    });
  }

  // Sheet 3: Earnings
  const earningsSheet = workbook.addWorksheet('Earnings');
  earningsSheet.columns = [
    { header: 'Date', key: 'dateString', width: 14 },
    { header: 'Owner Name', key: 'ownerName', width: 24 },
    { header: 'Vehicle', key: 'vehicle', width: 16 },
    { header: 'Amount', key: 'amount', width: 16 },
    { header: 'Description', key: 'description', width: 38 },
  ];
  earnings.forEach((item) => {
    earningsSheet.addRow({
      dateString: item.dateString,
      ownerName: item.ownerId?.name || '-',
      vehicle: item.ownerId?.vehicleNumber || '-',
      amount: item.amount,
      description: item.description || '',
    });
  });
  styleHeaderRow(earningsSheet.getRow(1));
  earningsSheet.getColumn('D').numFmt = '#,##0.00';

  // Sheet 4: Payments
  const paymentsSheet = workbook.addWorksheet('Payments');
  paymentsSheet.columns = [
    { header: 'Date', key: 'dateString', width: 14 },
    { header: 'Owner Name', key: 'ownerName', width: 24 },
    { header: 'Vehicle', key: 'vehicle', width: 16 },
    { header: 'Method', key: 'method', width: 16 },
    { header: 'Amount', key: 'amount', width: 16 },
    { header: 'Transaction Ref', key: 'transactionRef', width: 22 },
    { header: 'Description', key: 'description', width: 32 },
  ];
  payments.forEach((item) => {
    paymentsSheet.addRow({
      dateString: item.dateString,
      ownerName: item.ownerId?.name || '-',
      vehicle: item.ownerId?.vehicleNumber || '-',
      method: item.method,
      amount: item.amount,
      transactionRef: item.transactionRef || '',
      description: item.description || '',
    });
  });
  styleHeaderRow(paymentsSheet.getRow(1));
  paymentsSheet.getColumn('E').numFmt = '#,##0.00';

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

  await workbook.xlsx.write(res);
  res.end();
}

function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: 'FF111827' } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFACC15' },
  };
  row.height = 22;
}
