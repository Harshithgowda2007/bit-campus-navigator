/* ===== CAMPUS DATA: edit this block to correct the map ===== */
/* x,y are map units traced from the OpenStreetMap screenshot (north is up). */
const GEO = { x:189, y:310, lat:12.954859, lng:77.574224, mpu:0.29 }; // anchor and metres per unit are estimates
const FLOORS = ["G","1","2","3","4","5","6"];
/* Rooms shown to everyone. One line per room, floors "G" and "1" to "6".
   details and photo are optional. Put photos in the photos folder, about 800 px wide.
   Example:
   {room:"101", name:"CSE Seminar Hall", floor:"1", details:"Capacity 60. Projector and AC.", photo:"photos/room-101.jpg"}, */
const BASE_ROOMS = [];

const NODES = {
  rvs:[114,146], kn:[114,173], mg:[114,430], kl:[114,563],
  n1:[225,146], n2:[250,146], b1:[225,100], n4:[250,133], kims:[322,133],
  p1:[165,175], p2:[192,188], p3:[215,188], p4:[250,188], p5:[343,188], e2:[215,212],
  s2:[200,430], s3:[252,430], s4:[305,430], s5:[378,430], e1:[200,390],
  m5:[305,372], m6:[305,353], m1:[305,345], m2:[305,300], m3:[343,286], aud:[316,282],
  e3:[265,345], mba:[338,372], soc:[322,353], epk:[325,322],
  ea:[390,418], nmb:[390,207],
  c2:[128,452], c1:[236,464], t1:[252,455], t2:[252,500], den:[267,500], t4:[252,640], t5:[252,696], mh:[397,640], gh:[302,696],
  law:[141,563], a2:[141,696]
};
/* [name of walkway, node list, needs checking] */
const WAYS = [
  ["the K.R. Road footpath",["rvs","kn","mg","kl"]],
  ["the north lane",["rvs","n1","n2"]],
  ["the walk to Building 1",["n1","b1"],true],
  ["the north lane",["n2","n4"]],
  ["the lane beside KIMS Hospital",["n4","kims"],true],
  ["the north parking",["kn","p1","p2","p3","p4","p5"]],
  ["the north parking",["p4","n2"]],
  ["the walk to Entrance 2",["p3","e2"]],
  ["the south driveway",["mg","s2","s3","s4","s5"]],
  ["the walk to Entrance 1",["s2","e1"]],
  ["the path east of the Main Building",["s4","m5","m6","m1","m2"]],
  ["the path east of the Main Building",["m2","m3","p5"],true],
  ["the walk to Entrance 3",["m1","e3"]],
  ["the walk to the Auditorium",["m2","aud"],true],
  ["the walk to the MBA Block",["m5","mba"]],
  ["the walk to the Society office",["m6","soc"]],
  ["the walk to the east parking",["m2","epk"]],
  ["the east lane",["s5","ea","nmb"],true],
  ["the walk to Canteen 2",["mg","c2"],true],
  ["the lane past Canteen 1",["s3","t1","t2","t4","t5"]],
  ["the walk to Canteen 1",["t1","c1"]],
  ["the walk to the Dental College",["t2","den"]],
  ["the walk to the Men's Hostel",["t4","mh"],true],
  ["the walk to the Girls' Hostel",["t5","gh"],true],
  ["the lane around the Law College",["kl","law","a2","t5"],true]
];
/* kind, class, rect or polygon, label lines, label position */
const SHAPES = [
  {id:"b1",c:"oth",pts:"150,22 203,22 203,123 150,123",t:["Building 1"],at:[177,70]},
  {id:"kims",c:"oth",pts:"237,18 420,18 420,60 395,60 395,92 420,92 420,127 275,127 275,62 237,62",t:["KIMS Hospital"],at:[340,48]},
  {id:"parkn",c:"park",pts:"156,153 345,153 345,198 156,198",t:["P North parking"],at:[296,170]},
  {id:"main",c:"bit",pts:"137,212 236,212 236,285 265,285 265,390 137,390",hole:"167,258 235,258 235,350 167,350",t:["Main Building","7 floors"],at:[186,232]},
  {id:"auditorium",c:"bit",pts:"241,192 296,207 334,207 334,272 305,285 241,272",t:["Auditorium"],at:[287,243]},
  {id:"nmb",c:"bit",pts:"354,143 420,143 420,205 354,205",t:["NMB","Building"],at:[387,170]},
  {id:null,c:"oth",pts:"352,212 377,212 377,300 352,300"},
  {id:"parke",c:"park",pts:"313,308 337,308 337,336 313,336",t:["P"],at:[330,320]},
  {id:"mba",c:"bit",pts:"338,343 367,343 367,399 338,399",t:["MBA","Block"],at:[353,368]},
  {id:"society",c:"bit",pts:"313,346 337,346 337,362 313,362",t:["Soc."],at:[325,343],small:true},
  {id:"parks",c:"park",pts:"142,403 345,403 345,447 142,447",t:["P South parking"],at:[305,442]},
  {id:"canteen2",c:"food",pts:"117,455 139,455 139,486 117,486",t:["Canteen","2"],at:[128,497],small:true},
  {id:"law",c:"oth",pts:"149,466 180,466 180,520 232,520 232,662 149,662",t:["V.V. Pura","Law College"],at:[190,575]},
  {id:"canteen1",c:"food",pts:"210,458 244,458 244,484 210,484",t:["Canteen 1"],at:[218,495],small:true},
  {id:"dental",c:"oth",pts:"267,452 425,455 425,545 267,545",t:["Vokkaligara Sangha","Dental College"],at:[346,494]},
  {id:"menshostel",c:"bit",pts:"397,575 424,575 424,690 397,690",t:["BIT","Men's","Hostel"],at:[411,598]},
  {id:"girlshostel",c:"oth",pts:"262,662 345,662 345,688 262,688",t:["Dental Girls' Hostel"],at:[304,678],small:true}
];
/* id, name, group, node(s), extra search words, note */
const PLACES = [
  ["main-gate","Main Gate","Gates",["mg"],"entrance kr road"],
  ["sangha-gate","Rajya Vokkaliga Sangha Entrance","Gates",["rvs"],"north gate"],
  ["main","Main Building (nearest entrance)","BIT",["e1","e2","e3"],"bit classrooms department","Seven floors."],
  ["entrance-1","BIT Entrance 1","BIT",["e1"],"main building south"],
  ["entrance-2","BIT Entrance 2","BIT",["e2"],"main building north"],
  ["entrance-3","BIT Entrance 3","BIT",["e3"],"main building east"],
  ["auditorium","Auditorium","BIT",["aud"],"theatre hall","Name taken from the map's theatre symbol. Please confirm."],
  ["nmb","NMB Building","BIT",["nmb"],""],
  ["mba","MBA Block","BIT",["mba"],"management"],
  ["society","Society","BIT",["soc"],"office"],
  ["menshostel","BIT Men's Hostel","BIT",["mh"],"boys"],
  ["canteen1","Canteen 1","Food",["c1"],"food cafe"],
  ["canteen2","Canteen 2","Food",["c2"],"food cafe"],
  ["parkn","North parking","Parking",["p4"],""],
  ["parke","East parking","Parking",["epk"],""],
  ["parks","South parking","Parking",["s3"],""],
  ["b1","Building 1","Nearby",["b1"],""],
  ["kims","KIMS Hospital","Nearby",["kims"],"medical health"],
  ["law","V.V. Pura Law College","Nearby",["law"],"arts commerce","The online map labels this V V Puram College of Arts and Commerce."],
  ["dental","Vokkaligara Sangha Dental College","Nearby",["den"],""],
  ["girlshostel","Dental Girls' Hostel","Nearby",["gh"],""]
].map(([id,name,group,nodes,words,note])=>({id,name,group,nodes,words,note:note||""}));
