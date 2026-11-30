import test from 'node:test'
import assert from 'node:assert/strict'
import {worker,setup,seed,req} from './helpers.mjs'

test('kids availability applies to selected new and reused imports, survives retries, and requires an adult',async t=>{
 const {db,env}=setup();seed(db);t.after(()=>db.close())
 db.prepare('UPDATE media SET youtube_video_id=? WHERE id=?').run('lmnopqrstuv','restricted')
 const old=globalThis.fetch;t.after(()=>globalThis.fetch=old)
 globalThis.fetch=async url=>String(url).endsWith('/playlist')?Response.json({tracks:[{videoId:'abcdefghijk',title:'New'},{videoId:'lmnopqrstuv',title:'Reused'},{videoId:'wxyzABCDE12',title:'Unselected'}]}):Response.json({queued:true})
 assert.equal((await worker.fetch(req('/api/admin/imports/song',{profile:'kid',body:{videoId:'abcdefghijk',kidsAllowed:true}}),env)).status,403)
 assert.equal((await worker.fetch(req('/api/admin/imports/song',{body:{videoId:'abcdefghijk',kidsAllowed:'true'}}),env)).status,400)
 assert.equal((await worker.fetch(req('/api/admin/imports/playlist',{body:{url:'PLabcdefghijk',selectedVideoIds:['abcdefghijk','lmnopqrstuv'],kidsAllowed:true}}),env)).status,202)
 let job=db.prepare('SELECT * FROM import_jobs').get();assert.equal(job.kids_allowed,1)
 assert.equal(db.prepare("SELECT kids_allowed FROM media WHERE id='restricted'").get().kids_allowed,1)
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM import_jobs WHERE video_id='wxyzABCDE12'").get().n,0)
 const callback=status=>worker.fetch(new Request('https://music.test/api/internal/music/'+job.id,{method:'POST',headers:{Authorization:'Bearer test-service'},body:JSON.stringify({status,duration:120})}),env)
 assert.equal((await callback('failed')).status,200)
 assert.equal((await worker.fetch(req(`/api/admin/imports/${job.id}/retry`,{body:{}}),env)).status,202)
 assert.equal((await callback('ready')).status,200)
 assert.equal(db.prepare('SELECT kids_allowed FROM media WHERE id=?').get(job.id).kids_allowed,1)
 const library=await(await worker.fetch(req('/api/library',{profile:'kid'}),env)).json();assert.ok(library.some(song=>song.id===job.id))
 await worker.fetch(req('/api/admin/imports/song',{body:{videoId:'abcdefghijk',kidsAllowed:false}}),env)
 assert.equal(db.prepare('SELECT kids_allowed FROM media WHERE id=?').get(job.id).kids_allowed,1)
})
