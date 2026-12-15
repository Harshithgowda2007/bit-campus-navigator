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
      {room:"101", name:"CSE Seminar Hall", floor:"1", details:"Capacity 60.", photo:"photos/room-101.jpg"},
    ];

`details` and `photo` are optional. Photos live in the `photos` folder (see `photos/README.md`).
Tapping a room on the floor list shows its details and photo, with a "Take me here" button.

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
for example `#at-main-gate` or `#at-canteen1`. Add `&to-` and a place id to also set the
destination, for example `#at-main-gate&to-nmb`.

## Voice
- **Read aloud**: reads the route with the phone's own voice. **Speak new routes** does it automatically.
- **Voice while walking**: with "Use my location" on, says the next turn about 20 m before it and announces arrival.
  GPS is accurate to roughly 5 to 20 m outdoors, so prompts are approximate.
- **Speak** button: say "take me to the canteen" or "room 101". Needs Chrome or Edge, an internet
  connection and microphone permission. It is hidden on browsers without speech recognition.
- None of this needs an API key. GPS and speech do not work indoors reliably, so rooms on the
  six floors are found through the room list, not through GPS.

## Not done yet
- Indoor routes, stairs, lifts and real floor plans
- Checking dashed walkways, building names and distances on campus

Map layout adapted from OpenStreetMap (© OpenStreetMap contributors,
https://www.openstreetmap.org/copyright) and a hand sketch.
