import {test,expect} from '@playwright/test';
import fs from 'node:fs';
for(const width of [360,1440])test('NFR-USA-02 '+width,async({page})=>{
 await page.setViewportSize({width,height:850});
 await page.goto('/login');
 await page.getByLabel('Email').fill('mahasiswa@demo.test');
 await page.locator('#password').fill('EventKuDemo123!');
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Beranda akun'})).toBeVisible();
 await page.goto('/');
 await page.evaluate(()=>{window.steps=[];document.addEventListener('click',e=>window.steps.push([location.pathname,e.target.closest('a,button')?.innerText]),true)});
 await page.getByRole('link',{name:/Jelajahi event/i}).first().click();
 await page.getByRole('article').filter({hasText:'Workshop Desain Produk'}).getByRole('link',{name:'Lihat detail'}).click();
 await page.getByRole('button',{name:'Daftar Event',exact:true}).click();
 await expect(page.getByText('Pendaftaran berhasil.',{exact:true})).toBeVisible();
 const steps=await page.evaluate(()=>window.steps);
 expect(steps).toHaveLength(3);
 console.log(width,JSON.stringify(steps));
 const dir=process.env.PROOF_DIR;
 if(dir){
 fs.writeFileSync(dir+'/clicks-'+width+'.json',JSON.stringify({width,steps,start:'signed-in demo student',confirmation:'Pendaftaran berhasil.'},null,2));
 await page.screenshot({path:dir+'/clicks-'+width+'.png',fullPage:true})}
 await page.goto('/mahasiswa/pendaftaran');
 const item=page.getByRole('listitem').filter({hasText:'Workshop Desain Produk'});
 await item.getByRole('button',{name:/Batalkan/}).click();
 await item.getByRole('button',{name:/Ya, batalkan/}).click();
 await expect(page.getByText(/Pendaftaran berhasil dibatalkan/)).toBeVisible();
});
