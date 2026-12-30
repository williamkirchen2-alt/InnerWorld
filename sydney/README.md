# The Back Way

Sydney's hidden gems, area by area: 335 places in 24 areas, from The Rocks to the Blue Mountains, on a street-directory map that works without reception.

Browse an area, search by place, suburb or idea, see what's open right now, save places, tick off the ones you've been to, add notes and places of your own, and plan a day out. There are 17 ready-made days.

It is plain HTML, CSS and JavaScript with nothing to install or build, and it doesn't send anything about you anywhere.

## Opening it

- **On the web:** if GitHub Pages is switched on for this repository, it's at `/sydney/` on the end of the site's address.
- **On a phone:** open that address, then choose "Add to Home Screen" in the browser's menu.
- **On a computer:** open `index.html` in this folder.

## Changing a place

Every place is a few lines of plain text in the `data` folder. Open the right file on GitHub, press the pencil, change the words between the quotation marks and commit.

| File | Areas |
| --- | --- |
| `1-city.js` | 1 City & The Rocks, 2 Haymarket, Ultimo & Pyrmont, 3 Surry Hills, Redfern & Chippendale, 4 Kings Cross, Darlinghurst & Paddington |
| `2-east.js` | 5 Double Bay to Watsons Bay, 6 Bondi to Coogee, 7 Maroubra to Botany Bay |
| `3-innerwest.js` | 8 Newtown, Marrickville & St Peters, 9 Glebe, Balmain & Rozelle, 10 Haberfield, Ashfield & Burwood |
| `4-north.js` | 11 Lower North Shore, 12 Lane Cove, Hunters Hill & Ryde, 13 Upper North Shore & Hawkesbury River, 14 Manly to Long Reef, 15 Narrabeen to Palm Beach & Pittwater |
| `5-west.js` | 16 Olympic Park & Parramatta, 17 Bankstown, Cabramatta & Liverpool |
| `6-south.js` | 18 St George & Georges River, 19 Cronulla & the Royal National Park |
| `7-outerwest.js` | 20 The Hills & Hawkesbury, 21 Penrith & Blacktown, 22 Campbelltown, Camden & Picton |
| `8-mountains.js` | 23 The Blue Mountains |
| `9-harbour.js` | 24 On the harbour |
| `days.js` | The ready-made days, the "left out on purpose" list, and the month everything was last checked |

### What each line means

Always needed:

| Line | What goes in it |
| --- | --- |
| `id` | A short name for links, in small letters, numbers and hyphens. Don't change one that exists: people's saved lists point to it. |
| `name`, `suburb` | As they should appear. |
| `kind` | One of `swim` `walk` `view` `garden` `art` `history` `food` `boat` `odd`. |
| `at` | Latitude, then longitude. In Google Maps, right-click the spot and click the two numbers to copy them. |
| `why` | What it is and why you'd go. |
| `tip` | The thing a local would tell you. |
| `best` | The best time to go. |
| `cost` | Start it with "Free" if it's free. |
| `mins` | How long to allow, in minutes. |
| `get` | Street address, or how to find it. |
| `hours` | `"24h"`, `"day"` for daylight hours, or times like `"Mo-Fr 10:00-17:00; Sa,Su 12:00-16:00"`. Use `null` if you don't know, and the app says to check first. |

Only when they apply:

| Line | What goes in it |
| --- | --- |
| `dst` | Hours during daylight saving, if they're different. |
| `open` | Words to show instead of the hours, such as "First Sunday of the month". |
| `note` | Small print under the hours. |
| `off` | Days it shuts whatever the week says: `goodfri` `xmas` `boxing` `newyear` `hols` (every public holiday) `sun1` (first Sunday of the month), or a date like `12-31`. |
| `shut` | A closure with dates: `[["2026-12-24", "2027-01-03", "Closed for the summer break until 4 January 2027"]]`. |
| `months` | For things that only happen part of the year: `[9, 10]` is September and October. |
| `tags` | Any of `free` `kids` `dogs` `rain` `night` `nocar` `flat`. |
| `warn` | Something people need to know to stay safe. |
| `link` | The official page. |
| `checked` | `1` once you've confirmed the details yourself. Without it, the page tells people that not everything was confirmed. |

### Adding a place

Copy an existing entry, paste it into the same area, and give it a new `id`. Its position in the list is its number on the map. If you have [Node](https://nodejs.org) installed, this finds typing mistakes and tells you which place they're in:

```
node sydney/tools/check.js
```

## What's in the folder

| | |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page, how it looks and what it does |
| `basemap.js` | Draws the map from `data/map.js` and, close up, `data/map-streets.js` |
| `hours.js` | Opening hours, daylight and NSW public holidays, always in Sydney time |
| `store.js` | Remembers saved places, visits, notes and the day being planned, in the browser |
| `sw.js`, `manifest.json`, `icon*` | Make it installable and let it open without reception |
| `data/nearest.js` | Measured walks to stations and wharves, and the closest toilets and drinking water |
| `tools/` | `check.js` checks the places, `test-hours.js` the opening hours, `test-app.js` the whole app in a browser (it needs [Playwright](https://playwright.dev)) |

The map is a finished file and doesn't need rebuilding when places change. It was made from the 16 December 2026 release of Overture Maps, cut to Greater Sydney and simplified.

## Credits and licences

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), through the [Overture Maps Foundation](https://overturemaps.org), with some roads from TomTom and some boundaries from Esri Community Maps (CC BY 4.0). `data/map.js`, `data/map-streets.js` and `data/nearest.js` are made from it and are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- [Leaflet](https://leafletjs.com), BSD 2-Clause (`vendor/leaflet-LICENSE.txt`).
- [Archivo](https://github.com/Omnibus-Type/Archivo) by Omnibus-Type, SIL Open Font License 1.1.
- Icons from [Lucide](https://lucide.dev), ISC License.
