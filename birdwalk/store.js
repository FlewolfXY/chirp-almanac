import {birds} from './data.js'
const key='qiyu:birdwalk:notes:v1'
export const settings={seen:{},sound:true}
try{
  const got=JSON.parse(localStorage.getItem(key))
  if(got?.seen)for(const [id,r] of Object.entries(got.seen)){
    if(!Object.hasOwn(birds,id)||!r||!Array.isArray(r.acts))continue
    settings.seen[id]={date:r.date,place:r.place,where:Array.isArray(r.where)?r.where:[r.place],acts:r.acts.filter(n=>[0,1,2].includes(n)),memo:String(r.memo||'').slice(0,200)}
  }
  if(got?.sound===false)settings.sound=false
}catch{}
export function write(){
  try{localStorage.setItem(key,JSON.stringify(settings));return true}catch{return false}
}
export const seenCount=()=>Object.keys(settings.seen).length
export const photos=[]
let db=null
export const ready=new Promise(resolve=>{
  try{
    const r=indexedDB.open('qiyu-birdwalk-album-v1',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'})
    r.onerror=r.onblocked=()=>resolve(false)
    r.onsuccess=()=>{
      db=r.result
      const req=db.transaction('photos').objectStore('photos').getAll()
      req.onsuccess=()=>{
        for(const record of req.result){
          if(record?.blob instanceof Blob&&!photos.some(p=>p.id===record.id)){
            photos.push({...record,url:URL.createObjectURL(record.blob)})
          }
        }
        photos.sort((a,b)=>b.time-a.time)
        resolve(true)
      }
      req.onerror=()=>resolve(false)
    }
  }catch{resolve(false)}
})
async function put(data,del=false){
  await ready
  if(!db)return false
  return new Promise(resolve=>{
    try{
      const tx=db.transaction('photos','readwrite')
      tx.oncomplete=()=>resolve(true)
      tx.onabort=tx.onerror=()=>resolve(false)
      const store=tx.objectStore('photos')
      const {url,...record}=data
      if(del)store.delete(record.id)
      else store.put(record)
    }catch{resolve(false)}
  })
}
export async function shoot(photo){
  const item={...photo,url:URL.createObjectURL(photo.blob)}
  photos.unshift(item)
  return {item,saved:await put(item)}
}
export async function star(item){
  item.star=!item.star;return put(item)
}
export async function remove(item){
  if(!await put(item,true)&&db)return false
  URL.revokeObjectURL(item.url);photos.splice(photos.indexOf(item),1);return true
}
export function logBird(b,p){
  const data=settings.seen,first=!data[b.id]
  if(first)data[b.id]={date:Date.now(),place:p.id,where:[],memo:'',acts:[]}
  const newPlace=!data[b.id].where.includes(p.id)
  if(newPlace)data[b.id].where.push(p.id)
  const newAction=b.mode>=0&&!data[b.id].acts.includes(b.mode)
  if(newAction)data[b.id].acts.push(b.mode)
  const saved=(newPlace||newAction)?write():true
  return {first,newAction,saved}
}
