import React,{useEffect,useRef,useState} from 'react'

export function PlaylistAssignments({open,playlist,profiles=[],onSave,onClose}){
 const dialog=useRef(null),[selected,setSelected]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const children=profiles.filter(profile=>profile.role==='kids')
 useEffect(()=>{if(open){setSelected(playlist.assignedProfileIds||[]);setError('');if(!dialog.current.open)dialog.current.showModal()}else if(dialog.current.open)dialog.current.close()},[open,playlist.id])
 async function save(event){event.preventDefault();setBusy(true);setError('');try{await onSave(selected);onClose()}catch(error){setError(error.message)}finally{setBusy(false)}}
 return <dialog ref={dialog} className="km-playlist-picker" aria-label="Assign to child profiles" onCancel={event=>{event.preventDefault();if(!busy)onClose()}}><form onSubmit={save}><h2>Assign to child profiles</h2><p>Show {playlist.name} in each selected child’s playlists. Only songs available to kids will play.</p><fieldset disabled={busy}><legend>Child profiles</legend>{children.length?children.map(child=><label key={child.id} className="km-checkbox"><input type="checkbox" checked={selected.includes(child.id)} onChange={event=>setSelected(ids=>event.target.checked?[...ids,child.id]:ids.filter(id=>id!==child.id))}/>{child.name}</label>):<p>Add a child profile to assign playlists.</p>}</fieldset>{error&&<p className="km-alert" role="alert">{error}</p>}<footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="submit" className="km-btn--primary" disabled={busy||!children.length}>{busy?'Saving...':'Save assignments'}</button></footer></form></dialog>
}
