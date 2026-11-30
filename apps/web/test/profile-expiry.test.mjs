import {test} from 'node:test'
import assert from 'node:assert/strict'
import {watchProfileExpiry} from '../src/profile-expiry.mjs'

test('profile expiry locks once at the deadline or when returning from a suspended app',()=>{
 for(const event of ['timer','focus','visibilitychange']){
  const target=new EventTarget(),documentTarget=new EventTarget();let time=100,callback,delay,expired=0
  const stop=watchProfileExpiry({expires:200,onExpire:()=>expired++,target,documentTarget,now:()=>time,setTimer:(fn,ms)=>{callback=fn;delay=ms;return 1},clearTimer:()=>{}})
  assert.equal(delay,100);assert.equal(expired,0);time=201
  if(event==='timer')callback();else (event==='focus'?target:documentTarget).dispatchEvent(new Event(event))
  assert.equal(expired,1);callback();target.dispatchEvent(new Event('focus'));assert.equal(expired,1);stop()
 }
})

test('switching profiles cancels expiry of the previous session',()=>{
 const target=new EventTarget(),documentTarget=new EventTarget();let callback,expired=0
 const stop=watchProfileExpiry({expires:200,onExpire:()=>expired++,target,documentTarget,now:()=>100,setTimer:fn=>{callback=fn;return 1},clearTimer:()=>{}})
 stop();callback();target.dispatchEvent(new Event('focus'));documentTarget.dispatchEvent(new Event('visibilitychange'));assert.equal(expired,0)
})
