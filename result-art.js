// Adapted from the family scorecard. All SVG shapes are local.
const makeIcon = (color,paths)=>'<svg width="36" height="36" viewBox="0 0 36 36" class="ico" fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.25" aria-hidden="true">'+paths+'</svg>';
function cards(c){
  return makeIcon(c,'<rect x="4" y="7.5" width="17" height="24" rx="3.5" transform="rotate(-12 12.5 19.5)" stroke="none" fill="'+c+'" fill-opacity=".56"/><rect x="11" y="3" width="20.5" height="28" rx="4" stroke="#07151c" stroke-width="2.2" fill="'+c+'"/>');
}
const wonder=makeIcon('#e6c69c','<path d="m2 12 16-9 16 9z" fill="#e6c69c" fill-opacity=".18"/><path d="M6 16h24M6 28h24M3 32h30M8 16v12m6.66-12v12m6.67-12v12M28 16v12"/><circle cx="18" cy="8.9" r="1" fill="#e6c69c" stroke="none"/>');
const progress=makeIcon('#79d5bf','<circle cx="18" cy="18" r="15" fill="#79d5bf" fill-opacity=".09"/><path d="M18 8.5 21 15l6.5 3-6.5 3-3 6.5-3-6.5-6.5-3 6.5-3z" fill="#79d5bf" fill-opacity=".55" stroke-width="1.6"/>');
const coins=makeIcon('#f3c467','<g fill="#f3c467" fill-opacity=".13"><path d="M3.5 22v5.5c0 3 5 5 11 5 5 0 9.5-1.5 10.7-4"/><path d="M3.5 16v6c0 3 5 5 11 5s11-2 11-5v-6"/><ellipse cx="14.5" cy="16" rx="11" ry="4.8"/><path d="M10 7.8v3.6M32 7.8v11c0 2-2.3 3.5-6.5 4.5M32 13.3c0 2.1-2.4 3.8-6.5 4.6"/><ellipse cx="21" cy="7.8" rx="11" ry="4.6"/></g>');
const shield=makeIcon('#fc9087','<path d="M18 2.8 31 8v8c0 7.3-6.5 13.4-13 17C11.5 29.4 5 23.3 5 16V8z" fill="#ef766e" fill-opacity=".13"/><path d="M18 7.3v20.3c4.2-2.7 8.6-7 8.6-12.4v-4.6z" stroke="none" fill="#fc9087" fill-opacity=".8"/>');
const laurel = '<svg class="wreath" aria-hidden="true" width="45" height="48" viewBox="0 0 45 48" fill="#e6ba70"><path d="M38 45C9 39 3 17 14 4" fill="none" stroke="#e6ba70" stroke-width="1.5"/><path d="M10 14Q9 5 18 1Q18 9 10 14M9 21Q2 18 4 8Q10 12 9 21M10 22Q12 13 21 12Q18 20 10 22M13 30Q4 30 1 20Q9 21 13 30M15 30Q14 22 22 18Q22 26 15 30M21 38Q12 40 6 33Q15 31 21 38M23 37Q18 31 24 24Q28 30 23 37M32 43Q25 49 15 43Q24 39 32 43M34 42Q26 38 29 30Q36 34 34 42"/></svg>';

export {laurel};
export const icons=[cards('#68adff'),cards('#71cf8e'),cards('#ffda63'),cards('#b397ff'),wonder,progress,coins,shield,
  makeIcon('#e7b48a','<path d="M2 14Q18-4 34 14ZM6 18v10m8-10v10m8-10v10m8-10v10M4 32h28"/>'),
  makeIcon('#b6baff','<path d="M2 31h32M6 27h24M9 23V12h18v11M18 3 3 10h30ZM15 13v10m6 0V13"/>'),
  makeIcon('#f5c677','<path d="m19 2-13 19h10l-2 13 16-20H19Z" fill="#f5c677" fill-opacity=".2"/>')
];

// The same vector badge is used on screen and in the share image.
export function medal(mode) {
  const army = mode === 'military';
  const tint = mode === 'senate' ? '#f7c983' : army ? '#fd9a7c' : '#76dfc3';
  const glyph = mode === 'senate' ?
    '<path d="M64 85 100 62l36 23ZM69 91h62M69 122h62M64 129h72M74 91v31m13-31v31m13-31v31m13-31v31m13-31v31" stroke-width="3" fill="#45331d"/><circle cx="100" cy="76" r="3" fill="#f7c983"/>' : army ?
    '<path d="m100 59 31 12v20q0 27-31 43-31-16-31-43V71Z" fill="#3a2323" stroke-width="3"/><path d="m100 68 23 9v14q0 21-23 34Z" fill="'+tint+'" stroke="none"/><path d="m100 68-23 9v14q0 21 23 34" opacity=".7"/>' :
    '<circle cx="100" cy="97" r="28" stroke-width="1.5"/><path d="m100 57 8 30 30 10-30 9-8 30-9-30-29-9 29-10Z" fill="#113536" stroke-width="2.5"/><path d="m100 57 8 30-8 10Zm0 40 38 0-30 9Zm0 0v39l-9-30Zm0 0H62l29-10Z" fill="'+tint+'" stroke="none"/><circle cx="100" cy="97" r="4" fill="#192d33"/>';
  const ticks = Array.from({length:48},(_,i)=>
    '<path transform="rotate('+i*7.5+' 100 97)" d="M100 35v'+(i%6===0?7:3)+'"/>').join('');
  return '<svg aria-hidden="true" width="200" height="190" viewBox="0 0 200 190" fill="none" xmlns="http://www.w3.org/2000/svg">'+
    '<g stroke="#d7af70"><circle cx="100" cy="97" r="68" opacity=".8"/><circle cx="100" cy="97" r="53" opacity=".5"/>'+
    '<g opacity=".8">'+ticks+'</g><path d="M18 97h12m140 0h12M100 16v12m0 138v11"/>'+
    '<path d="m100 10 4 8-4 8-4-8zm0 159 4 7-4 7-4-7zM11 97l7-4 7 4-7 4zm164 0 7-4 7 4-7 4z" fill="#e1bf80"/></g>'+
    '<g stroke="'+tint+'" stroke-linejoin="round" stroke-linecap="round">'+glyph+'</g></svg>';
}
