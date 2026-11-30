export const ownPlaylists=(playlists,profileId)=>playlists.filter(list=>list.creatorId===profileId||list.assignedProfileIds?.includes(profileId))
export const canEditPlaylist=(list,profile)=>!!profile&&(list.canEdit===undefined?(profile.role==='adult'||list.creatorId===profile.id):!!list.canEdit)
