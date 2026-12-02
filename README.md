# BIT Campus Navigator

Unofficial draft walking map of Bangalore Institute of Technology, K.R. Road.

## Open it
Unzip the folder, then open `index.html` in a browser. Keep the files together.

## Files
| File | What it holds |
|---|---|
| `index.html` | Page layout |
| `css/style.css` | Colours and design |
| `js/data.js` | Buildings, paths, places and rooms. Edit this to correct the map. |
| `js/app.js` | Map, routes, search, floors and location |

## Add rooms for everyone
In `js/data.js`, fill in `BASE_ROOMS` using floors "G" and "1" to "6":

    const BASE_ROOMS = [
      {room:"ROOM NUMBER", name:"ROOM OR DEPARTMENT NAME", floor:"G"},
    ];

## Correct the map
- `NODES`: points on walkways, as [x, y]. x grows to the east, y grows to the south.
- `WAYS`: walkways joining those points. A final `true` means unconfirmed (dashed).
- `SHAPES`: building outlines and labels.
- `PLACES`: names shown in search and in the From and To lists.
- `GEO`: GPS anchor and scale. Both are estimates.

## Put it online
Upload the contents of this folder to an https host such as GitHub Pages.
Phone location needs https and location permission.
Anyone with the address can see a public site, so check college rules first.

To make a QR code for a spot, add `#at-` and a place id to the address,
for example `#at-main-gate` or `#at-canteen1`.

## Not done yet
- Indoor routes, stairs, lifts and real floor plans
- Checking dashed walkways, building names and distances on campus

Map layout adapted from OpenStreetMap (© OpenStreetMap contributors,
https://www.openstreetmap.org/copyright) and a hand sketch.
