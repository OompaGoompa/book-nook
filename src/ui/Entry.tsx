import {useState,useEffect,useRef,useMemo,type ReactNode} from 'react'
import {blank,statuses,type Book} from '../model'
import {openLibrary,split,localCover,type Hit} from '../providers'
import {artwork} from '../art'
export function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
const ref=useRef<HTMLDialogElement>(null)
useEffect(()=>{const d=ref.current!;d.showModal();return()=>d.close()},[])
return <dialog aria-label={title} ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><article><header><h2>{title}</h2><button aria-label="Close" onClick={close}>×</button></header>{children}</article></dialog>
}
export function Cover({book:b}:{book:Book}){const src=useMemo(()=>b.cover||artwork(b).toDataURL('image/webp'),[b.cover,b.title,b.author,b.color]);return <img className="cover" alt="" src={src}/>}
export function Entry({book,done,close}:{book?:Book;done:(b:Book)=>void;close:()=>void}){
const [b,set]=useState<Book|undefined>(book),[query,q]=useState(''),[hits,results]=useState<Hit[]>([]),[msg,info]=useState(''),[busy,wait]=useState(false)
const patch=(p:Partial<Book>)=>set(old=>({...old!,...p}))
async function search(){
if(!query.trim())return
wait(true);info('Searching Open Library…');results([])
try{const list=await openLibrary.search(query.trim(),AbortSignal.timeout(12000));results(list);info(list.length?'':'No matches. Try the author or enter the book manually.')}catch{info('Open Library is unavailable. You can still add books manually.')}finally{wait(false)}
}
async function cover(file:File|string){
wait(true);info('Saving cover…')
try{patch({cover:await localCover(file)});info('')}catch{info('Could not load the image. Upload another or use the generated cover.')}finally{wait(false)}
}
return <Modal title={book?'Edit book':'Add book'} close={close}>{!b?<><form className="flex gap-2" onSubmit={e=>{e.preventDefault();search()}}><input autoFocus aria-label="Search Open Library" placeholder="Title, author or ISBN" value={query} onChange={e=>q(e.target.value)}/><button disabled={busy} className="primary">Search</button></form><p>{msg}</p>
<button className="soft w-full" onClick={()=>{info('');set(blank())}}>Enter manually</button>
{hits.map(({url,...h},i)=><button className="hit" key={i} onClick={()=>{set({...blank(),...h});if(url)cover(url)}}>{url&&<img width="42" src={url} alt=""/>}<span>{h.title}<small>{h.author} · {h.year}</small></span></button>)}</>:<form className="fields" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(b.title.trim())done({...b,title:b.title.trim(),sample:false,genres:split(String(f.get('Genres'))),tags:split(String(f.get('Tags')))})}}>
<div className="flex gap-4 col-span-2 items-center"><Cover book={b}/><div><label>Custom cover<input type="file" accept="image/*" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)cover(file)}}/></label>{b.cover&&<button type="button" onClick={()=>patch({cover:''})}>Generate cover</button>}<label>Spine color<input type="color" value={b.color} onChange={e=>patch({color:e.target.value})}/></label>{msg}</div></div>
{(['title','author','pages','year','started','finished'] as const).map(k=><label key={k}>{k==='year'?'Publish year':k}<input required={k==='title'} pattern={k==='title'?'.*\\S.*':undefined} type={k==='pages'?'number':['started','finished'].includes(k)?'date':'text'} min={k==='pages'?0:undefined} value={k==='pages'&&!b.pages?'':b[k]} onChange={e=>patch({[k]:k==='pages'?Number(e.target.value):e.target.value})}/></label>)}
{(['Genres','Tags'] as const).map(k=><label key={k}>{k}<input name={k} placeholder="Comma separated" defaultValue={b[k==='Genres'?'genres':'tags'].join(', ')}/></label>)}
<label>Status<select value={b.status} onChange={e=>patch({status:e.target.value as Book['status']})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
<label>Rating<select value={b.rating} onChange={e=>patch({rating:+e.target.value})}>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{'★'.repeat(n)||'Unrated'}</option>)}</select></label>
<label className="col-span-2">Notes<textarea value={b.notes} onChange={e=>patch({notes:e.target.value})}/></label><label><input type="checkbox" checked={b.favorite} onChange={()=>patch({favorite:!b.favorite})}/> Favorite</label>
<button className="primary" disabled={busy}>{book?'Save changes':'Save book'}</button></form>}</Modal>
}
