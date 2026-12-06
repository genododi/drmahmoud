import * as sharedApp from './index-CzH0q5No.js';
import {reportBlocks} from './clinical-model.mjs';
import {A5_PRINT_LAYOUT} from './print-layout.mjs';
const currentSuite=()=>{if(!sharedApp.clinicalPrintSuite)throw new Error('Save your work, then reload the EMR to use the updated print layout.');return sharedApp.clinicalPrintSuite;};
const escape=value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
export const reportNeedsHtmlExport=()=>false;
export const printReportHtml=(record,patient,options={})=>currentSuite().reportPDF(record,patient,{...options,forPrint:true});
export const downloadReportHtml=(record,patient,options={})=>currentSuite().reportPDF(record,patient,{...options,forPrint:false});
export function buildReportPrintHtml(record,patient,options={}){
  const ar=options.isArabic||record.language==='ar',name=typeof patient==='string'?patient:patient?.name||patient?.patientName||'';
  return `<!doctype html><html lang="${ar?'ar':'en'}" dir="${ar?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${escape(record.title||'Medical report')}</title><style>@page{size:A5;margin:14mm ${A5_PRINT_LAYOUT.right}mm 23mm ${A5_PRINT_LAYOUT.left}mm}body{margin:0;font:11pt/1.65 system-ui,sans-serif;color:#172b3a}h1{font-size:16pt}h2{font-size:11pt;break-after:avoid}section{margin:6mm 0}p{white-space:pre-wrap;overflow-wrap:anywhere;orphans:3;widows:3}</style></head><body><header><h1>${escape(record.title||'Medical report')}</h1><p>${escape(name)} · ID: ${escape(patient?.id||record.patientId||'')} · ${escape(options.documentDate||record.date||'')}</p></header>${reportBlocks(record).map(block=>`<section>${block.title?`<h2>${escape(block.title)}</h2>`:''}<p>${escape(block.body)}</p></section>`).join('')}</body></html>`;
}
