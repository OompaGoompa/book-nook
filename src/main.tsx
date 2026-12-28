import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {useStore,save,boot} from './storage'
import {updateBooks} from './model'
import {Entry} from './ui/Entry'
import './style.css'
function App(){
const {data,error}=useStore(),[open,set]=useState(false)
if(!data)return error||'Opening…'
return <><button onClick={()=>set(true)}>Add book</button>{open&&<Entry close={()=>set(false)} done={b=>{save(updateBooks(data,[b,...data.books]),'reset');set(false)}}/>}{data.books.map(b=><p key={b.id}>{b.title}</p>)}</>}
createRoot(document.getElementById('root')!).render(<App/>)
boot()
