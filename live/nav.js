/* The list of live pages, for the picker in the header. */
const PAGES=[['index.html','Steer the snake'],['tastes.html','What a stone tastes like'],['draw.html','Choosing a spot'],['tracks.html','The two-word snake'],['scent.html','Scent on the scales'],['light.html','Lighter ground']];
{const s=document.querySelector('#pages'),here=location.pathname.split('/').pop()||'index.html';
 PAGES.forEach(([f,t])=>s.append(new Option(t,f,false,f===here)));s.onchange=()=>{location.href=s.value}}
