import {
  blank,
  colors,
  id,
  updateBooks,
  type Library,
  type Room,
  type Item,
} from "./model";
export function piece(
  kind: string,
  x = 0,
  z = 0,
  color = "#aa6238",
  angle = 0,
  scale = 1,
): Item {
  return {
    kind,
    x,
    z,
    y: 0,
    id: id(),
    color,
    angle,
    scale,
    width: 4.02,
    height: 3.9,
    rows: 5,
    material: "Oak",
  };
}
export function newRoom(
  name = "Reading Room",
  template?: Room["template"],
): Room {
  if (template === "cave") {
    const shelf = {
      ...piece("arch", -1.63, -2.49, "#985538"),
      width: 3.92,
      height: 3.98,
    };
    const table = piece("table", 0.44, -0.17, "#93502f", 0, 0.78);
    return {
      id: id(),
      name,
      template,
      order: [],
      paper: "Stone",
      wall: "#686a80",
      floor: "Slate",
      light: "Night",
      scenery: "Alpine",
      curtains: "#9c3848",
      items: [
        shelf,
        { ...piece("armory", 2.17, -2.877, "#864032"), y: 2.37 },
        piece("rug", 0.53, 0.77, "#9a3343", 0, 1.1),
        piece("club", 2.53, -0.84, "#a54b2c", -31, 1.04),
        piece("arcade", -3.12, 0.04, "#188b92", 65, 0.95),
        piece("nova", -3.12, 1.61, "#963467", 65, 0.95),
        table,
        {
          ...piece("candle", table.x, table.z, "#ffce81", 0, 0.92),
          parent: table.id,
          y: 0.87 * table.scale,
        },
        piece("cat", 1.09, 1.62, "#636170", -12, 1),
        piece("lamp", 0.93, -2.29, "#ffa754", 0, 0.77),
      ],
    };
  }
  const shelf = piece("shelf", -0.94, -2.5, "#965936");
  const table = piece("table", 0.83, -0.357, "#9c582c", 0, 0.79);
  const on = (
    kind: string,
    parent: Item,
    dx: number,
    h: number,
    color: string,
    scale: number,
  ) => ({
    ...piece(kind, parent.x + dx, parent.z, color, 0, scale),
    parent: parent.id,
    y: h,
  });
  const framed = (kind: string, x: number, y: number, scale: number) => ({
    ...piece(kind, x, -2.878, "#68371d", 0, scale),
    y,
  });
  return {
    id: id(),
    name,
    wall: "#80a99b",
    floor: "Honey oak",
    light: "Morning",
    order: [],
    items: [
      shelf,
      piece("rug", -0.31, 0.664, "#ab4c37", 0, 1.18),
      piece("chair", 2.366, -1.16, "#d68427", -29, 1.12),
      table,
      on("mug", table, 0.3, 0.87 * table.scale, "#fff0c8", 0.73),
      piece("lamp", 3.341, -2.378, "#ffc564"),
      piece("plant", -3.24, -1.62, "#b86140", 0, 0.86),
      piece("plant", -3.02, 1.98, "#fff0cd", 0, 0.887),
      piece("cat", 0.39, 1.28, "#df813d", 15, 1.04),
      framed("frame", 2.23, 2.084, 1.14),
      framed("lights", 0, 4.319, 1),
      on("ivy", shelf, -1.736, 3.917, "#f2dfb2", 1),
      on("globe", shelf, 1.64, 3.917, "#327e7b", 0.733),
      on("candle", shelf, 1.09, 3.917, "#ffe9b0", 0.88),
      on("puzzle", table, -0.15, 0.87 * table.scale, "#b85270", 1),
    ],
  };
}
const titles =
  "The Secret Garden|Wildwood|Moss & Stone|The Night Circus|Dune|The Odyssey|Persuasion|The Bell Jar|Orbital|Hamnet|Middlemarch|The Waves|A Room with a View|Walden|Little Women|The Hobbit|Piranesi|North Woods|Cloud Atlas|The Starless Sea|The Song of Achilles|Circe|The Wind in the Willows|Emma|The Overstory|Frankenstein|The Great Gatsby|Ficciones|East of Eden|A Little Life|The Book Thief|The Goldfinch|Rebecca|Jane Eyre|Klara and the Sun|The Alchemist|Beloved|The Bear and the Nightingale|White Teeth|Nettle & Bone|Wuthering Heights|Dracula|A Tale of Two Cities|Nights at the Circus|Mrs Dalloway|Lighthouse|The Vegetarian|The Island|A Tree Grows in Brooklyn|Normal People|Atonement|The Little Prince|A Wizard of Earthsea|The Last Unicorn|Gilead|Station Eleven|The Left Hand of Darkness|Good Omens|The Raven|Anna Karenina|The Sun Also Rises|Exhalation|The House of the Spirits|On Earth We’re Briefly Gorgeous|The Dispossessed|The Blue Castle|The Dutch House|The Essex Serpent|The Old Man and the Sea|South|The Art of Fielding|Ulysses".split(
    "|",
  );
