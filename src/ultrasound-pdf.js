/* Local PDF rasterization. No file is uploaded. Provision reviewed same-origin PDF.js first. */
(function(root){'use strict';
 async function rasterize(file,cancelled=()=>false,loader=()=>import('../vendor/pdfjs/pdf.mjs')){
  if(!file||file.size>15000000)throw Error('pdf_size');let lib;try{lib=await loader()}catch{throw Error('pdf_unavailable')}
  if(cancelled())throw Error('cancelled');
  // Relative URL from document root (script is in src/).
  lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.mjs',document.baseURI).href;
  const bytes=new Uint8Array(await file.arrayBuffer());if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('pdf_format');
  const task=lib.getDocument({data:bytes,isEvalSupported:false,enableXfa:false,disableFontFace:true,disableAutoFetch:true,disableStream:true,useSystemFonts:false});let doc;
  try{doc=await task.promise;if(cancelled())throw Error('cancelled');if(doc.numPages<1||doc.numPages>4)throw Error('pdf_pages');const out=[];
   for(let n=1;n<=doc.numPages;n++){if(cancelled())throw Error('cancelled');const page=await doc.getPage(n);const v=page.getViewport({scale:1});if(!Number.isFinite(v.width)||!Number.isFinite(v.height)||v.width<=0||v.height<=0)throw Error('pdf_size');const viewport=page.getViewport({scale:Math.min(3,2000/Math.max(v.width,v.height))});const c=document.createElement('canvas');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);if(c.width<32||c.height<32)throw Error('pdf_size');try{await page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport,background:'#fff'}).promise;if(cancelled())throw Error('cancelled');const b=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.92));if(!b)throw Error('pdf_image');out.push(new File([b],`page-${n}.jpg`,{type:'image/jpeg'}));}finally{c.width=c.height=1;page.cleanup?.()}}
   return out;
  }finally{await task.destroy()}
 }
 root.rc401PDF=Object.freeze({rasterize});
})(globalThis);
