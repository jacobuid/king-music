export function watchProfileExpiry({expires,onExpire,target=window,documentTarget=document,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}) {
  let timer,finished=false
  function check(){
    if(finished)return
    clearTimer(timer)
    const remaining=expires-now()
    if(remaining<=0){finished=true;onExpire()}
    else timer=setTimer(check,Math.min(remaining,2147483647))
  }
  target.addEventListener('focus',check)
  documentTarget.addEventListener('visibilitychange',check)
  check()
  return ()=>{finished=true;clearTimer(timer);target.removeEventListener('focus',check);documentTarget.removeEventListener('visibilitychange',check)}
}
