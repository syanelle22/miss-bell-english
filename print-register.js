import {finalLM,finalMain} from './final-model.js?v=6.2';
import {zipWorkbook} from './excel-export.js?v=6.2';

const xml = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function registerParts(template,state,roster,classId,semester,year) {
  const parts = {...template};
  const rows = roster.map((student,index) => {
    const row = index + 8;
    const prefix = student.id + '|' + semester + '|';
    const grades = [
      ...[1,2,3,4].map(lm => finalLM(state,student.id,classId,semester,lm)),
      state.main[prefix+'mid1'],state.main[prefix+'mid2'],finalMain(state,student.id,semester,'end')
    ];
    const numeric = (col,value) => typeof value === 'number'
      ? `<c r="${col}${row}" s="4"><v>${value}</v></c>`
      : `<c r="${col}${row}" s="4"/>`;
    const name = `<c r="B${row}" s="5" t="inlineStr"><is><t>${xml(student.name)}</t></is></c>`;
    return `<row r="${row}" ht="${Math.max(24,Math.ceil(student.name.length/35)*17)}" customHeight="1">${numeric('A',index+1)}${name}${grades.map((v,i)=>numeric('CDEFGHI'[i],v)).join('')}</row>`;
  });
  const last = roster.length+7;
  const labels = {TITLE:'DAFTAR NILAI SEMESTER '+(semester===1?'I':'II'), CLASS:classId,YEAR:year};
  parts['xl/sharedStrings.xml']=parts['xl/sharedStrings.xml'].replace(/<t>(TITLE|CLASS|YEAR)<\/t>/g,(_,key)=>'<t>'+xml(labels[key])+'</t>');
  parts['xl/worksheets/sheet1.xml']=parts['xl/worksheets/sheet1.xml'].replace(/<row r="8"[^>]*>.*?<\/row>/,()=>rows.join('')).replace('ref="A1:I8"',`ref="A1:I${last}"`);
  parts['xl/workbook.xml']=parts['xl/workbook.xml'].replace('$I$8',()=>'$I$'+last);
  return parts;
}

export async function downloadRegister(state,roster,classId,semester,year) {
  const response = await fetch(new URL('./print-template.json?v=6.2',import.meta.url));
  if (!response.ok) throw new Error('Could not load the print template.');
  const parts = registerParts(await response.json(),state,roster,classId,semester,year);
  const blob = new Blob([zipWorkbook(parts)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href=url;
  link.download=`Daftar-Nilai-English-${classId}-Semester-${semester}-${year.replace(/[^\w-]/g,'-')}.xlsx`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
