export async function photo():Promise<string|undefined>{
  const file=document.createElement('input');
  file.type='file'; file.accept='image/jpeg,image/webp,image/png';
  return new Promise((resolve,reject)=>{
    file.oncancel=()=>resolve(undefined);
    file.onchange=async()=>{
      try{
        if(!file.files?.length)return resolve(undefined);
        const bitmap=await createImageBitmap(file.files[0]);
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=256;
        const side=Math.min(bitmap.width,bitmap.height);
        canvas.getContext('2d')!.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);
        bitmap.close();
        resolve(canvas.toDataURL('image/jpeg',0.8));
      }catch(e){reject(e)}
    };
    file.click();
  });
}
