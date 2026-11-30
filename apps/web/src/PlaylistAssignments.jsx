import React,{useEffect,useRef,useState} from 'react'

export function PlaylistAssignments({open,playlist,profiles=[],onSave,onClose}){
 const dialog=useRef(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const children=profiles.filter(profile=>profile.id!==playlist.creatorId)
 useEffect(()=>{if(open){setSelected('');setError('');if(!dialog.current.open)dialog.current.showModal()}else if(dialog.current.open)dialog.current.close()},[open,playlist.id])
 async function save(event){event.preventDefault();setBusy(true);setError('');try{await onSave(selected);onClose()}catch(error){setError(error.message)}finally{setBusy(false)}}
 return <dialog ref={dialog} className="km-playlist-picker" aria-label="Transfer playlist" onCancel={event=>{event.preventDefault();if(!busy)onClose()}}><form onSubmit={save}><h2>Transfer playlist</h2><p>Give ownership of {playlist.name} to another profile. It will leave the previous owner's My playlists, and the new owner can edit it. Transferring to a child makes these songs available to kids on your account.</p><fieldset disabled={busy}><legend>New owner</legend>{children.length?children.map(child=><label key={child.id} className="km-checkbox"><input type="radio" name="playlist-owner" required checked={selected===child.id} onChange={()=>setSelected(child.id)}/>{child.name} ({child.role==='adult'?'Adult':'Child'})</label>):<p>No other profiles are available.</p>}</fieldset>{error&&<p className="km-alert" role="alert">{error}</p>}<footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="submit" className="km-btn--primary" disabled={busy||!selected}>{busy?'Transferring...':'Transfer playlist'}</button></footer></form></dialog>
}
