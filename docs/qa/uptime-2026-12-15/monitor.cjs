const fs=require('node:fs'),path=require('node:path')
const duration=Number(process.argv[2]||10)
if(!Number.isInteger(duration)||duration<1||duration>180) throw Error('Durasi 1–180 menit')
const t=Date.now(),iso=x=>new Date(x).toISOString(),dir=path.join(__dirname,iso(t).replace(/[:.]/g,'-'))
fs.mkdirSync(dir)
const write=(name,obj)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(obj,null,2))
const site='https://eventku-ukwms.vercel.app'
const tests=[
 ['/events',s=>s.includes('id="root"')&&s.includes('type="module"')],
 ['/health',s=>JSON.parse(s).status==='ok'],
 ['/api/v1/categories',s=>{const d=JSON.parse(s).data;return Array.isArray(d)&&d.length>0&&d.every(c=>c.categoryId&&c.name)}]]
const n=duration*12, interval=5000
write('rencana.json',{site,start:iso(t),end:iso(t+n*interval),n,interval,timeout:4500,paths:tests.map(a=>a[0]),target:99})
async function probe([url,check]){
 const a=Date.now(),x={url,ok:false}
 try{const r=await fetch(site+url,{signal:AbortSignal.timeout(4500),redirect:'error',cache:'no-store'})
 x.status=r.status;x.ok=r.status===200&&!!check(await r.text())
 }catch(e){x.error=e.cause?.code||e.name}
 return {...x,ms:Date.now()-a}
}
;(async()=>{
 let ok=0,missing=0
 for(let i=0;i<n;i++){
  const at=t+i*interval
  await new Promise(r=>setTimeout(r,Math.max(0,at-Date.now())))
  const now=Date.now(),late=now-at>1000
  const results=late?[]:await Promise.all(tests.map(probe))
  const success=!late&&results.every(a=>a.ok)
  if(late)missing++
  if(success)ok++
  fs.appendFileSync(path.join(dir,'log.jsonl'),JSON.stringify({i,at:iso(now),late,success,results})+'\n')
 }
 await new Promise(r=>setTimeout(r,Math.max(0,t+n*interval-Date.now())))
 const rate=(100*ok/n).toFixed(2),status=missing?'Tidak lengkap':ok*100>=99*n?'Memenuhi target sampel':'Di bawah target'
 write('hasil.json',{start:iso(t),end:iso(Date.now()),ok,missing,n,rate,status})
 const w=x=>new Date(x).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})
 fs.writeFileSync(path.join(dir,'Ringkasan.md'),`# NFR-REL-01 · Pemantauan produksi EventKu

${w(t)} sampai ${w(t+n*interval)} WIB. Durasi ${duration} menit. Tidak ada interval yang dikecualikan.

**${status}**. Sebanyak ${ok} dari ${n} putaran berhasil (${rate}%). Putaran terlewat sebanyak ${missing}.

Setiap lima detik, satu klien memeriksa halaman /events, respons /health dan data kategori /api/v1/categories melalui ${site}. Setiap putaran memerlukan ketiga respons HTTP 200 dengan isi yang sesuai dalam batas 4,5 detik, tanpa percobaan ulang. Putaran terlambat lebih dari satu detik ditandai terlewat dan tetap masuk penyebut.

Target sampel sebesar 99%. Hasil terbatas pada waktu pengamatan ini. Halaman diperiksa melalui HTML tanpa menjalankan JavaScript. Gangguan di antara sampel mungkin tidak terdeteksi. Hasil ini tidak membuktikan ketersediaan selama UAT sebelumnya.`)
 console.log(dir,ok,n,status)
})()
