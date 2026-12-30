// Adapted from the supplied Jarvis Duel Illustrated game.
// Resource codes: wood, clay, stone, glass and papyrus. Illustrations 0-47.
export const resource={w:'Wood',c:'Clay',s:'Stone',g:'Glass',p:'Papyrus'}
export const scienceNames=['Set square','Wheel','Quill','Mortar','Sundial','Globe','Law']
export const classes={brown:'Raw materials',gray:'Manufactured goods',red:'Military',green:'Science',blue:'Civilian',yellow:'Commerce',purple:'Guilds',white:'Politicians',black:'Conspirators',temple:'Grand temples',wonder:'Wonders'}
export const cards={}, decks=[[],[],[],[]], wonders=[],guilds=[],senators=[],temples=[]
const add=(list,type,name,art,price='',vp=0,effect={})=>{
 let coins=parseInt(price)||0,cost=price.replace(/[0-9]/g,'')
 cards[name]={name,type,art,coins,cost,vp,...effect}
 list.push(name)
}
const a=(age,type,...args)=>add(decks[age],type,...args)
;['Lumber Yard','Logging Camp','Clay Pool','Clay Pit','Quarry','Stone Pit','Glassworks','Press'].forEach((n,i)=>
 a(1,i<6?'brown':'gray',n,[0,0,1,1,2,2,3,4][i],i%2||i>=6?'1':'',0,{produce:'wwccssgp'[i]}))
;['Sawmill','Brickyard','Shelf Quarry','Glass-Blower','Drying Room'].forEach((n,i)=>
 a(2,i<3?'brown':'gray',n,i,i<3?'2':'',0,{produce:['ww','cc','ss','g','p'][i]}))
for(const [age,name,art,price,shield,chain] of [
 [1,'Guard Tower',6,'',1],[1,'Stable',7,'w',1],[1,'Garrison',5,'c',1],[1,'Palisade',20,'2',1],
 [2,'Walls',20,'ss',2],[2,'Horse Breeders',7,'cw',1,'Stable'],[2,'Barracks',21,'3',1,'Garrison'],[2,'Archery Range',23,'swp',2],[2,'Parade Ground',5,'ccg',2],
 [3,'Arsenal',21,'cccww',3],[3,'Pretorium',5,'8',3],[3,'Fortifications',20,'sscp',2,'Palisade'],[3,'Siege Workshop',22,'wwwg',2,'Archery Range'],[3,'Circus',7,'ccss',2,'Parade Ground']
])a(age,'red',name,art,price,0,{shield,chain})
for(const [age,name,art,price,science,vp,chain] of [
 [1,'Workshop',12,'p',0,1],[1,'Apothecary',11,'g',1,1],[1,'Scriptorium',4,'2',2,0],[1,'Pharmacist',11,'2',3,0],
 [2,'Library',12,'swg',2,2,'Scriptorium'],[2,'Dispensary',11,'ccs',3,2,'Pharmacist'],[2,'School',12,'wpp',1,1],[2,'Laboratory',13,'wgg',0,1],
 [3,'Academy',13,'swgg',4,3],[3,'Study',12,'wwgp',4,3],[3,'University',12,'cgp',5,2,'School'],[3,'Observatory',13,'spp',5,2,'Laboratory']
])a(age,'green',name,art,price,vp,{science,chain})
for(const [age,name,art,price,vp,chain] of [
 [1,'Theater',16,'',3],[1,'Altar',18,'',3],[1,'Baths',14,'s',3],
 [2,'Courthouse',15,'wwg',5],[2,'Statue',18,'cc',4,'Theater'],[2,'Temple',15,'wp',4,'Altar'],[2,'Aqueduct',17,'sss',5,'Baths'],[2,'Rostrum',16,'sw',4],
 [3,'Palace',15,'cswgg',7],[3,'Town Hall',15,'sssww',7],[3,'Obelisk',19,'ssg',5],[3,'Gardens',14,'ccww',6,'Statue'],[3,'Pantheon',30,'cwpp',6,'Temple'],[3,'Senate',26,'ccsp',5,'Rostrum']
])a(age,'blue',name,art,price,vp,{chain})
for(const r of 'scw')a(1,'yellow',resource[r]+' Reserve','wcs'.indexOf(r),'3',0,{discount:r})
a(1,'yellow','Tavern',8,'',0,{gain:4})
a(2,'yellow','Forum',8,'3c',0,{flex:'gp'})
a(2,'yellow','Caravansery',10,'2gp',0,{flex:'wcs'})
a(2,'yellow','Customs House',9,'4',0,{discount:'gp'})
a(2,'yellow','Brewery',8,'',0,{gain:6})
for(const [name,art,price,per,n,chain] of [
 ['Chamber of Commerce',9,'pp','gray',3],['Port',10,'wgp','brown',2],['Armory',21,'ssg','red',1],['Lighthouse',36,'ccg','yellow',1,'Tavern'],['Arena',16,'csw','wonder',2,'Brewery']
])a(3,'yellow',name,art,price,3,{per,n,chain})
for(const [n,price,guild,image] of [['Merchants','cwgp','yellow',24],['Shipowners','csgp','raw',10],['Builders','sscwg','wonder',25],['Magistrates','wwcp','blue',26],['Scientists','ccww','green',13],['Moneylenders','ssww','money',9],['Tacticians','sscp','red',5]])
 add(guilds,'purple',n+' Guild',image,price,0,{guild})