const authors =
  "Frances Hodgson Burnett|Colin Meloy|Ella Hill|Erin Morgenstern|Frank Herbert|Homer|Jane Austen|Sylvia Plath|Samantha Harvey|Maggie O’Farrell|George Eliot|Virginia Woolf|E.M. Forster|Henry David Thoreau|Louisa May Alcott|J.R.R. Tolkien|Susanna Clarke|Daniel Mason|David Mitchell|Erin Morgenstern|Madeline Miller|Madeline Miller|Kenneth Grahame|Jane Austen|Richard Powers|Mary Shelley|F. Scott Fitzgerald|Jorge Luis Borges|John Steinbeck|Hanya Yanagihara|Markus Zusak|Donna Tartt|Daphne du Maurier|Charlotte Brontë|Kazuo Ishiguro|Paulo Coelho|Toni Morrison|Katherine Arden|Zadie Smith|T. Kingfisher|Emily Brontë|Bram Stoker|Charles Dickens|Angela Carter|Virginia Woolf|Alice Grey|Han Kang|Victoria Hislop|Betty Smith|Sally Rooney|Ian McEwan|Antoine de Saint-Exupéry|Ursula K. Le Guin|Peter S. Beagle|Marilynne Robinson|Emily St. John Mandel|Ursula K. Le Guin|Terry Pratchett & Neil Gaiman|Edgar Allan Poe|Leo Tolstoy|Ernest Hemingway|Ted Chiang|Isabel Allende|Ocean Vuong|Ursula K. Le Guin|L.M. Montgomery|Ann Patchett|Sarah Perry|Ernest Hemingway|Ernest Shackleton|Chad Harbach|James Joyce".split(
    "|",
  );
export const sampleBooks = () =>
  titles.map((title, i) => ({
    ...blank(),
    title,
    author: authors[i],
    sample: true,
    color: colors[(i * 7 + Math.floor(i / 7)) % 12],
    pages: 156 + ((i * 47) % 493),
    genres: [["Classics", "Fantasy", "Fiction", "Adventure"][i % 4]],
    favorite: i % 7 === 0,
    tags: i % 3 ? [] : ["Book club"],
    status:
      i < 60
        ? ("Read" as const)
        : i < 63
          ? ("Reading" as const)
          : ("Want to read" as const),
    rating: i < 60 ? 5 - (i % 3) : 0,
    finished: i < 60 ? new Date().getFullYear() + "-01-01" : "",
  }));
export function initial(): Library {
  const room = newRoom();
  return {
    version: 2,
    rooms: [room],
    active: room.id,
    books: [],
    presets: [],
    low: false,
  };
}
export function withSamples(library: Library = initial()): Library {
  const samples = sampleBooks();
  const data = updateBooks(library, [...library.books, ...samples]);
  for (const room of data.rooms) {
    room.order.slice(-samples.length).forEach((p, i) => {
      if ([5, 22, 36, 55, 66].includes(i)) p.pose = "Facing out";
      if (i % 15 >= 10 && i % 15 <= 12) p.pose = "Flat";
    });
  }
  return data;
}
