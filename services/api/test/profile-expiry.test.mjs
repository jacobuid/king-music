import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worker,setup,seed,req} from './helpers.mjs'

test('expired or revoked profile access has an explicit code including adult endpoints',async()=>{
 const {db,env}=setup();seed(db)
 db.prepare('UPDATE profile_sessions SET expires=0 WHERE profile_id=?').run('adult')
 for(const path of ['/api/library','/api/playlists','/api/admin/imports']){
  const response=await worker.fetch(req(path),env);assert.equal(response.status,403);assert.equal((await response.json()).code,'PROFILE_ACCESS_EXPIRED')
 }
 const denied=await worker.fetch(req('/api/admin/imports',{profile:'kid'}),env);assert.equal(denied.status,403);assert.equal((await denied.json()).code,undefined)
 assert.equal((await worker.fetch(req('/api/profiles'),env)).status,200)
 db.close()
})
