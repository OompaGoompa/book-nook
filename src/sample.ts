import {blank,colors,id,updateBooks,type Library,type Room,type Item} from './model'
export function piece(kind:string,x=0,z=0,color='#aa6238',angle=0,scale=1):Item{
return {kind,x,z,y:0,id:id(),color,angle,scale,width:4.35,height:3.9,rows:5,material:'Oak'}
}
export function newRoom(name='Reading Room'):Room{
const shelf=piece('shelf',-.92,-2.50)
return {id:id(),name,wall:'#93ab93',floor:'Honey oak',light:'Morning',order:[],items:[shelf]}
}
const titles='The Secret Garden|Wildwood|Moss & Stone|The Night Circus|Dune|The Odyssey|Persuasion|The Bell Jar|Orbital|Hamnet|Middlemarch|The Waves|A Room with a View|Walden|Little Women|The Hobbit|Piranesi|North Woods|Cloud Atlas|The Starless Sea|The Song of Achilles|Circe|The Wind in the Willows|Emma|The Overstory|Frankenstein|The Great Gatsby|Ficciones|East of Eden|A Little Life|The Book Thief|The Goldfinch|Rebecca|Jane Eyre|Klara and the Sun|The Alchemist|Beloved|The Bear and the Nightingale|White Teeth|Nettle & Bone|Wuthering Heights|Dracula|A Tale of Two Cities|Nights at the Circus|Mrs Dalloway|Lighthouse|The Vegetarian|The Island|A Tree Grows in Brooklyn|Normal People|Atonement|The Little Prince|A Wizard of Earthsea|The Last Unicorn|Gilead|Station Eleven|The Left Hand of Darkness|Good Omens|The Raven|Anna Karenina|The Sun Also Rises|Exhalation|The House of the Spirits|On Earth We’re Briefly Gorgeous|The Dispossessed|The Blue Castle|The Dutch House|The Essex Serpent|The Old Man and the Sea|South|The Art of Fielding|Ulysses'.split('|')
const authors='Frances Hodgson Burnett|Colin Meloy|Ella Hill|Erin Morgenstern|Frank Herbert|Homer|Jane Austen|Sylvia Plath|Samantha Harvey|Maggie O’Farrell|George Eliot|Virginia Woolf|E.M. Forster|Henry David Thoreau|Louisa May Alcott|J.R.R. Tolkien|Susanna Clarke|Daniel Mason|David Mitchell|Erin Morgenstern|Madeline Miller|Madeline Miller|Kenneth Grahame|Jane Austen|Richard Powers|Mary Shelley|F. Scott Fitzgerald|Jorge Luis Borges|John Steinbeck|Hanya Yanagihara|Markus Zusak|Donna Tartt|Daphne du Maurier|Charlotte Brontë|Kazuo Ishiguro|Paulo Coelho|Toni Morrison|Katherine Arden|Zadie Smith|T. Kingfisher|Emily Brontë|Bram Stoker|Charles Dickens|Angela Carter|Virginia Woolf|Alice Grey|Han Kang|Victoria Hislop|Betty Smith|Sally Rooney|Ian McEwan|Antoine de Saint-Exupéry|Ursula K. Le Guin|Peter S. Beagle|Marilynne Robinson|Emily St. John Mandel|Ursula K. Le Guin|Terry Pratchett & Neil Gaiman|Edgar Allan Poe|Leo Tolstoy|Ernest Hemingway|Ted Chiang|Isabel Allende|Ocean Vuong|Ursula K. Le Guin|L.M. Montgomery|Ann Patchett|Sarah Perry|Ernest Hemingway|Ernest Shackleton|Chad Harbach|James Joyce'.split('|')
export const sampleBooks=()=>titles.map((title,i)=>({...blank(),title,author:authors[i],sample:true,color:colors[(i*7+Math.floor(i/7))%12],pages:156+i*47%493,genres:[['Classics','Fantasy','Fiction','Adventure'][i%4]],favorite:i%7===0,tags:i%3?[]:['Book club'],status:i<60?'Read' as const:i<63?'Reading' as const:'Want to read' as const,rating:i<60?5-i%3:0,finished:i<60?new Date().getFullYear()+'-01-01':''}))
export function initial():Library{
const room=newRoom()
const data=updateBooks({version:2,rooms:[room],active:room.id,books:[],presets:[],low:false},sampleBooks())
data.rooms[0].order.forEach((p,i)=>{if([5,22,36,55,66].includes(i))p.pose='Facing out'
if(i%15>=10&&i%15<=12)p.pose='Flat'})
return data
}
