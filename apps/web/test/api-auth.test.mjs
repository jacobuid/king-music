import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createApiClient} from '../src/api-client.mjs'
test('API requests use access passes; only password proof endpoints send the saved session',async()=>{
 const calls=[],tokens=[]
 const request=createApiClient({getToken:()=>{tokens.push('session');return 'saved-session'},getAccessToken:async()=>{tokens.push('pass');return 'access-pass'},fetchImpl:async(url,options)=>{calls.push(new Headers(options.headers).get('Authorization'));return Response.json({ok:true})}})
 await request('/api/library')
 await request('/api/manage/unlock',{method:'POST',headers:{'X-Reauthentication-Proof':'proof'}})
 await request('/api/manage/profiles/unlock',{method:'POST',headers:new Headers({'X-Reauthentication-Proof':'proof'})})
 await request('/api/profiles',{method:'POST',headers:{'X-Reauthentication-Proof':'proof'}})
 await request('/api/library',{headers:{'X-Reauthentication-Proof':'unrelated'}})
 assert.deepEqual(tokens,['pass','session','session','session','pass'])
 assert.deepEqual(calls,['Bearer access-pass','Bearer saved-session','Bearer saved-session','Bearer saved-session','Bearer access-pass'])
})
test('missing or failed access pass never sends the saved session to the API',async()=>{
 for(const getAccessToken of [async()=>null,async()=>{throw Error('Renewal unavailable')}]){
 let sent=false
 const request=createApiClient({getAccessToken,getToken:()=>{throw Error('Must not fall back')},fetchImpl:async()=>{sent=true}})
 await assert.rejects(request('/api/library'))
 assert.equal(sent,false)
 }
})

test('only explicit profile expiry returns to profile selection, not ordinary permission errors',async()=>{
 let expired=0
 for(const [status,data] of [[403,{error:'Expired',code:'PROFILE_ACCESS_EXPIRED'}],[403,{error:'Adult profile required'}],[403,{error:'Incorrect PIN'}],[401,{error:'Unauthorized'}],[200,{ok:true}]]){
  const request=createApiClient({getAccessToken:async()=>'pass',onProfileExpired:()=>expired++,fetchImpl:async()=>Response.json(data,{status})})
  if(status===200)await request('/api/library');else await assert.rejects(request('/api/library'))
 }
 assert.equal(expired,1)
})
