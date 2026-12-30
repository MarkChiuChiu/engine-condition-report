/* 9 MB adaptive photo reports, completeness review and original-photo zoom. */
(()=>{
 const LIMIT=9000000, SOFT_LIMIT=8850000, VERSION='2026/12/01';
 const deck=typeof translatePhoto==='function' && typeof areaFor==='function';
 const existingRender=render;
 const getItems=p=>deck?p[2]:p[1];
 const getInfo=x=>deck?{zh:translatePhoto(x),en:x}:{zh:x[0],en:x[1]};
 const getSlot=(p,i)=>state.slots[`${p}-${i}`]||{};
 const reportName=()=>deck?'QUARTERLY DECK CONDITION PHOTO REPORT':APP.reportTitle;
 const vesselPrefix=()=>{
   const name=String(state.meta.vessel||'').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').trim().replace(/[. ]+$/,'');
   return name ? Array.from(name).slice(0,100).join('')+'_' : '';
 };
 const fileName=()=>vesselPrefix()+(deck?'deck-condition-report.pdf':APP.db+'.pdf');
 backup=function(){
   const format=deck?'deck-photo-report-v1':APP.db;
   const suffix=deck?'deck-report-backup-'+localNow().slice(0,10)+'.json':APP.db+'-backup.json';
   const blob=new Blob([JSON.stringify({format,exported:new Date().toISOString(),state})],{type:'application/json'});
   const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=vesselPrefix()+suffix;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 const reportView=()=>current===tabs[tabs.length-1];
 const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function makeChecklist(){
   const host=document.getElementById('content'); if(!host||!reportView())return;
   let missing=[], noTime=[], conflict=[];
   pages.forEach((page,p)=>getItems(page).forEach((item,i)=>{
     let s=getSlot(p,i), info=getInfo(item), data={p,i,info};
     if(!s.image&&!s.na)missing.push(data);
     if(s.image&&!s.time)noTime.push(data);
     if(s.image&&s.na)conflict.push(data);
   }));
   const list=(arr)=>arr.map(x=>`<li>第 ${x.p+1} 頁 / Page ${x.p+1} · ${escapeText(x.info.zh)}<br><small>${escapeText(x.info.en)}</small></li>`).join('');
   const section=document.createElement('section');section.className='card';section.id='qualityChecklist';
   section.innerHTML=`<h2>缺漏清單 / COMPLETENESS CHECK</h2><p>未拍攝 / Missing photos: <strong>${missing.length}</strong>　｜　照片缺少時間 / Missing photo times: <strong>${noTime.length}</strong>　｜　照片與 N/A 同時存在 / Photo and N/A: <strong>${conflict.length}</strong></p>${missing.length?`<details><summary>查看未拍攝位置 / View missing photos (${missing.length})</summary><ol>${list(missing)}</ol></details>`:''}${noTime.length?`<details><summary>查看缺少拍攝時間 / View missing times (${noTime.length})</summary><ol>${list(noTime)}</ol></details>`:''}${conflict.length?`<details><summary>查看照片與 N/A 衝突 / View conflicts (${conflict.length})</summary><ol>${list(conflict)}</ol></details>`:''}${!missing.length&&!noTime.length&&!conflict.length?'<p>所有適用項目均已填寫。 / All applicable positions are complete.</p>':''}<p>已標示 N/A 的空白位置不列入缺漏。 / Empty positions marked N/A are excluded.</p>`;
   host.append(section);
   const b=deck?document.querySelector('button[onclick="makePrint()"]'):document.getElementById('pdfButton');
   if(b)b.textContent='下載 PDF（9 MB 內） / Download PDF (max 9 MB)';
 }
 function zoomSetup(){document.querySelectorAll('img.photo').forEach(img=>{img.setAttribute('tabindex','0');img.setAttribute('role','button');img.setAttribute('aria-label','放大照片 / Enlarge photo');img.style.cursor='zoom-in';img.title='點擊放大 / Tap to enlarge'})}
 render=function(){existingRender();makeChecklist();zoomSetup()};
 function zoom(img){
   const old=document.getElementById('photoZoom');if(old)old.remove();
   let div=document.createElement('div');div.id='photoZoom';div.setAttribute('role','dialog');div.setAttribute('aria-modal','true');div.setAttribute('aria-label','照片放大 / Photo zoom');
   div.style.cssText='position:fixed;inset:0;z-index:30000;background:#111;color:#fff;display:flex;flex-direction:column;padding:12px;gap:8px';
   div.innerHTML='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><strong>照片放大 / Photo zoom</strong><button type="button" data-z="minus">－</button><span data-z="value">100%</span><button type="button" data-z="plus">＋</button><button type="button" data-z="close">關閉 / Close</button></div><div data-z="scroll" style="flex:1;overflow:auto;text-align:center;touch-action:pan-x pan-y pinch-zoom"><img alt="放大照片 / Enlarged photo" style="display:block;width:100%;max-width:none;height:auto;margin:auto"></div>';
   document.body.append(div);let image=div.querySelector('img'),level=1;image.src=img.src;let update=()=>{image.style.width=(level*100)+'%';div.querySelector('[data-z=value]').textContent=Math.round(level*100)+'%'};
   div.addEventListener('click',e=>{let a=e.target.dataset.z;if(a==='close')div.remove();if(a==='plus'){level=Math.min(4,level+.5);update()}if(a==='minus'){level=Math.max(.5,level-.5);update()}});div.querySelector('[data-z=close]').focus();
 }
 document.addEventListener('click',e=>{let image=e.target.closest?.('img.photo');if(image)zoom(image)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('photoZoom')?.remove();if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('img.photo')){e.preventDefault();zoom(e.target)}});
 function wrapped(ctx,text,width,max=4){
   const lines=[];let line='';for(const char of String(text??'')){if(char==='\n'){lines.push(line);line='';continue}let next=line+char;if(line&&ctx.measureText(next).width>width){lines.push(line.trim());line=char===' '?'':char}else line=next}
   if(line||!lines.length)lines.push(line.trim());if(lines.length>max){lines.length=max;lines[max-1]=lines[max-1].slice(0,-1)+'…'}return lines;
 }
 const imageOf=src=>new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('照片無法讀取 / Photo could not be read'));im.src=src});
 const canvasBlob=(c,type,q)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('圖片編碼失敗 / Image encoding failed')),type,q));
 function progress(title){let x=document.getElementById('pdfProgress');if(x)x.textContent=title}
 function overlay(){let d=document.createElement('div');d.id='pdfOverlay';d.setAttribute('role','status');d.style.cssText='position:fixed;inset:0;z-index:31000;background:#000b;color:white;display:grid;place-items:center;padding:20px;text-align:center';d.innerHTML='<div style="background:#fff;color:#19354b;border-radius:12px;padding:24px;max-width:400px"><h2>正在產生報告 / Creating report</h2><p id="pdfProgress">正在準備 / Preparing…</p><p>請保持網頁開啟。 / Please keep this page open.</p></div>';document.body.append(d);return d}
 async function makeBackground(page,p){
   const c=document.createElement('canvas');c.width=1240;c.height=1754;const ctx=c.getContext('2d');if(!ctx)throw Error('無法建立頁面 / Cannot create page');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#111';ctx.textAlign='center';ctx.font='bold 26px sans-serif';ctx.fillText(reportName(),620,58,1120);
   ctx.textAlign='left';ctx.font='22px sans-serif';ctx.fillText('Vessel name: '+(state.meta.vessel||''),65,105,670);ctx.fillText('Date: '+(state.meta.date||''),850,105,320);
   let items=getItems(page), rows=Math.ceil(items.length/2), step=deck?750:1500/rows, top0=deck?145:130, h=deck?730:step-15, imageHeight=deck?525:h-150, frames=[];
   for(let i=0;i<items.length;i++){
     let x=58+(i%2)*570,y=top0+Math.floor(i/2)*step,w=554,s=getSlot(p,i),info=getInfo(items[i]);ctx.strokeStyle='#aab3b0';ctx.strokeRect(x,y,w,h);
     if(s.image)frames.push({src:s.image,box:{x:x+12,y:y+12,w:w-24,h:imageHeight-20},page:p,position:i});
     else if(s.na){ctx.textAlign='center';ctx.font='24px sans-serif';ctx.fillStyle='#111';ctx.fillText('N/A',x+w/2,y+imageHeight/2)}
     ctx.textAlign='center';ctx.fillStyle='#111';ctx.font='20px sans-serif';let yy=y+imageHeight+28;
     for(const line of wrapped(ctx,info.zh,w-24,2)){ctx.fillText(line,x+w/2,yy,w-24);yy+=23}
     ctx.font='19px sans-serif';for(const line of wrapped(ctx,info.en,w-24,3)){ctx.fillText(line,x+w/2,yy,w-24);yy+=22}
     ctx.font='18px sans-serif';if(s.image){ctx.fillText('Photo date & time: '+(s.time||'NOT PROVIDED').replace('T',' '),x+w/2,yy,w-24);yy+=21}
     if(s.remark)for(const line of wrapped(ctx,'Remarks: '+s.remark,w-24,2)){ctx.fillText(line,x+w/2,yy,w-24);yy+=20}
   }
   ctx.textAlign='right';ctx.font='18px sans-serif';ctx.fillText('Version: '+VERSION+'   |   '+(p+1)+' / '+pages.length,1180,1725);
   let blob=await canvasBlob(c,'image/jpeg',.9),bytes=new Uint8Array(await blob.arrayBuffer());c.width=1;c.height=1;return {background:bytes,frames};
 }
 async function encodeFrame(frame,setting){
   let im=await imageOf(frame.src),box=frame.box,fit=Math.min(box.w/im.width,box.h/im.height),drawW=im.width*fit,drawH=im.height*fit;
   let width=Math.max(1,Math.min(im.width,Math.round(drawW*setting.scale))),height=Math.max(1,Math.round(im.height*width/im.width));
   const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d');if(!x)throw Error('無法建立照片 / Cannot create photo');x.fillStyle='#fff';x.fillRect(0,0,width,height);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(im,0,0,width,height);
   const b=await canvasBlob(c,'image/jpeg',setting.quality);let result={data:new Uint8Array(await b.arrayBuffer()),width,height,x:box.x+(box.w-drawW)/2,y:box.y+(box.h-drawH)/2,w:drawW,h:drawH};c.width=1;c.height=1;return result;
 }
 function makePdf(doc){
   const enc=new TextEncoder(),chunks=[],offset=[0];let size=0,next=3;const push=v=>{if(typeof v==='string')v=enc.encode(v);chunks.push(v);size+=v.length};
   const object=(n,parts)=>{offset[n]=size;push(n+' 0 obj\n');for(let p of parts)push(p);push('\nendobj\n')};
   const structure=doc.map(p=>{let page=next++,bg=next++,photos=p.photos.map(()=>next++),content=next++;return {page,bg,photos,content}});
   push('%PDF-1.4\n% Ship photo report\n');object(1,['<< /Type /Catalog /Pages 2 0 R >>']);object(2,['<< /Type /Pages /Count '+doc.length+' /Kids ['+structure.map(x=>x.page+' 0 R').join(' ')+'] >>']);
   doc.forEach((p,i)=>{let o=structure[i],refs='/Bg '+o.bg+' 0 R '+o.photos.map((n,j)=>'/Im'+j+' '+n+' 0 R').join(' ');object(o.page,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << '+refs+' >> >> /Contents '+o.content+' 0 R >>']);
     const image=(n,bytes,w,h)=>object(n,['<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n',bytes,'\nendstream']);
     image(o.bg,p.background,1240,1754);p.photos.forEach((im,j)=>image(o.photos[j],im.data,im.width,im.height));
     let commands='q\n595.28 0 0 841.89 0 0 cm\n/Bg Do\nQ\n';const sx=595.28/1240,sy=841.89/1754;
     p.photos.forEach((im,j)=>{const x=(im.x*sx).toFixed(3),y=((1754-im.y-im.h)*sy).toFixed(3),w=(im.w*sx).toFixed(3),h=(im.h*sy).toFixed(3);commands+=`q\n${w} 0 0 ${h} ${x} ${y} cm\n/Im${j} Do\nQ\n`});
     object(o.content,['<< /Length '+enc.encode(commands).length+' >>\nstream\n'+commands+'endstream']);
   });
   const xref=size;push('xref\n0 '+next+'\n0000000000 65535 f \n');for(let i=1;i<next;i++){if(!Number.isInteger(offset[i]))throw Error('PDF structure error');push(String(offset[i]).padStart(10,'0')+' 00000 n \n')}push('trailer\n<< /Size '+next+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');return new Blob(chunks,{type:'application/pdf'});
 }
 async function generate(){
   if(document.getElementById('pdfOverlay'))return;const cover=overlay();
   try{
     let prepared=[],backgroundBytes=0,frameCount=0;
     for(let i=0;i<pages.length;i++){progress(`準備頁面 / Preparing page ${i+1}/${pages.length}`);await new Promise(r=>setTimeout(r,0));let page=await makeBackground(pages[i],i);prepared.push(page);backgroundBytes+=page.background.length;frameCount+=page.frames.length}
     const levels=[{scale:2.4,quality:.88},{scale:2.2,quality:.78},{scale:2.0,quality:.68},{scale:1.8,quality:.6},{scale:1.6,quality:.52},{scale:1.4,quality:.45},{scale:1.2,quality:.36},{scale:1,quality:.28}];
     let output=null,used=null;
     for(let pass=0;pass<levels.length;pass++){
       let bytes=backgroundBytes,done=0,docs=[],tooLarge=false;
       for(let p=0;p<prepared.length&&!tooLarge;p++){
         const record={background:prepared[p].background,photos:[]};
         for(const frame of prepared[p].frames){progress(`最佳化照片 / Optimizing photos ${++done}/${frameCount}（${pass+1}/${levels.length}）`);await new Promise(r=>setTimeout(r,0));let img=await encodeFrame(frame,levels[pass]);bytes+=img.data.length;if(bytes>SOFT_LIMIT){tooLarge=true;break}record.photos.push(img)}docs.push(record);
       }
       if(!tooLarge){let pdf=makePdf(docs);if(pdf.size<=LIMIT){output=pdf;used=levels[pass];break}}
     }
     if(!output)throw Error('無法在目前照片下控制於 9 MB，請減少照片或分次製作。 / Cannot fit within 9 MB; reduce photos or create separate reports.');
     const a=document.createElement('a'),url=URL.createObjectURL(output);a.href=url;a.download=fileName();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
     cover.remove();alert(`PDF 已下載 / PDF downloaded: ${(output.size/1000000).toFixed(2)} MB\n照片畫質已依 9 MB 上限自動調整。 / Photo quality was adjusted to the 9 MB limit.`);
   }catch(e){cover.remove();alert('PDF 產生失敗，原有資料仍保留。 / PDF creation failed; your records remain unchanged.\n'+e.message)}
 }
 if(deck)makePrint=generate;else downloadPdf=generate;
})();
