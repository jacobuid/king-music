import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worker,setup,seed,req} from './helpers.mjs'
import {ownPlaylists} from '../../../apps/web/src/playlist-visibility.mjs'

test('adult transfer gives a child sole ownership and editing access while making playlist songs available to kids',async()=>{
 const {db,env}=setup();seed(db);db.exec('PRAGMA foreign_keys=ON')
 db.exec("INSERT INTO profiles(id,user_id,name,role) VALUES('sibling','u1','Sibling','kids'); INSERT INTO profile_sessions(token,profile_id,user_id,version,expires) VALUES('sibling','sibling','u1',0,9999999999999)")
 const list=await(await worker.fetch(req('/api/playlists',{body:{name:'Bedtime',mediaIds:['safe','restricted']}}),env)).json()
 const path=`/api/playlists/${list.id}/assignments`
 db.prepare('INSERT INTO playlist_assignments(playlist_id,profile_id) VALUES(?,?)').run(list.id,'sibling')
 assert.equal((await worker.fetch(req(path,{profile:'kid',body:{profileId:'kid'}}),env)).status,403)
 for(const profileId of ['foreign','missing'])assert.equal((await worker.fetch(req(path,{body:{profileId}}),env)).status,404)
 for(const body of [{},{profileId:[]},{profileIds:['kid','sibling']}])assert.equal((await worker.fetch(req(path,{body}),env)).status,400)
 assert.equal((await worker.fetch(req(path,{user:'u2',profile:'foreign',body:{profileId:'kid'}}),env)).status,404)
 assert.equal(db.prepare('SELECT profile_id FROM playlists WHERE id=?').get(list.id).profile_id,'adult')
 assert.equal(db.prepare("SELECT kids_allowed FROM media WHERE id='restricted'").get().kids_allowed,0)
 assert.equal((await worker.fetch(req(path,{body:{profileId:'other-adult'}}),env)).status,200)
 assert.equal(db.prepare("SELECT kids_allowed FROM media WHERE id='restricted'").get().kids_allowed,0)
 assert.equal((await worker.fetch(req(path,{body:{profileId:'kid'}}),env)).status,200)
 assert.equal(db.prepare("SELECT kids_allowed FROM media WHERE id='foreign-song'").get().kids_allowed,1)
 const lists=await(await worker.fetch(req('/api/playlists',{profile:'kid'}),env)).json()
 assert.equal(ownPlaylists(lists,'kid')[0].id,list.id)
 assert.equal(ownPlaylists(lists,'adult').length,0)
 assert.equal(ownPlaylists(lists,'sibling').length,0)
 assert.equal(lists[0].creatorId,'kid');assert.equal(lists[0].creatorName,'Child');assert.equal(lists[0].canEdit,true)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM playlist_assignments').get().n,0)
 assert.deepEqual(await(await worker.fetch(req(`/api/playlists/${list.id}/tracks`,{profile:'kid'}),env)).json(),[{id:'safe'},{id:'restricted'}])
 assert.deepEqual(db.prepare('SELECT media_id FROM playlist_tracks WHERE playlist_id=? ORDER BY position').all(list.id).map(row=>row.media_id),['safe','restricted'])
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{profile:'kid',body:{name:'My bedtime'}}),env)).status,200)
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{profile:'sibling',body:{name:'Not mine'}}),env)).status,403)
 assert.equal((await worker.fetch(req(path,{body:{profileId:'sibling'}}),env)).status,200)
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{profile:'kid',body:{name:'No longer mine'}}),env)).status,403)
 assert.equal((await worker.fetch(req(`/api/playlists/${list.id}`,{profile:'sibling',method:'DELETE'}),env)).status,200)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM media').get().n,3)
 db.close()
})