for(const [name,cost,vp,fx] of [
 ['Appian Way','pccss',3,{gain:3,loss:3,extra:true}],['Circus Maximus','sswg',3,{shield:1,destroy:'gray'}],
 ['Colossus','cccg',3,{shield:2}],['Great Library','wwwgp',4,{library:true}],
 ['Great Lighthouse','wspp',4,{flex:'wcs'}],['Hanging Gardens','wwgp',3,{gain:6,extra:true}],
 ['Mausoleum','ccggp',2,{revive:true}],['Piraeus','wwsc',2,{flex:'gp',extra:true}],
 ['Pyramids','sssp',9,{}],['Sphinx','scgg',6,{extra:true}],['Statue of Zeus','swcpp',3,{shield:1,destroy:'brown'}],['Temple of Artemis','wsgp',0,{gain:12,extra:true}],
 ['Sanctuary','pgss',0,{extra:true,sanctuary:true,pack:'pantheon'}],['Divine Theater','ppgww',2,{theater:true,pack:'pantheon'}],
 ['Curia Julia','pgcws',0,{gain:6,extra:true,curia:true,pack:'agora'}],['Knossos','ggcws',3,{knossos:true,pack:'agora'}]
])add(wonders,'wonder',name,32+wonders.length,cost,vp,fx)
export const progress={
 Agriculture:'Gain 6 coins now and 4 points at the end.',Architecture:'Ignore two resources on each wonder.',Economy:'Collect your rival’s trade payments.',Law:'Add the law symbol to your sciences.',Masonry:'Ignore two resources on blue cards.',Mathematics:'Score 3 points per progress token, including this one.',Philosophy:'Score 7 points.',Strategy:'Each new red building adds an extra shield.',Theology:'Every future wonder gives a replay. Replays do not stack.',Urbanism:'Gain 6 coins now, then 4 for each free chain.',
 Mysticism:'Score 2 points per mythology or unspent offering token.',Poliorcetics:'Each step you advance costs your rival a coin.',Engineering:'Pay at most 1 coin to build a card with a chain.',
 Corruption:'Recruit senators free of charge.','Organized Crime':'Keep both cards when drawing conspiracies.'
}
export const gods={Greek:['Aphrodite','Hades','Zeus'],Phoenician:['Astarte','Baal','Tanit'],Mesopotamian:['Enki','Ishtar','Nisaba'],Egyptian:['Anubis','Isis','Ra'],Roman:['Mars','Minerva','Neptune']}
export const myths=Object.keys(gods)
export const power={
 Aphrodite:'Score 9 points.',Hades:'Build a discarded card for free.',Zeus:'Discard any card in the structure and claim its token.',Astarte:'Gain 7 protected coins. Each one left scores a point.',Baal:'Take a brown or gray building from your rival.',Tanit:'Collect 12 coins.',Enki:'Choose one of two reserve progress tokens.',Ishtar:'Gain the law symbol.',Nisaba:'Copy a science symbol from a rival building.',Anubis:'Dismantle a wonder and discard its foundation.',Isis:'Use a discarded card to build a free wonder.',Ra:'Take an unbuilt wonder from your rival.',Mars:'Advance two military spaces.',Minerva:'Block the next advance onto one space.',Neptune:'Discard one military token, then use another against your rival.',Gate:'Invoke a top card from a mythology deck for free.'
}
myths.forEach((myth,i)=>add(temples,'temple',myth+' Grand Temple',30,['sssgp','wsgpp','wwwgp','cccgp','csggp'][i],0,{myth}))
;[0,0,1,1,1,2,2].forEach((section,i)=>add(senators,'white',['Left','Middle','Right'][section]+' Politician '+(i+1),26,'',0,{section}))
for(let i=1;i<=6;i++)add(senators,'black','Conspirator '+i,27)
export const decrees={
 'Study discount':'Ignore one resource or the coin cost on green cards.','Military discount':'Ignore one resource or the coin cost on red cards.','Commerce discount':'Ignore one resource or the coin cost on yellow cards.','Wonder discount':'Wonders cost one fewer resource.',
 'Civilian revenue':'Both cities’ blue builds pay you the Age in coins.','Science revenue':'Both cities’ green builds pay you the Age in coins.','Commerce revenue':'Both cities’ yellow builds pay you the Age in coins.','Military revenue':'Both cities’ red builds pay you the Age in coins.','Wonder revenue':'Both cities’ wonder builds pay you the Age in coins.',
 'Raw trade':'Pay 1 less for wood, clay and stone, minimum 1.','Goods trade':'Pay 1 less for glass and papyrus, minimum 1.','Senate actions':'Count two extra blue cards for Senate actions.','Military shield':'Control of this decree grants one shield.','Discard bonus':'Earn 2 extra coins when selling.','Shared chains':'Use your rival’s chains as well as your own.','Conspirator replay':'Recruiting a conspirator grants a replay.'
}
export const plots={
 Blackmail:'Take half your rival’s coins, rounded up. You may move influence.',Coercion:'Exchange matching blue or green buildings, then optionally move influence.',Coup:'Advance two military spaces.',Embezzlement:'Gain a coin per cube you have. Your rival loses one per cube they have.',Espionage:'Claim a progress token from the reserve.',Expropriation:'Discard a rival blue card. You may move influence.',Extortion:'Take a rival’s unbuilt wonder. You may move influence.',Foreclosure:'Take a rival’s brown or gray card.','Inside Influence':'Move a decree to a different chamber. You may move influence.',Obscurantism:'Remove a progress token from the game.','Political Maneuver':'Add a cube, remove a rival cube and optionally move a cube.','Property Fraud':'Build a non-senator from the bottom row free.',Sabotage:'Permanently remove a rival’s built wonder.',Swindle:'Discard a rival yellow card. You may move influence.',Treason:'Build one excluded Age card for free.','Turn of Events':'Discard one or two open cards. You may move influence.'
}
