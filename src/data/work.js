import orders from './orders.json';
// The Work page and the Home feature share these project records.
export const projects=[
 {id:'social',type:'seo',service:'Marketing',name:'Independent café concept',
  location:'Illustrative project',copy:'A warm café identity built around a welcoming room, thoughtful coffee and fresh pastries. The visual direction brings rich wood, soft light and quiet details together.',
  images:['cafe-chairs.jpg','coffee-flatlay.jpg','coffee-dessert.jpg','coffee-croissant.jpg','coffee-croissant-detail.jpg'],alt:['A warmly lit café interior with tables and chairs','Coffee and pastries arranged on a dark table','Coffee and dessert on a wooden table','Coffee and croissants arranged on a table','Close-up of coffee and a croissant']},
 {id:'begood',type:'web',service:'Web',name:'Focus.',
  headline:'Daily blend',copy:'One daily blend in three finishes. Explore the silver foil on Onyx, the copper on Garnet and the cool metallic print on Midnight.',
  items:[['Onyx','focus-onyx.webp','#141416','#161719'],['Garnet','focus-garnet.webp','#641c2a','#300e19'],['Midnight','focus-midnight.webp','#203b61','#0d1b32']]},
 {id:'dental',type:'ai',service:'AI & automation',name:'Clinic booking concept',headline:'Booked after hours.',
  copy:'The reception desk is closed. A patient sends a message, picks a time and gets a confirmation. The assistant sends a reminder before the visit.',
  script:['Any check-ups free on Thursday?','I have 4 pm. Does that work?','Perfect, thank you!'],appointment:'Thursday, 4 pm'},
 {id:'orders',type:'data',service:'Data',name:'Sample order dataset',headline:'The November rush.',
  copy:'A fictional order dataset shows a seasonal rise in November. Compare order volume, completed deliveries and cancellations across the year.',
  year:2025,metrics:['Orders','Delivered','Cancelled'],values:orders},
 {id:'accounts',type:'security',service:'Cybersecurity',name:'Supplier payment security'}
];
