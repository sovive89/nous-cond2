// Optional bounded JPEG for direct response only. No metadata, URL or storage.
export const MAX_REFERENCE_JPEG_BYTES=256*1024;
const frames=new Set([0xc0,0xc1,0xc2]); // common 8-bit sequential/progressive JPEG
const segments=new Set([0xc4,0xdb,0xdd,0xda,...frames]);
export function referenceImageJpegBase64(image) {
 if(!(image instanceof Uint8Array)||image.length<16||image.length>MAX_REFERENCE_JPEG_BYTES)return null;
 const b=Buffer.from(image);
 if(b[0]!==0xff||b[1]!==0xd8||b[2]!==0xff||b.at(-2)!==0xff||b.at(-1)!==0xd9)return null;
 const parts=[b.subarray(0,2)];let p=2,frame=false,sawScan=false;
 while(p<b.length){
  const start=p;
  if(b[p++]!==0xff)return null;
  while(p<b.length&&b[p]===0xff)p++;
  const marker=b[p++];
  if(marker===0xd9){
   if(p!==b.length||!frame||!sawScan)return null; // no trailing data
   parts.push(Buffer.from([0xff,0xd9]));
   return Buffer.concat(parts).toString('base64');
  }
  const metadata=marker>=0xe0&&marker<=0xef||marker===0xfe; // strip APP/COM, including EXIF
  if(!metadata&&!segments.has(marker))return null;
  if(p+2>b.length)return null;
  const len=b.readUInt16BE(p),end=p+len;
  if(len<2||end>b.length)return null;
  if(frames.has(marker)){
   if(frame||len<8||b[p+2]!==8)return null;
   const height=b.readUInt16BE(p+3),width=b.readUInt16BE(p+5),components=b[p+7];
   if(!height||!width||height>2048||width>2048||![1,3].includes(components)||len!==8+3*components)return null;
   frame=true;
  }
  if(!metadata)parts.push(b.subarray(start,end));
  p=end;
  if(marker===0xda){
   if(!frame||len<6)return null;
   sawScan=true;
   const scanStart=p;
   // Preserve entropy bytes and stuffed/restart markers; resume at next segment.
   while(p<b.length){
    if(b[p]!==0xff){p++;continue;}
    const markStart=p++;
    while(p<b.length&&b[p]===0xff)p++;
    if(p>=b.length)return null;
    const scanMarker=b[p];
    if(scanMarker===0||scanMarker>=0xd0&&scanMarker<=0xd7){p++;continue;}
    p=markStart;break;
   }
   if(p>=b.length)return null;
   parts.push(b.subarray(scanStart,p));
  }
 }
 return null;
}
