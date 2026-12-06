export const modules = [
  ['appointments', 'Appointments', '/secretary'],
  ['visits', 'Visits', '/patients'],
  ['examinations', 'Examinations', '/examinations'],
  ['glasses', 'Glasses', '/glasses'],
  ['medications', 'Medications', '/medications-treatments'],
  ['treatments', 'Treatments', '/medications-treatments'],
  ['investigations', 'Investigations', '/investigations'],
  ['labs', 'Labs', '/labs'],
  ['surgeries', 'Surgery', '/surgeries'],
  ['sampleRecords', 'Samples', '/comrec-operations'],
  ['insuranceApprovals', 'Approvals', '/insurance'],
  ['serviceInvoices', 'Invoices', '/comrec-operations'],
  ['dischargeSummaries', 'Discharge', '/comrec-operations'],
  ['reports', 'Reports', '/reports'],
];
export const queueStages = ['Booked', 'Arrived', 'Workup', 'Waiting for doctor', 'With doctor', 'Completed'];
export const sampleStages = ['Requested', 'Collected', 'Received', 'Processing', 'Completed', 'Rejected'];
export const readinessItems = ['Identity confirmed', 'Consent documented', 'Eye and procedure confirmed', 'Clinical clearance reviewed', 'Required investigations reviewed', 'Lens / equipment checked'];
export const recordDate = record => record.date || record.date_prescribed || record.dateScheduled || record.createdAt || '';
export const recordTitle = (type, record) => record.procedureName || record.itemName || record.panelType || record.subtypeName || record.title || record.name || record.reason || record.service || record.diagnosis || record.status || modules.find(m => m[0] === type)?.[1] || type;
export function patientTimeline(collections, patientId, visitId = '') {
  if (!patientId) return [];
  return modules.flatMap(([type, label, path]) => (collections[type] || [])
    .filter(r => !r._deleted && String(r.patientId) === String(patientId) && (!visitId || r.visitId === visitId || (type === 'visits' && r.id === visitId)))
    .map(record => ({ type, label, path:type==='visits'?'/patients/'+encodeURIComponent(patientId):path, record })))
    .sort((a,b) => recordDate(b.record).localeCompare(recordDate(a.record)));
}
export function linkedSample(orderType, order, patientId) {
  if (!['labs', 'investigations'].includes(orderType) || String(order.patientId) !== String(patientId)) throw new Error('Select an order for this patient.');
  return { patientId, visitId: order.visitId || '', sourceType: orderType, sourceRecordId: order.id,
    title: recordTitle(orderType, order), status: 'Requested', date: new Date().toISOString().slice(0,10), stageHistory: [{status:'Requested', at:new Date().toISOString()}] };
}
export function stageUpdate(record, status, allowed) {
  if (!allowed.includes(status)) throw new Error('Invalid workflow stage.');
  return { status, stageHistory:[...(record.stageHistory || []), {status, at:new Date().toISOString()}] };
}
export function linkedInvoice(type, source, amount) {
  const value = Number(amount);
  if (!source.patientId || !Number.isFinite(value) || value < 0 || String(amount).trim() === '') throw new Error('Enter a valid amount for a patient record.');
  return { patientId:source.patientId, visitId:source.visitId || '', sourceType:type, sourceRecordId:source.id,
    service:recordTitle(type, source), amount:value, payer:'Cash', status:'Draft', date:new Date().toISOString().slice(0,10) };
}
export function stockAvailability(items, surgeries) {
  return items.filter(item => !item._deleted).map(item => {
    const planned = surgeries.filter(s => !s._deleted && !['Cancelled','Completed'].includes(s.status))
      .flatMap(s => s.consumablePlan || []).filter(line => line.inventoryItemId === item.id)
      .reduce((sum,line) => sum + (Number(line.quantity) || 0), 0);
    return {...item, planned, available:Number(item.stock || 0) - planned};
  });
}
