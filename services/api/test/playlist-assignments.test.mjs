import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worker,setup,seed,req} from './helpers.mjs'
import {ownPlaylists} from '../../../apps/web/src/playlist-visibility.mjs'

test('adults assign and unassign shared playlists without changing creator, child restrictions or edit access',async()=>{
 const {db,env}=setup();seed(db);db.exec('PRAGMA foreign_keys=ON')
 const list=await(await worker.fetch(req('/api/playlists',{body:{name:'Bedtime',mediaIds:['safe','restricted']}}),env)).json()
 const path=`/api/playlists/${list.id}/assignments`
 assert.equal((await worker.fetch(req(path,{profile:'kid',body:{profileIds:['kid']}}),env)).status,403)
 for(const ids of [['foreign'],['adult'],['missing']])assert.equal((await worker.fetch(req(path,{body:{profileIds:ids}}),env)).status,404)
 assert.equal((await worker.fetch(req(path,{body:{profileIds:'kid'}}),env)).status,400)
 assert.equal((await worker.fetch(req(path,{user:'u2',profile:'foreign',body:{profileIds:[]}}),env)).status,404)
 assert.equal((await worker.fetch(req(path,{body:{profileIds:['kid','kid']}}),env)).status,200)
 let lists=await(await worker.fetch(req('/api/playlists',{profile:'kid'}),env)).json()
 assert.equal(ownPlaylists(lists,'kid')[0].id,list.id)
 assert.equal(lists[0].creatorId,'adult');assert.equal(lists[0].canEdit,false)
 assert.deepEqual(await(await worker.fetch(req(`/api/playlists/${list.id}/tracks`,{profile:'kid'}),env)).json(),[{id:'safe'}])
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{profile:'kid',body:{name:'Changed'}}),env)).status,403)
 assert.equal((await worker.fetch(req(path,{body:{profileIds:[]}}),env)).status,200)
 lists=await(await worker.fetch(req('/api/playlists',{profile:'kid'}),env)).json();assert.equal(ownPlaylists(lists,'kid').length,0)
 await worker.fetch(req(path,{body:{profileIds:['kid']}}),env)
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{method:'DELETE'}),env)).status,200)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM playlist_assignments').get().n,0)
 db.close()
})
