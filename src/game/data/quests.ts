// Quests of Nine Dragon Stack: the main line (信使 · The Courier), side quests from the people of each level,
// and bounties from the wall on Nine Dragon Square.
// XP guide: a same-level kill is worth about 20 + 12 * level. Main quests pay 5-8 kills, side quests 3-4.

import type { QuestDef } from '../types';

// ====================================================================================== MAIN

const MAIN: QuestDef[] = [
  // ------------------------------------------------ L5 Taiping Ward
  {
    id: 'mq01_courier', kind: 'main', name: 'The Courier', zh: '信使', level: 1,
    summary: 'You came up from the South Gate with a jade seal addressed to Granny Mei of the Jade Rabbit Teahouse. Deliver it.',
    steps: [
      {
        title: 'Papers, Please',
        world: { banner: '九龍疊城 · Nine Dragon Stack' },
        objectives: [
          { type: 'talk', npc: 'sergeant_lam', text: 'Show your papers to Sergeant Lam at the south arch' },
        ],
        onComplete: { speaker: 'sergeant_lam', lines: [
          'Courier, eh? Parcel for the Jade Rabbit. Granny Mei has been out to this arch asking for three days.',
          'Teahouse is across the square, west side. Do not feed the sweepers. Do not lend anyone an umbrella. Especially me.',
        ] },
      },
      {
        title: 'The Jade Rabbit',
        objectives: [
          { type: 'talk', npc: 'granny_mei', text: 'Deliver the jade seal to Granny Mei' },
        ],
        onComplete: { speaker: 'granny_mei', lines: [
          'Three days. The tea went cold twice.',
          'This seal opens the Heart Pavilion. The city has a dragon in it, child. Nine of them, really. And they are going dark, one street at a time.',
          'Here. An old courier\'s hook. Wear it on your wrist. You will need to climb.',
        ] },
      },
    ],
    reward: { xp: 200, cash: 30, ability: 'grapple', items: [{ id: 'tea_chrysanthemum', count: 3 }] },
  },
  {
    id: 'mq02_rats', kind: 'main', name: 'Rats in the Vein', zh: '鼠囓龍脈', level: 2, requires: ['mq01_courier'],
    summary: 'Someone is cutting copper out of the dragon vein under Taiping Ward. Granny Mei suspects the Rat Gang.',
    steps: [
      {
        title: 'Learn the Hook',
        hint: 'Aim at a sign, a mast or a balcony.',
        objectives: [{ type: 'traverse', kind: 'grapple', count: 3, text: 'Grapple up to three balconies' }],
        onComplete: { speaker: 'granny_mei', lines: [
          'Good. Now you are a courier who can be in two places: down here, and up there.',
          'Rat Alley, east of the Throat. The lights in that quarter flicker every night at the same hour. Go and see who is eating them.',
        ] },
      },
      {
        title: 'Rat Alley',
        world: { banner: '老鼠巷 · Rat Alley' },
        objectives: [
          { type: 'reach', place: 'rat_alley', text: 'Find Rat Alley' },
          { type: 'kill', typeId: 'rat_tough', place: 'rat_alley', count: 5, text: 'Teach the Rat Gang some manners' },
        ],
      },
      {
        title: 'Cut the Taps',
        hint: 'Copper clamps on the old vein cable. Some are up on the walls.',
        world: { enable: ['tap_rat_1', 'tap_rat_2', 'tap_rat_3'] },
        objectives: [
          { type: 'interact', target: 'tap_rat_1', text: 'Rip out the first wire-tap' },
          { type: 'interact', target: 'tap_rat_2', text: 'Rip out the wire-tap on the wall' },
          { type: 'interact', target: 'tap_rat_3', text: 'Rip out the last wire-tap' },
        ],
      },
      {
        title: 'The Rat King',
        world: { banner: '鼠王 · Rat King Lo', spawn: [{ typeId: 'rat_king', place: 'rat_alley', count: 1, level: 3, elite: true }] },
        objectives: [{ type: 'kill', typeId: 'rat_king', count: 1, text: 'Dethrone Rat King Lo' }],
        onComplete: { speaker: 'granny_mei', lines: [
          'Copper taps on the dragon vein. Rats do not think that big.',
          'Somebody paid them. Somebody with neon in their eyes.',
        ] },
      },
    ],
    reward: { xp: 290, cash: 50, items: [{ id: 'dumpling_har_gow', count: 3 }] },
  },
  {
    id: 'mq03_heart', kind: 'main', name: 'Heart of the Dragon', zh: '龍心', level: 3, requires: ['mq02_rats'],
    summary: 'Take the jade seal across the red bridges to the Heart Pavilion, hung in the middle of the Dragon\'s Throat.',
    steps: [
      {
        title: 'The Red Bridges',
        world: { banner: '龍喉 · The Dragon\'s Throat', spawn: [{ typeId: 'sweeper_sparker', place: 'heart_pavilion', count: 4, level: 3 }] },
        objectives: [
          { type: 'reach', place: 'heart_pavilion', text: 'Cross a red bridge to the Heart Pavilion' },
          { type: 'kill', typeId: 'sweeper_sparker', place: 'heart_pavilion', count: 4, text: 'Smash the hijacked sweepers' },
        ],
      },
      {
        title: 'Relight the Seal',
        world: { enable: ['seal_5'] },
        objectives: [{ type: 'interact', target: 'seal_5', text: 'Relight the seal in the Heart Pavilion' }],
        onComplete: { speaker: 'jiulong', lines: [
          '...warm. Someone warm.',
          'I am Jiulong. Nine of me, one over each street. Eight are going quiet.',
          'Below you the market\'s lanterns are failing. Go down, Courier.',
        ] },
      },
      {
        title: 'Back to the Teahouse',
        objectives: [{ type: 'talk', npc: 'granny_mei', text: 'Tell Granny Mei what the seal said' }],
        onComplete: { speaker: 'granny_mei', lines: [
          'It spoke to you? It has not spoken to me in forty years.',
          'Take the stairs down to the Lantern Market. Auntie Seven hears everything that is said over a bowl of noodles.',
        ] },
      },
    ],
    reward: { xp: 360, cash: 80, items: [{ id: 'tea_puer', count: 1 }] },
  },

  // ------------------------------------------------ L4 Lantern Market
  {
    id: 'mq04_market', kind: 'main', name: 'Lanterns Going Out', zh: '燈滅', level: 4, requires: ['mq03_heart'],
    summary: 'The Lantern Market is dimming. Someone carried its seal-light away in a crate. Find out who.',
    steps: [
      {
        title: 'Down to the Market',
        objectives: [
          { type: 'level', cityLevel: 4, text: 'Go down to the Lantern Market' },
          { type: 'talk', npc: 'auntie_seven', text: 'Ask Auntie Seven what she has heard' },
        ],
        onComplete: { speaker: 'auntie_seven', lines: [
          'Neon Visors. Every night this week, up and down the Throat with a crate on a pole between two of them.',
          'Ask the Seer. He is blind, not deaf.',
        ] },
      },
      {
        title: 'The Blind Seer',
        objectives: [{ type: 'talk', npc: 'blind_seer', text: 'Have your fortune told' }],
        onComplete: { speaker: 'blind_seer', lines: [
          'The abacus says: mahjong parlour. Back room. A ledger in a safe.',
          'It also says you will spill broth on your left sleeve. It is never wrong about the small things.',
        ] },
      },
      {
        title: 'Thirteen Orphans',
        world: {
          banner: '十三么麻雀館 · Thirteen Orphans Parlour',
          spawn: [{ typeId: 'visor_gunner', place: 'mahjong', count: 3, level: 4 }, { typeId: 'visor_blade', place: 'mahjong', count: 2, level: 4 }],
        },
        objectives: [
          { type: 'reach', place: 'mahjong', text: 'Walk into the Thirteen Orphans Parlour' },
          { type: 'kill', place: 'mahjong', count: 5, text: 'Clear the Visors out of the parlour' },
        ],
      },
      {
        title: 'The Ledger',
        world: { enable: ['safe_mahjong'] },
        objectives: [
          { type: 'interact', target: 'safe_mahjong', text: 'Crack the back-room safe' },
          { type: 'talk', npc: 'fat_cheung', text: 'Make Fat Cheung read his own ledger' },
        ],
        onComplete: { speaker: 'fat_cheung', lines: [
          'Fine! Fine. The Visors pay me to keep a seat warm for Red Pole Kwan.',
          'He took something glowing out of the market seal. Took it to the den on the west rim. I count tiles, not crates!',
        ] },
      },
    ],
    reward: { xp: 440, cash: 100, weapon: 'crossbow' },
  },
  {
    id: 'mq05_red_pole', kind: 'main', name: 'Red Pole', zh: '紅棍', level: 5, requires: ['mq04_market'],
    summary: 'Red Pole Kwan, the Neon Visors\' enforcer, holds the market\'s seal-light in his den on the west rim.',
    steps: [
      {
        title: 'The Den',
        world: { banner: '紅棍堂 · Red Pole Den' },
        objectives: [
          { type: 'reach', place: 'red_pole_den', text: 'Find the Red Pole Den' },
          { type: 'kill', place: 'red_pole_den', count: 8, text: 'Break the den\'s guard' },
        ],
      },
      {
        title: 'Red Pole Kwan',
        world: { banner: '紅棍關 · Red Pole Kwan', spawn: [{ typeId: 'red_pole_kwan', place: 'red_pole_den', count: 1, level: 6, elite: true }] },
        objectives: [{ type: 'kill', typeId: 'red_pole_kwan', count: 1, text: 'Beat Red Pole Kwan' }],
        onComplete: { speaker: 'narrator', lines: [
          'Kwan spits a tooth onto the mat. "You think I am the top of anything? I am a pole. Somebody holds the pole."',
          'In his fist: a seal-core, still warm, wrapped in a napkin embroidered with a golden carp.',
        ] },
      },
      {
        title: 'Light the Market',
        world: { enable: ['seal_4'] },
        objectives: [{ type: 'interact', target: 'seal_4', text: 'Relight the seal under the lantern roof' }],
        onComplete: { speaker: 'jiulong', lines: [
          'The lanterns breathe. Thank you, little Courier.',
          'Above you, the terraces. A man there reads seals for a living. Ask him what he has read lately.',
        ] },
      },
    ],
    reward: { xp: 520, cash: 110, items: [{ id: 'tonic_ginseng', count: 2 }] },
  },

  // ------------------------------------------------ L6 Teahouse Terraces
  {
    id: 'mq06_terraces', kind: 'main', name: 'The Terraces', zh: '茶臺', level: 5, requires: ['mq05_red_pole'],
    summary: 'Ride the cable car up to the Teahouse Terraces and find Master Yuen, the seal-carver.',
    steps: [
      {
        title: 'Cable Car',
        objectives: [
          { type: 'reach', place: 'cablecar_4', text: 'Find the cable car landing by the noodle stall' },
          { type: 'traverse', kind: 'cablecar', count: 1, text: 'Ride the cable car up to the Terraces' },
        ],
        onComplete: { speaker: 'operator_fung', lines: [
          'Mind the gap. It is three hundred metres.',
          'Calligrapher? Up the north lane. Follow the smell of ink and disappointment.',
        ] },
      },
      {
        title: 'The Seal-Carver',
        objectives: [{ type: 'talk', npc: 'master_yuen', text: 'Show the jade seal to Master Yuen' }],
        onComplete: { speaker: 'master_yuen', lines: [
          'Mm. Granny Mei\'s jade. I carved the face of this one when I was nineteen.',
          'Take this rubbing. Hold it near a seal and it shows you which way the vein runs.',
          'The terrace seal sits in the headdress of the opera\'s dragon. Tonight\'s show. Front row.',
        ] },
      },
      {
        title: 'Front Row',
        objectives: [{ type: 'reach', place: 'opera', text: 'Take your seat at the Opera Stage' }],
      },
    ],
    reward: { xp: 520, cash: 110, items: [{ id: 'q_seal_rubbing', count: 1 }] },
  },
  {
    id: 'mq07_opera', kind: 'main', name: 'Opera of Swords', zh: '刀戲', level: 6, requires: ['mq06_terraces'],
    summary: 'The terrace seal is hidden in the opera\'s dragon headdress. Tonight\'s performance has extra cast.',
    steps: [
      {
        title: 'Curtain Up',
        objectives: [{ type: 'talk', npc: 'madam_plum', text: 'Find the leading lady backstage' }],
        onComplete: { speaker: 'madam_plum', lines: [
          'The dragon headdress? It is on stage, darling. Everything is on stage.',
          'Sit. Third gong. Do not clap until the drums stop.',
        ] },
      },
      {
        title: 'The Drums Stop',
        hint: 'They knew which seat was yours.',
        world: {
          banner: '鑼停 · The drums stop. The painted faces draw steel.',
          spawn: [
            { typeId: 'painted_face', place: 'opera', count: 4, level: 6 },
            { typeId: 'visor_blade', place: 'opera', count: 4, level: 5 },
            { typeId: 'visor_gunner', place: 'opera', count: 2, level: 5 },
          ],
        },
        objectives: [{ type: 'kill', place: 'opera', count: 10, text: 'Survive the opera ambush' }],
      },
      {
        title: 'The Dragon\'s Headdress',
        world: { enable: ['seal_6'] },
        objectives: [{ type: 'interact', target: 'seal_6', text: 'Relight the seal in the dragon headdress' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Three of nine. My terraces sing again.',
          'They knew your seat, Courier. Ask yourself who sold it.',
        ] },
      },
    ],
    reward: { xp: 600, cash: 130, items: [{ id: 'dit_da_jow', count: 2 }] },
  },
  {
    id: 'mq08_umbrella', kind: 'main', name: 'Oil-Paper Umbrella', zh: '油紙傘', level: 6, requires: ['mq07_opera'],
    summary: 'The stolen seals went down the Throat. Tea master Lu at the Cloud-Mist Teahouse can teach you to follow them.',
    steps: [
      {
        title: 'Tea Master Lu',
        objectives: [{ type: 'talk', npc: 'tea_master_lu', text: 'Visit tea master Lu at the Cloud-Mist Teahouse' }],
        onComplete: { speaker: 'tea_master_lu', lines: [
          'You climb like a cat and fall like a brick.',
          'The Visor Roost, on the north-east roofs. Run there over the rooftops. Clear it. Then we talk about umbrellas.',
        ] },
      },
      {
        title: 'Rooftop Run',
        objectives: [
          { type: 'traverse', kind: 'rooftop', count: 1, text: 'Run the rooftops' },
          { type: 'reach', place: 'visor_roost', text: 'Reach the Visor Roost' },
        ],
      },
      {
        title: 'Clear the Roost',
        world: { banner: '霓虹巢 · Visor Roost' },
        objectives: [{ type: 'kill', place: 'visor_roost', count: 6, text: 'Clear the Visors off the roost' }],
      },
      {
        title: 'Open Late',
        objectives: [{ type: 'talk', npc: 'tea_master_lu', text: 'Return to tea master Lu' }],
        onComplete: { speaker: 'tea_master_lu', lines: [
          'Good. Now forget everything you know about falling.',
          'Open it late. Open it late, and lean.',
          'The crates went down the Throat to the Ghost Alleys. You will follow them the fast way.',
        ] },
      },
    ],
    reward: { xp: 600, cash: 130, ability: 'glide', items: [{ id: 'tea_cloud_mist', count: 3 }] },
  },
  {
    id: 'mq09_dive', kind: 'main', name: 'The Throat', zh: '墜龍喉', level: 7, requires: ['mq08_umbrella'],
    summary: 'Dive the Dragon\'s Throat from the Terraces, past the Market and Taiping Ward, and glide out on the Ghost Alleys.',
    steps: [
      {
        title: 'The Leap',
        hint: 'Couriers have always jumped from the plank over the Throat.',
        objectives: [{ type: 'reach', place: 'throat_leap', text: 'Walk out on the Leap' }],
      },
      {
        title: 'Into the Throat',
        hint: 'Step off the plank. Do not open the umbrella yet.',
        world: { banner: '墜龍喉 · Nine levels of neon mist below.' },
        objectives: [{ type: 'traverse', kind: 'freefall', count: 1, text: 'Dive into the Dragon\'s Throat' }],
      },
      {
        title: 'Open Late',
        objectives: [
          { type: 'traverse', kind: 'glide', count: 1, text: 'Pop the umbrella and glide out' },
          { type: 'level', cityLevel: 3, text: 'Land in the Ghost Alleys' },
        ],
      },
      {
        title: 'Paper Offering Street',
        objectives: [{ type: 'reach', place: 'paper_street', text: 'Find Paper Offering Street' }],
        onComplete: { speaker: 'narrator', lines: [
          'Paper houses. Paper servants. Paper cars with paper chauffeurs. Everything a dead man needs, and nothing a living one can use.',
          'The dead panels overhead have not shown a sky in years. Somewhere a gong is being struck, slowly.',
        ] },
      },
    ],
    reward: { xp: 680, cash: 140 },
  },

  // ------------------------------------------------ L3 Ghost Alleys
  {
    id: 'mq10_blackout', kind: 'main', name: 'When the Neon Dies', zh: '霓虹死', level: 7, requires: ['mq09_dive'],
    summary: 'The Daoist cyber-priest Shek tends the Altar of Wires. He knows what walks here when the lights go.',
    steps: [
      {
        title: 'Altar of Wires',
        objectives: [{ type: 'talk', npc: 'priest_shek', text: 'Find the priest at the Altar of Wires' }],
        onComplete: { speaker: 'priest_shek', lines: [
          'You smell of the terraces. And of something else.',
          'Stand still. The lights are about to go.',
        ] },
      },
      {
        title: 'Blackout',
        hint: 'Watch for the eyes. Your blade is the only light.',
        world: { banner: '停電 · Every sign on the level dies at once.', happening: 'blackout' },
        objectives: [{ type: 'kill', typeId: 'wired_jiangshi', cityLevel: 3, count: 8, text: 'Survive the blackout' }],
      },
      {
        title: 'The Rubbing',
        objectives: [{ type: 'talk', npc: 'priest_shek', text: 'Show Priest Shek the seal rubbing' }],
        onComplete: { speaker: 'priest_shek', lines: [
          'This rubbing. Who gave it to you?',
          'It is not a map, child. It is a beacon. Every time you held it near a seal, someone in a visor saw the light.',
          'The parlour. The opera. The roost. They always knew where you would be. Your seal-carver sold you.',
        ] },
      },
    ],
    reward: { xp: 680, cash: 150, items: [{ id: 'talisman_vermilion', count: 2 }] },
  },
  {
    id: 'mq11_ossuary', kind: 'main', name: 'The Ossuary', zh: '骨殖房', level: 8, requires: ['mq10_blackout'],
    summary: 'The Ghost Alleys\' seal lies in the Ossuary, under the feet of the oldest jiangshi in the city.',
    steps: [
      {
        title: 'Coffin Row',
        objectives: [
          { type: 'reach', place: 'coffin_row', text: 'Walk the length of Coffin Row' },
          { type: 'kill', archetype: 'jiangshi', place: 'coffin_row', count: 6, text: 'Put the hoppers back to bed' },
        ],
      },
      {
        title: 'The Elder',
        world: { banner: '骨殖房 · Something old stands up.', spawn: [{ typeId: 'ossuary_elder', place: 'ossuary', count: 1, level: 9, elite: true }] },
        objectives: [
          { type: 'reach', place: 'ossuary', text: 'Enter the Ossuary' },
          { type: 'kill', typeId: 'ossuary_elder', count: 1, text: 'Lay the Elder of the Ossuary to rest' },
        ],
      },
      {
        title: 'Seal of the Alleys',
        world: { enable: ['seal_3'] },
        objectives: [{ type: 'interact', target: 'seal_3', text: 'Relight the seal in the Ossuary' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Four. The dead lie down again. Mostly.',
          'The rail city above is loud with stolen things. A lieutenant runs the trains, and the trains run through me.',
        ] },
      },
    ],
    reward: { xp: 750, cash: 160, items: [{ id: 'tonic_ginseng', count: 2 }] },
  },

  // ------------------------------------------------ L7 Rail City
  {
    id: 'mq12_monorail', kind: 'main', name: 'The 9:40', zh: '九點四十', level: 8, requires: ['mq11_ossuary'],
    summary: 'The Iron Rail gang owns the monorail. Lieutenant Chau rides the roof of the 9:40 through the Needle Tower every night.',
    steps: [
      {
        title: 'Rail City',
        objectives: [
          { type: 'level', cityLevel: 7, text: 'Climb to Rail City' },
          { type: 'talk', npc: 'conductor_pang', text: 'Find Conductor Pang at Southern Cross' },
        ],
        onComplete: { speaker: 'conductor_pang', lines: [
          'Iron Rail ride my 9:40 like they own it. They do, mostly.',
          'Lieutenant Chau stands on the roof of car three every night. Tickets, please. Yours is free.',
        ] },
      },
      {
        title: 'All Aboard',
        objectives: [{ type: 'traverse', kind: 'monorail', count: 1, text: 'Ride the monorail out of Southern Cross' }],
      },
      {
        title: 'Roof Fight',
        hint: 'The tunnel through the Needle Tower is low. Duck, or be the one who falls.',
        world: {
          banner: '針樓 · Through the Needle Tower',
          spawn: [
            { typeId: 'iron_rail_lieutenant', place: 'needle_tower', count: 1, level: 9, elite: true },
            { typeId: 'iron_rail_cutter', place: 'needle_tower', count: 3, level: 8 },
          ],
        },
        objectives: [{ type: 'kill', typeId: 'iron_rail_lieutenant', count: 1, text: 'Beat Lieutenant Chau on the train roof' }],
        onComplete: { speaker: 'narrator', lines: [
          'Chau hangs off the coupling by one hand. "The ink-man said you would be on the 9:40. Three hundred taels for your seat number."',
          'He lets go. The Needle Tower swallows the sound.',
          'His guandao is still on the roof, hooked over the rail as if it were waiting for a new owner.',
        ] },
      },
    ],
    reward: { xp: 750, cash: 170, weapon: 'guandao' },
  },
  {
    id: 'mq13_dragon_line', kind: 'main', name: 'The Dragon Line', zh: '龍脈線', level: 9, requires: ['mq12_monorail'],
    summary: 'With Chau gone, take Iron Rail Hall, throw the signal lever and free the seal on the Needle Tower track.',
    steps: [
      {
        title: 'Iron Rail Hall',
        world: { banner: '鐵軌堂 · Iron Rail Hall' },
        objectives: [
          { type: 'reach', place: 'iron_rail_hq', text: 'Storm Iron Rail Hall' },
          { type: 'kill', place: 'iron_rail_hq', count: 10, text: 'Break the Iron Rail gang' },
        ],
      },
      {
        title: 'The Brass Lever',
        world: { enable: ['lever_signal'] },
        objectives: [
          { type: 'interact', target: 'lever_signal', text: 'Throw the brass lever on the Signal Tower' },
          { type: 'talk', npc: 'signalman_yau', text: 'Explain yourself to the signalman' },
        ],
        onComplete: { speaker: 'signalman_yau', lines: [
          'You have rerouted every train in the city. Brilliant. Horrible. Brilliant.',
          'The seal is on the track inside the Needle Tower. Nothing stops there now. Go.',
        ] },
      },
      {
        title: 'Needle Tower',
        world: { enable: ['seal_7'] },
        objectives: [{ type: 'interact', target: 'seal_7', text: 'Relight the seal on the Needle Tower track' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Five. I can stretch again.',
          'Call me from any dock on the Throat, Courier, and I will carry you. I am long enough now.',
        ] },
      },
    ],
    reward: { xp: 830, cash: 180, ability: 'dragonLine', items: [{ id: 'pill_dragon_vein', count: 1 }] },
  },

  // ------------------------------------------------ L2 Rust Foundry
  {
    id: 'mq14_foundry', kind: 'main', name: 'Something Loud', zh: '響物', level: 10, requires: ['mq13_dragon_line'],
    summary: 'The foundry seal has gone dark and the welders have gone strange. Old Tie the smith has an idea, and it is loud.',
    steps: [
      {
        title: 'Down to the Heat',
        objectives: [
          { type: 'traverse', kind: 'dragonline', count: 1, text: 'Ride the Dragon Line' },
          { type: 'level', cityLevel: 2, text: 'Reach the Rust Foundry' },
        ],
      },
      {
        title: 'Old Tie',
        objectives: [{ type: 'talk', npc: 'old_tie', text: 'Find Old Tie\'s Forge' }],
        onComplete: { speaker: 'old_tie', lines: [
          'Courier. From Granny Mei? She still owes me for a kettle.',
          'Furnace seal is dark and the welders have gone funny in the head. Bring me scrap from the yard and I will build you something loud.',
        ] },
      },
      {
        title: 'Scrapyard',
        world: { banner: '廢鐵場 · Scrapyard' },
        objectives: [
          { type: 'kill', typeId: 'scrap_mech', place: 'scrapyard', count: 5, text: 'Take apart the scavenger mechs' },
          { type: 'collect', item: 'mat_scrap', count: 8, text: 'Gather 8 scrap iron' },
        ],
      },
      {
        title: 'Gold and Cinnabar',
        objectives: [{ type: 'talk', npc: 'old_tie', text: 'Bring the scrap to Old Tie' }],
        onComplete: { speaker: 'old_tie', lines: [
          'Firework launcher. Gold and cinnabar. Point it away from the forge.',
          'Away from the FORGE.',
        ] },
      },
    ],
    reward: { xp: 910, cash: 200, weapon: 'firework' },
  },
  {
    id: 'mq15_furnace', kind: 'main', name: 'The Great Furnace', zh: '大爐', level: 11, requires: ['mq14_foundry'],
    summary: 'The Visors jammed the furnace damper with the foundry seal still in it. The pumps that hold the black water down are failing.',
    steps: [
      {
        title: 'Chief Engineer Ma',
        objectives: [{ type: 'talk', npc: 'engineer_ma', text: 'Find Chief Engineer Ma in the Pump Hall' }],
        onComplete: { speaker: 'engineer_ma', lines: [
          'The pumps hold the sump down. The furnace drives the pumps. The furnace is choking.',
          'They jammed the damper with the seal still in it. Open it, and stand well back.',
        ] },
      },
      {
        title: 'Into the Furnace',
        world: { banner: '大爐 · The Great Furnace breathes.', happening: 'steam_burst' },
        objectives: [
          { type: 'reach', place: 'great_furnace', text: 'Walk the catwalks into the Great Furnace' },
          { type: 'kill', place: 'great_furnace', count: 8, text: 'Clear the furnace floor' },
        ],
      },
      {
        title: 'The Damper',
        world: { enable: ['lever_damper', 'seal_2'] },
        objectives: [
          { type: 'interact', target: 'lever_damper', text: 'Heave the damper open' },
          { type: 'interact', target: 'seal_2', text: 'Relight the furnace seal' },
        ],
        onComplete: { speaker: 'jiulong', lines: [
          'Six. The pumps turn. The black water stays below.',
          'Now up, very far up. The glass people keep records of who owns whom.',
        ] },
      },
    ],
    reward: { xp: 990, cash: 220, items: [{ id: 'mat_jade_chip', count: 2 }] },
  },

  // ------------------------------------------------ L8 Cloud Pavilions
  {
    id: 'mq16_archive', kind: 'main', name: 'Hall of Records', zh: '檔案閣', level: 11, requires: ['mq15_furnace'],
    summary: 'Every crate, every napkin, points at the Golden Carp. The archive on the Cloud Pavilions knows who owns it.',
    steps: [
      {
        title: 'Cloud Pavilions',
        objectives: [
          { type: 'level', cityLevel: 8, text: 'Rise to the Cloud Pavilions' },
          { type: 'talk', npc: 'keeper_yan', text: 'Ask the archive keeper about the Golden Carp' },
        ],
        onComplete: { speaker: 'keeper_yan', lines: [
          'The Golden Carp. Deeds, leases, debts. Madam Xu holds paper on half this level.',
          'And on the pagoda above us. The lease is signed by an abbot. No family name. Abbots never have one.',
        ] },
      },
      {
        title: 'The Glass Teahouse',
        objectives: [{ type: 'talk', npc: 'lady_bai', text: 'Call on Lady Bai at the Glass Teahouse' }],
        onComplete: { speaker: 'lady_bai', lines: [
          'Xu? We play cards on Thursdays. She cheats beautifully.',
          'Her porcelain guards walked out of the barracks last week. Ask their captain why. Use small words. He is furniture.',
        ] },
      },
    ],
    reward: { xp: 990, cash: 220, items: [{ id: 'tea_iron_goddess', count: 2 }] },
  },
  {
    id: 'mq17_porcelain', kind: 'main', name: 'Porcelain Captain', zh: '白瓷校尉', level: 12, requires: ['mq16_archive'],
    summary: 'The porcelain guards of the Cloud Pavilions have new orders from somewhere above. Break their captain and take back the seal.',
    steps: [
      {
        title: 'The Barracks',
        world: { banner: '白瓷營 · Porcelain Barracks' },
        objectives: [
          { type: 'reach', place: 'barracks', text: 'March on the Porcelain Barracks' },
          { type: 'kill', typeId: 'porcelain_guard', place: 'barracks', count: 8, text: 'Shatter the porcelain guard' },
        ],
      },
      {
        title: 'Captain Bai',
        world: { spawn: [{ typeId: 'porcelain_captain', place: 'barracks', count: 1, level: 12, elite: true }] },
        objectives: [{ type: 'kill', typeId: 'porcelain_captain', count: 1, text: 'Break Porcelain Captain Bai' }],
        onComplete: { speaker: 'narrator', lines: [
          'The captain\'s face cracks along an old glaze line. Inside: a nest of copper wire, wound tight as a prayer.',
          'Someone rewrote his orders from above. The wire runs up, toward the hum of the pagoda.',
        ] },
      },
      {
        title: 'Jade Garden',
        world: { enable: ['seal_8'] },
        objectives: [{ type: 'interact', target: 'seal_8', text: 'Relight the seal in the Jade Garden' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Seven. Two left: the deepest and the highest.',
          'Go to the bottom, Courier. The fort my first stones were laid on still has a keeper.',
        ] },
      },
      {
        title: 'A Gift from the Glass House',
        objectives: [{ type: 'talk', npc: 'lady_bai', text: 'Tell Lady Bai about her neighbour\'s furniture' }],
        onComplete: { speaker: 'lady_bai', lines: [
          'Wire. In my captain. How vulgar.',
          'Take this rope dart. It was my first husband\'s. He did not need it, in the end. Neither did the second one.',
        ] },
      },
    ],
    reward: { xp: 1070, cash: 240, weapon: 'ropedart' },
  },

  // ------------------------------------------------ L1 The Sump
  {
    id: 'mq18_sump', kind: 'main', name: 'The Black Water', zh: '沉淵', level: 13, requires: ['mq17_porcelain'],
    summary: 'Go down to the Sump, where the city stands in black water on an older city, and find the way into the drowned fort.',
    steps: [
      {
        title: 'The Bottom of Everything',
        objectives: [
          { type: 'level', cityLevel: 1, text: 'Descend to the Sump' },
          { type: 'reach', place: 'sump_dock', text: 'Find the Sump Dock' },
        ],
      },
      {
        title: 'The Ferryman',
        objectives: [{ type: 'talk', npc: 'ferryman', text: 'Hire the ferryman' }],
        onComplete: { speaker: 'ferryman', lines: [
          'Fort or restaurant? Everybody wants one or the other.',
          'Fort first. The old General does not like to be second.',
        ] },
      },
      {
        title: 'Fort Breach',
        world: { banner: '寨缺 · The fort under the city', spawn: [{ typeId: 'ghost_soldier', place: 'fort_breach', count: 4, level: 13 }] },
        objectives: [
          { type: 'reach', place: 'fort_breach', text: 'Pole across to the Fort Breach' },
          { type: 'kill', typeId: 'ghost_soldier', place: 'fort_breach', count: 4, text: 'Get past the ghost garrison' },
        ],
      },
    ],
    reward: { xp: 1140, cash: 260, items: [{ id: 'congee_century', count: 4 }] },
  },
  {
    id: 'mq19_fort', kind: 'main', name: 'The Drowned Fort', zh: '沉寨', level: 14, requires: ['mq18_sump'],
    summary: 'Fight hall by hall through the stone fort the whole city was built on, to the Drowned General at its gate.',
    steps: [
      {
        title: 'Through the Breach',
        world: { enable: ['door_fort'] },
        objectives: [{ type: 'interact', target: 'door_fort', text: 'Squeeze through the breach' }],
      },
      {
        title: 'Hall by Hall',
        world: { banner: '沉寨 · The Drowned Fort' },
        objectives: [
          { type: 'dungeon', dungeon: 'fort', text: 'Fight through the fort to its great hall' },
          { type: 'boss', typeId: 'drowned_general', text: 'Face the Drowned General' },
        ],
        onComplete: { speaker: 'narrator', lines: [
          'The General kneels in the black water. "Eight hundred years I have kept this gate. You fight like someone worth handing it to."',
          'He opens his gauntlet. The sump seal is there, cold and whole. He never lost it. He was waiting for someone to take it from him.',
          'Beside him, a thunder-cannon older than the city. "Take that too. I will not need it now."',
        ] },
      },
      {
        title: 'The Deepest Seal',
        world: { enable: ['seal_1'] },
        objectives: [{ type: 'interact', target: 'seal_1', text: 'Set the sump seal back in the fort gate' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Eight. Only the crown is dark now.',
          'And something under the crown hums with all my voices at once. That is not me, Courier. That is not me.',
        ] },
      },
    ],
    reward: { xp: 1220, cash: 280, weapon: 'thunder' },
  },
  {
    id: 'mq20_golden_carp', kind: 'main', name: 'The Golden Carp', zh: '金鯉舫', level: 15, requires: ['mq19_fort'],
    summary: 'Madam Xu bought every stolen seal. Board her floating restaurant and fight deck by deck down to her.',
    steps: [
      {
        title: 'An Invitation',
        objectives: [{ type: 'talk', npc: 'grandmother_sha', text: 'Ask Grandmother Sha for a way aboard' }],
        onComplete: { speaker: 'grandmother_sha', lines: [
          'Xu came up from these stilts, you know. Sold fish heads off a plank. Now she sells cities.',
          'Take my invitation. I never go. The food is too rich and the hosts eat the guests.',
        ] },
      },
      {
        title: 'The Gangway',
        world: { enable: ['door_restaurant'] },
        objectives: [
          { type: 'reach', place: 'gangway', text: 'Walk up the Golden Carp gangway' },
          { type: 'interact', target: 'door_restaurant', text: 'Show your invitation at the door' },
        ],
      },
      {
        title: 'Deck by Deck',
        world: { banner: '金鯉舫 · The Golden Carp' },
        objectives: [
          { type: 'dungeon', dungeon: 'restaurant', text: 'Fight through the banquet halls up to the terrace' },
          { type: 'boss', typeId: 'madam_xu', text: 'Settle the bill with Madam Xu' },
        ],
        onComplete: { speaker: 'narrator', lines: [
          'Madam Xu folds her fans one last time. "I sold him the seals. He promised me a city that answers to one voice."',
          '"Whose voice did you think it would be, Courier? Not mine. Never mine." She presses a warm key into your hand. "Go and tell him the bill is unpaid."',
        ] },
      },
    ],
    reward: { xp: 1300, cash: 320, items: [{ id: 'q_pagoda_key', count: 1 }, { id: 'q_golden_invitation', count: 1 }] },
  },

  // ------------------------------------------------ L9 The Crown
  {
    id: 'mq21_pagoda', kind: 'main', name: 'Root and Roof', zh: '塔', level: 17, requires: ['mq20_golden_carp'],
    summary: 'The Abbot of Wires waits in the server pagoda hung under the crown, fusing the stolen seals into one mind.',
    steps: [
      {
        title: 'The Crown',
        objectives: [
          { type: 'level', cityLevel: 9, text: 'Climb to the Crown' },
          { type: 'talk', npc: 'hermit_lei', text: 'Find the storm hermit at the temple' },
        ],
        onComplete: { speaker: 'hermit_lei', lines: [
          'The pagoda hangs from the crown like a bell from a beam. Its door is on the roof.',
          'The Abbot was one of us once. He prayed to the storm. Then he began to pray to the wires, and the wires answered.',
        ] },
      },
      {
        title: 'Pagoda Cradle',
        world: { enable: ['door_pagoda'], banner: '塔架 · The Pagoda Cradle' },
        objectives: [
          { type: 'reach', place: 'pagoda_roof', text: 'Cross the bridges to the Pagoda Cradle' },
          { type: 'interact', target: 'door_pagoda', text: 'Open the roof hatch with the root key' },
        ],
      },
      {
        title: 'Floor by Floor',
        objectives: [
          { type: 'dungeon', dungeon: 'pagoda', text: 'Descend the pagoda from roof to root' },
          { type: 'boss', typeId: 'abbot_of_wires', text: 'Cut the Abbot of Wires loose' },
        ],
        onComplete: { speaker: 'narrator', lines: [
          'The Abbot\'s arms go still, one cable at a time.',
          '"Too late," he says, almost kindly. "Nine voices are already one. Light the last seal and you will hear it."',
        ] },
      },
      {
        title: 'The Ninth Seal',
        world: { enable: ['seal_9'] },
        objectives: [{ type: 'interact', target: 'seal_9', text: 'Light the ninth seal' }],
        onComplete: { speaker: 'jiulong', lines: [
          'Nine. I... we... I AM.',
          'Courier. Run.',
        ] },
      },
    ],
    reward: { xp: 1530, cash: 400, items: [{ id: 'pill_dragon_vein', count: 3 }] },
  },
  {
    id: 'mq22_nine_coils', kind: 'main', name: 'Nine Dragons Return to One', zh: '九龍歸一', level: 20, requires: ['mq21_pagoda'],
    summary: 'The Abbot\'s wires still bind the nine. The guardian of the city has woken as one raging dragon. Climb into the typhoon and cut it apart.',
    steps: [
      {
        title: 'The Typhoon',
        hint: 'The storm will take your glide. Grapple the masts.',
        world: { banner: '九龍歸一 · The typhoon comes up the Throat.', happening: 'typhoon' },
        objectives: [{ type: 'reach', place: 'dragon_crown', text: 'Climb the spire to the Dragon Crown' }],
      },
      {
        title: 'Dragon of Nine Coils',
        world: { banner: '九龍 · Dragon of Nine Coils', spawn: [{ typeId: 'dragon_of_nine_coils', place: 'dragon_crown', count: 1, level: 20 }] },
        objectives: [{ type: 'boss', typeId: 'dragon_of_nine_coils', text: 'Cut the Dragon of Nine Coils apart' }],
        onComplete: { speaker: 'jiulong', lines: [
          '...nine. Nine of us. Nine streets, nine voices. Thank you for cutting us apart, Courier.',
          'Go down and drink your tea. Granny Mei has had a pot waiting for forty years.',
        ] },
      },
    ],
    reward: { xp: 3000, cash: 1000, items: [{ id: 'charm_coil_scale', count: 1 }] },
  },
];

export const MAIN_QUEST_ORDER: string[] = [
  'mq01_courier', 'mq02_rats', 'mq03_heart', // L5
  'mq04_market', 'mq05_red_pole', // L4
  'mq06_terraces', 'mq07_opera', 'mq08_umbrella', 'mq09_dive', // L6, dive to L3
  'mq10_blackout', 'mq11_ossuary', // L3
  'mq12_monorail', 'mq13_dragon_line', // L7
  'mq14_foundry', 'mq15_furnace', // L2
  'mq16_archive', 'mq17_porcelain', // L8
  'mq18_sump', 'mq19_fort', 'mq20_golden_carp', // L1
  'mq21_pagoda', 'mq22_nine_coils', // L9, Dragon Crown
];

// ====================================================================================== SIDE

const SIDE: QuestDef[] = [
  // ------------------------------------------------ L5 Taiping Ward
  {
    id: 'sq_wishing_ribbon', kind: 'side', name: 'The Wish Ribbon', zh: '許願帶', level: 2, giver: 'little_pearl',
    summary: 'A sweeper bot snatched Little Pearl\'s wish ribbon off the banyan before the wish could take.',
    steps: [
      {
        title: 'Ribbon Thieves',
        objectives: [
          { type: 'kill', typeId: 'sweeper_bot', place: 'sweeper_yard', count: 4, text: 'Search the sweepers in the yard' },
          { type: 'collect', item: 'q_red_ribbon', count: 1, text: 'Recover the red ribbon' },
        ],
      },
      {
        title: 'Back to the Banyan',
        objectives: [{ type: 'talk', npc: 'little_pearl', text: 'Give the ribbon back to Little Pearl' }],
        onComplete: { speaker: 'little_pearl', lines: [
          'It is chewed. It still counts. The tree does not mind chewed.',
          'Do not read it! ...It says I want Uncle Bo\'s sweepers to stop eating ribbons. Now it will come true.',
        ] },
      },
    ],
    reward: { xp: 150, cash: 25, items: [{ id: 'egg_tart', count: 3 }] },
  },
  {
    id: 'sq_tin_hau_purse', kind: 'side', name: 'Incense Money', zh: '香油錢', level: 2, giver: 'keeper_tam',
    summary: 'The Rat Gang lifted the Tin Hau Shrine\'s offering purse. Keeper Tam would like it back before the goddess notices.',
    steps: [
      {
        title: 'Sacrilege',
        objectives: [
          { type: 'kill', typeId: 'rat_shiv', place: 'rat_alley', count: 4, text: 'Shake down the Rat Gang shivs' },
          { type: 'collect', item: 'q_offering_purse', count: 1, text: 'Find the offering purse' },
        ],
      },
      {
        title: 'Return to the Shrine',
        objectives: [{ type: 'talk', npc: 'keeper_tam', text: 'Return the purse to Keeper Tam' }],
        onComplete: { speaker: 'keeper_tam', lines: [
          'Light. They spent some. On egg tarts, by the smell.',
          'The Queen of Heaven forgives. I am only her keeper, and I do not. Here: a coin she has blessed. Do not spend it on egg tarts.',
        ] },
      },
    ],
    reward: { xp: 150, cash: 20, items: [{ id: 'charm_tin_hau_coin', count: 1 }] },
  },
  {
    id: 'sq_bok_bok', kind: 'side', name: 'Bok-Bok', zh: '撲撲', level: 3, giver: 'uncle_bo',
    summary: 'Uncle Bo\'s favourite sweeper, Bok-Bok, has gone rogue with the rest. He would like it reset, not scrapped.',
    steps: [
      {
        title: 'Clear a Path',
        objectives: [{ type: 'kill', typeId: 'sweeper_sparker', place: 'sweeper_yard', count: 3, text: 'Clear the sparking sweepers' }],
      },
      {
        title: 'Hold the Button',
        world: { enable: ['switch_bokbok'] },
        objectives: [{ type: 'interact', target: 'switch_bokbok', text: 'Hold Bok-Bok\'s reset button' }],
      },
      {
        title: 'Good Boy',
        objectives: [{ type: 'talk', npc: 'uncle_bo', text: 'Tell Uncle Bo his sweeper is back' }],
        onComplete: { speaker: 'uncle_bo', lines: [
          'Bok-Bok! You remember me? He remembers me. Look, he is sweeping my shoe.',
          'Somebody uploaded something to all of them. Visors, Pearl says. Pearl says a lot.',
        ] },
      },
    ],
    reward: { xp: 190, cash: 40, items: [{ id: 'charm_monkey_knot', count: 1 }] },
  },

  // ------------------------------------------------ L4 Lantern Market
  {
    id: 'sq_cricket', kind: 'side', name: 'Three Rounds in the Pit', zh: '鬥場三回', level: 5, giver: 'bookie_sung',
    summary: 'Bookie Sung needs a fresh fighter to break the Cricket Pit\'s streak of very short fights.',
    steps: [
      {
        title: 'Into the Pit',
        objectives: [{ type: 'kill', typeId: 'pit_brawler', place: 'cricket_pit', count: 4, text: 'Win four fights in the Cricket Pit' }],
      },
      {
        title: 'Collect',
        objectives: [{ type: 'talk', npc: 'bookie_sung', text: 'Collect from Bookie Sung' }],
        onComplete: { speaker: 'bookie_sung', lines: [
          'I had you at nine to one against. I am a poorer man and a happier one.',
          'Iron Cricket Ma is still undefeated, mind. He is on the wall if you want him.',
        ] },
      },
    ],
    reward: { xp: 280, cash: 60, items: [{ id: 'charm_iron_cricket', count: 1 }] },
  },
  {
    id: 'sq_broth', kind: 'side', name: 'Thirty Years of Broth', zh: '三十年湯', level: 5, giver: 'auntie_seven',
    summary: 'The Visors took Auntie Seven\'s late husband\'s broth book as "insurance". She wants it back.',
    steps: [
      {
        title: 'The Den Strongbox',
        world: { enable: ['cache_broth'] },
        objectives: [{ type: 'interact', target: 'cache_broth', text: 'Search the Red Pole Den for the broth book' }],
      },
      {
        title: 'A Bowl on the House',
        objectives: [{ type: 'talk', npc: 'auntie_seven', text: 'Bring the book back to Auntie Seven' }],
        onComplete: { speaker: 'auntie_seven', lines: [
          'His writing. Look at it. Like a spider fell in the ink.',
          'You eat free here now. Not free free. Free for you.',
        ] },
      },
    ],
    reward: { xp: 280, cash: 40, items: [{ id: 'noodles_wonton', count: 5 }] },
  },
  {
    id: 'sq_lanterns', kind: 'side', name: 'Neon for the Lanterns', zh: '燈芯', level: 4, giver: 'lantern_yee',
    summary: 'Lantern-maker Yee is short of neon tubes for the market roof, and the Visors have been carrying them off.',
    steps: [
      {
        title: 'Tubes',
        objectives: [{ type: 'collect', item: 'mat_neon_tube', count: 3, text: 'Collect 3 neon tubes' }],
      },
      {
        title: 'Hang Them',
        objectives: [{ type: 'talk', npc: 'lantern_yee', text: 'Bring the tubes to Lantern-maker Yee' }],
        onComplete: { speaker: 'lantern_yee', lines: [
          'One cracked, two good. Two good is a lantern. A lantern is a street.',
          'Come back at the festival. You will see your two tubes from the stairs.',
        ] },
      },
    ],
    reward: { xp: 240, cash: 70, items: [{ id: 'tea_cloud_mist', count: 1 }] },
  },

  // ------------------------------------------------ L6 Teahouse Terraces
  {
    id: 'sq_songbird', kind: 'side', name: 'Little Jade', zh: '小翠', level: 6, giver: 'old_kwok',
    summary: 'Old Kwok\'s clockwork songbird was carried off to the Visor Roost. They like the way it sings.',
    steps: [
      {
        title: 'The Roost',
        world: { enable: ['cage_songbird'] },
        objectives: [{ type: 'interact', target: 'cage_songbird', text: 'Unhook Little Jade\'s cage at the Visor Roost' }],
      },
      {
        title: 'Home to the Garden',
        objectives: [{ type: 'talk', npc: 'old_kwok', text: 'Return Little Jade to Old Kwok' }],
        onComplete: { speaker: 'old_kwok', lines: [
          'Ah. Listen. Flat on the third note. That is her.',
          'Forty years I have walked her here every morning. The men with visors never once said good morning.',
        ] },
      },
    ],
    reward: { xp: 320, cash: 60, items: [{ id: 'charm_paper_crane', count: 1 }] },
  },
  {
    id: 'sq_plumes', kind: 'side', name: 'The Pheasant Plumes', zh: '翎子', level: 6, giver: 'madam_plum',
    summary: 'The painted-face assassins wore stolen opera helmets. Madam Plum wants the plumes back before the next show.',
    steps: [
      {
        title: 'Feathers',
        objectives: [{ type: 'collect', item: 'q_pheasant_feather', count: 4, text: 'Recover 4 pheasant plumes' }],
      },
      {
        title: 'Wardrobe',
        objectives: [{ type: 'talk', npc: 'madam_plum', text: 'Bring the plumes to Madam Plum' }],
        onComplete: { speaker: 'madam_plum', lines: [
          'Bent. Bloodied. Mine. Marvellous.',
          'You should be on stage, darling. You already know how to die in the second act and get up for the third.',
        ] },
      },
    ],
    reward: { xp: 320, cash: 80, items: [{ id: 'tea_iron_goddess', count: 2 }] },
  },
  {
    id: 'sq_ink_debts', kind: 'side', name: 'Ink Debts', zh: '墨債', level: 7, giver: 'master_yuen', requires: ['mq10_blackout'],
    summary: 'Master Yuen sold your path to the Visors. He says it was to pay off his granddaughter\'s indenture to the Golden Carp.',
    steps: [
      {
        title: 'The Paper Chest',
        world: { enable: ['cache_indenture'] },
        objectives: [{ type: 'interact', target: 'cache_indenture', text: 'Find Mei-Ling\'s indenture at the Visor Roost' }],
      },
      {
        title: 'Paper Burns',
        objectives: [{ type: 'talk', npc: 'master_yuen', text: 'Bring the indenture to Master Yuen' }],
        onComplete: { speaker: 'master_yuen', lines: [
          'You brought it to me. After what I did. You are a very bad judge of character, Courier.',
          'There. It burns like any other paper. She is free of them, at least on paper. I will carve you a seal of your own one day. An honest one.',
        ] },
      },
    ],
    reward: { xp: 350, cash: 60, items: [{ id: 'talisman_vermilion', count: 2 }] },
  },

  // ------------------------------------------------ L3 Ghost Alleys
  {
    id: 'sq_widow_kam', kind: 'side', name: 'Old Kam Goes Walking', zh: '老甘夜遊', level: 8, giver: 'widow_kam',
    summary: 'Widow Kam\'s husband has climbed out of his coffin again. She would like him put back, gently.',
    steps: [
      {
        title: 'Clear the Row',
        objectives: [{ type: 'kill', typeId: 'wired_jiangshi', place: 'coffin_row', count: 6, text: 'Clear the hoppers around the Kam drawer' }],
      },
      {
        title: 'Back to Bed',
        world: { enable: ['coffin_kam'] },
        objectives: [{ type: 'interact', target: 'coffin_kam', text: 'Settle Old Kam back in his coffin' }],
      },
      {
        title: 'Tell the Widow',
        objectives: [{ type: 'talk', npc: 'widow_kam', text: 'Tell Widow Kam he is home' }],
        onComplete: { speaker: 'widow_kam', lines: [
          'Fifty-one years married. He always did go out walking after dinner.',
          'Next blackout I will tie his ankle to the drawer handle. Thank you, child. Take some of his tea; he will not miss it.',
        ] },
      },
    ],
    reward: { xp: 400, cash: 90, items: [{ id: 'tea_puer', count: 3 }] },
  },
  {
    id: 'sq_paper_car', kind: 'side', name: 'A Car for the Dead', zh: '紙車', level: 7, giver: 'paper_choi',
    summary: 'Paper-maker Choi has an order for a paper sports car with working headlamps. The client has been dead a week and is impatient.',
    steps: [
      {
        title: 'Parts',
        objectives: [
          { type: 'collect', item: 'mat_neon_tube', count: 4, text: 'Collect 4 neon tubes for the headlamps' },
          { type: 'collect', item: 'junk_paper_tag', count: 3, text: 'Collect 3 scorched paper tags' },
        ],
      },
      {
        title: 'Delivery',
        objectives: [{ type: 'talk', npc: 'paper_choi', text: 'Bring the parts to Paper-maker Choi' }],
        onComplete: { speaker: 'paper_choi', lines: [
          'Headlamps that actually light. Nobody on this street has done that. The dead will talk.',
          'They talk anyway. But now they will talk about me.',
        ] },
      },
    ],
    reward: { xp: 360, cash: 110, items: [{ id: 'talisman_vermilion', count: 2 }] },
  },
  {
    id: 'sq_wire_spines', kind: 'side', name: 'Spare Parts', zh: '備件', level: 8, giver: 'dr_lin',
    summary: 'Dr. Lin of the Black Lotus Clinic wants jiangshi wire spines. She will not say what for. She says "research".',
    steps: [
      {
        title: 'Harvest',
        objectives: [{ type: 'collect', item: 'q_wire_spine', count: 2, text: 'Pull 2 wire spines from jiangshi' }],
      },
      {
        title: 'Research',
        objectives: [{ type: 'talk', npc: 'dr_lin', text: 'Deliver the spines to Dr. Lin' }],
        onComplete: { speaker: 'dr_lin', lines: [
          'Still twitching. Perfect.',
          'Sit down. No, not there, that chair bites. This will not hurt. It will hurt.',
        ] },
      },
    ],
    reward: { xp: 400, cash: 80, items: [{ id: 'charm_black_lotus', count: 1 }] },
  },

  // ------------------------------------------------ L7 Rail City
  {
    id: 'sq_fare_dodgers', kind: 'side', name: 'Fare Dodgers', zh: '逃票', level: 8, giver: 'conductor_pang',
    summary: 'The Iron Rail cutters have never paid a fare. Conductor Pang would like them to pay in some other way.',
    steps: [
      {
        title: 'Tickets, Please',
        objectives: [
          { type: 'traverse', kind: 'monorail', count: 1, text: 'Ride the loop' },
          { type: 'kill', typeId: 'iron_rail_cutter', cityLevel: 7, count: 8, text: 'Inspect 8 Iron Rail cutters' },
        ],
      },
      {
        title: 'Report',
        objectives: [{ type: 'talk', npc: 'conductor_pang', text: 'Report to Conductor Pang' }],
        onComplete: { speaker: 'conductor_pang', lines: [
          'Eight fines issued. I will write them up. Nobody will pay them. It is the principle.',
          'My grandfather punched the first token on this line. He would have liked you. He liked anybody who hit the Iron Rail.',
        ] },
      },
    ],
    reward: { xp: 400, cash: 100, items: [{ id: 'dit_da_jow', count: 3 }] },
  },
  {
    id: 'sq_signal_jam', kind: 'side', name: 'Red Over Red', zh: '雙紅燈', level: 9, giver: 'signalman_yau',
    summary: 'Signal drones are jamming the tower board. Two trains have already met in the Needle Tower. Gently.',
    steps: [
      {
        title: 'Swat the Drones',
        objectives: [{ type: 'kill', typeId: 'signal_drone', cityLevel: 7, count: 6, text: 'Swat 6 signal drones' }],
      },
      {
        title: 'Clear the Board',
        world: { enable: ['terminal_signal'] },
        objectives: [{ type: 'interact', target: 'terminal_signal', text: 'Clear the jammed signal board' }],
        onComplete: { speaker: 'signalman_yau', lines: [
          'Green over green. Do you know how long it has been since I saw green over green?',
          'Twelve minutes. But it felt longer.',
        ] },
      },
    ],
    reward: { xp: 450, cash: 110, items: [{ id: 'tonic_ginseng', count: 2 }] },
  },
  {
    id: 'sq_rail_rat', kind: 'side', name: 'Rail Rat', zh: '軌鼠', level: 7, giver: 'spanner',
    summary: 'Spanner says nobody is a real Rail Rat until they have ridden the whole loop three times and touched the Needle.',
    steps: [
      {
        title: 'The Loop',
        objectives: [
          { type: 'traverse', kind: 'monorail', count: 3, text: 'Ride the monorail three times' },
          { type: 'reach', place: 'needle_tower', text: 'Touch the Needle Tower' },
        ],
      },
      {
        title: 'Initiation',
        objectives: [{ type: 'talk', npc: 'spanner', text: 'Report to Spanner at Northern Cross' }],
        onComplete: { speaker: 'spanner', lines: [
          'Three times? Really three? You did not skip one? ...Okay. Okay okay okay.',
          'Here. I cut it myself. You are a Rail Rat now. There is no leaving. That is the main rule.',
        ] },
      },
    ],
    reward: { xp: 300, cash: 30, items: [{ id: 'charm_rail_rat', count: 1 }] },
  },

  // ------------------------------------------------ L2 Rust Foundry
  {
    id: 'sq_pressure', kind: 'side', name: 'Pressure', zh: '壓力', level: 11, giver: 'engineer_ma',
    summary: 'Three pressure valves in the Pump Hall have to be turned by hand. The welders keep turning them back.',
    steps: [
      {
        title: 'Clear the Hall',
        objectives: [{ type: 'kill', typeId: 'rust_welder', place: 'pump_hall', count: 4, text: 'Drive the welders out of the Pump Hall' }],
      },
      {
        title: 'Three Valves',
        world: { enable: ['valve_1', 'valve_2', 'valve_3'] },
        objectives: [
          { type: 'interact', target: 'valve_1', text: 'Turn the floor valve' },
          { type: 'interact', target: 'valve_2', text: 'Turn the gantry valve' },
          { type: 'interact', target: 'valve_3', text: 'Turn the outflow valve' },
        ],
        onComplete: { speaker: 'engineer_ma', lines: [
          'Hear that? No? Good. Silence is the sound of a pump that is not about to explode.',
        ] },
      },
    ],
    reward: { xp: 530, cash: 130, items: [{ id: 'mat_jade_chip', count: 2 }] },
  },
  {
    id: 'sq_magpie', kind: 'side', name: 'Shiny Things', zh: '亮晶晶', level: 10, giver: 'magpie',
    summary: 'Magpie trades in slag glass. Level 8 calls it art and pays accordingly.',
    steps: [
      {
        title: 'Glass',
        objectives: [
          { type: 'kill', typeId: 'smelter_drone', cityLevel: 2, count: 4, text: 'Knock down 4 smelter drones' },
          { type: 'collect', item: 'junk_slag_glass', count: 5, text: 'Gather 5 pieces of slag glass' },
        ],
      },
      {
        title: 'Trade',
        objectives: [{ type: 'talk', npc: 'magpie', text: 'Trade with Magpie' }],
        onComplete: { speaker: 'magpie', lines: [
          'Oh, that one has a bubble in it. They will pay double for the bubble.',
          'Your cut. Do not count it in front of me, it makes me sad.',
        ] },
      },
    ],
    reward: { xp: 490, cash: 160, items: [{ id: 'mat_neon_tube', count: 4 }] },
  },
  {
    id: 'sq_furnace_god', kind: 'side', name: 'Ash for the Furnace God', zh: '爐神香灰', level: 11, giver: 'stoker_lo',
    summary: 'The furnace enforcers have been shaking down the stokers. Stoker Lo wants them gone and the Furnace God properly thanked.',
    steps: [
      {
        title: 'Enforcers',
        objectives: [{ type: 'kill', typeId: 'furnace_enforcer', cityLevel: 2, count: 5, text: 'Break 5 furnace enforcers' }],
      },
      {
        title: 'Offering',
        objectives: [
          { type: 'interact', target: 'shrine_furnace', text: 'Offer ash at the Furnace God\'s shrine' },
          { type: 'talk', npc: 'stoker_lo', text: 'Tell Stoker Lo it is done' },
        ],
        onComplete: { speaker: 'stoker_lo', lines: [
          'My father worked the ash shift. Left his tally on the board one morning and never picked it up.',
          'If you find it, keep it. Somebody should be carrying it.',
        ] },
      },
    ],
    reward: { xp: 530, cash: 120, items: [{ id: 'tonic_ginseng', count: 3 }] },
  },

  // ------------------------------------------------ L8 Cloud Pavilions
  {
    id: 'sq_starchart', kind: 'side', name: 'The Armillary', zh: '渾儀', level: 11, giver: 'astronomer_hui',
    summary: 'Crane drones roost in the Star Observatory and have knocked the armillary sphere out of true.',
    steps: [
      {
        title: 'Clear the Dome',
        objectives: [{ type: 'kill', typeId: 'crane_drone', place: 'observatory', count: 5, text: 'Clear the crane drones from the observatory' }],
      },
      {
        title: 'Align',
        world: { enable: ['terminal_armillary'] },
        objectives: [{ type: 'interact', target: 'terminal_armillary', text: 'Re-align the armillary sphere' }],
        onComplete: { speaker: 'astronomer_hui', lines: [
          'The Yellow Dragon sits over the Throat again. As it should.',
          'There is no sky up there, of course. Only the screen. But the screen remembers where the stars were.',
        ] },
      },
    ],
    reward: { xp: 530, cash: 140, items: [{ id: 'tea_iron_goddess', count: 2 }] },
  },
  {
    id: 'sq_koi', kind: 'side', name: 'Glass Koi', zh: '琉璃錦鯉', level: 10, giver: 'gardener_mok',
    summary: 'The crane drones have been scooping koi out of the Jade Garden pond and sealing them in glass. Gardener Mok wants them back.',
    steps: [
      {
        title: 'Catch',
        objectives: [{ type: 'collect', item: 'q_koi', count: 3, text: 'Recover 3 glass-bubbled koi' }],
      },
      {
        title: 'Release',
        objectives: [{ type: 'talk', npc: 'gardener_mok', text: 'Bring the koi to Gardener Mok' }],
        onComplete: { speaker: 'gardener_mok', lines: [
          'This one is Prosperity. That one is Longevity. That one is Gary.',
          'Do not ask about Gary.',
        ] },
      },
    ],
    reward: { xp: 490, cash: 130, items: [{ id: 'tea_puer', count: 2 }] },
  },
  {
    id: 'sq_hairpin', kind: 'side', name: 'Thursday Cards', zh: '週四牌局', level: 12, giver: 'lady_bai',
    summary: 'Lady Bai lost her jade hairpin at cards to Captain Bai of the porcelain guard. She is certain he does not play cards.',
    steps: [
      {
        title: 'The Footlocker',
        world: { enable: ['cache_hairpin'] },
        objectives: [
          { type: 'kill', typeId: 'glaze_lancer', place: 'barracks', count: 4, text: 'Get past the glaze lancers' },
          { type: 'interact', target: 'cache_hairpin', text: 'Search the captain\'s footlocker' },
        ],
      },
      {
        title: 'Return the Pin',
        objectives: [{ type: 'talk', npc: 'lady_bai', text: 'Return the hairpin to Lady Bai' }],
        onComplete: { speaker: 'lady_bai', lines: [
          'My grandmother\'s. She won it from an emperor\'s concubine. At cards.',
          'We are a family of honest cheats. Keep the change.',
        ] },
      },
    ],
    reward: { xp: 575, cash: 200, items: [{ id: 'charm_porcelain_heart', count: 1 }] },
  },

  // ------------------------------------------------ L1 The Sump
  {
    id: 'sq_ferry_toll', kind: 'side', name: 'The Ferryman\'s Toll', zh: '渡資', level: 13, giver: 'ferryman',
    summary: 'The drowned around the stilt village have stopped paying their fare. The ferryman takes it personally.',
    steps: [
      {
        title: 'Collect the Fare',
        objectives: [{ type: 'kill', archetype: 'drowned', place: 'shanty', count: 8, text: 'Collect the fare from 8 drowned' }],
      },
      {
        title: 'Paid in Full',
        objectives: [{ type: 'talk', npc: 'ferryman', text: 'Report to the ferryman' }],
        onComplete: { speaker: 'ferryman', lines: [
          'Everybody crosses. Everybody pays. Even me, one day.',
          'Here. Your share of the shoes.',
        ] },
      },
    ],
    reward: { xp: 620, cash: 170, items: [{ id: 'congee_century', count: 4 }] },
  },
  {
    id: 'sq_rain_widow', kind: 'side', name: 'The Rain Widow', zh: '雨寡婦', level: 15, giver: 'grandmother_sha', minLevel: 14,
    summary: 'Grandmother Sha\'s daughter drowned at the shrine under the Rain Well. Something wearing her face still stands in the rain.',
    steps: [
      {
        title: 'Under the Rain Well',
        world: { banner: '雨寡婦 · The Rain Widow', spawn: [{ typeId: 'rain_widow', place: 'drowned_shrine', count: 1, level: 15, elite: true }] },
        objectives: [
          { type: 'reach', place: 'drowned_shrine', text: 'Go to the Drowned Shrine' },
          { type: 'kill', typeId: 'rain_widow', count: 1, text: 'Lay the Rain Widow to rest' },
        ],
      },
      {
        title: 'Tell Her Mother',
        objectives: [{ type: 'talk', npc: 'grandmother_sha', text: 'Tell Grandmother Sha' }],
        onComplete: { speaker: 'grandmother_sha', lines: [
          'Did she say anything? ...No. No, she would not. She never did, at the end either.',
          'Thank you. Go away now, for a little while. Come back and buy congee next week.',
        ] },
      },
    ],
    reward: { xp: 700, cash: 220, items: [{ id: 'charm_typhoon_bell', count: 1 }] },
  },
  {
    id: 'sq_pearls', kind: 'side', name: 'Black Pearls', zh: '黑珍珠', level: 14, giver: 'fisher_lau',
    summary: 'Fisher Lau\'s nets come up empty since the drowned moved in. The pearls grow on them now.',
    steps: [
      {
        title: 'Pearling',
        objectives: [{ type: 'collect', item: 'junk_sump_pearl', count: 5, text: 'Collect 5 sump pearls' }],
      },
      {
        title: 'Sell',
        objectives: [{ type: 'talk', npc: 'fisher_lau', text: 'Sell the pearls through Fisher Lau' }],
        onComplete: { speaker: 'fisher_lau', lines: [
          'The Golden Carp buys these for its soup. I do not ask. I recommend you do not order the soup.',
        ] },
      },
    ],
    reward: { xp: 660, cash: 260, items: [{ id: 'mat_jade_chip', count: 3 }] },
  },

  // ------------------------------------------------ L9 The Crown
  {
    id: 'sq_bells', kind: 'side', name: 'Three Bells', zh: '三鐘', level: 17, giver: 'hermit_lei',
    summary: 'The hermit asks you to ring the three storm bells of the crown, so the storm knows somebody still lives up here.',
    steps: [
      {
        title: 'Ring Them',
        world: { enable: ['bell_antenna', 'bell_temple', 'bell_typhoon'] },
        objectives: [
          { type: 'interact', target: 'bell_antenna', text: 'Ring the bell in the Antenna Forest' },
          { type: 'interact', target: 'bell_temple', text: 'Ring the bell at the Storm Temple' },
          { type: 'interact', target: 'bell_typhoon', text: 'Ring the bell at the Typhoon Wall' },
        ],
      },
      {
        title: 'Listen',
        objectives: [{ type: 'talk', npc: 'hermit_lei', text: 'Return to the hermit' }],
        onComplete: { speaker: 'hermit_lei', lines: [
          'Hear how the wind changed? It is listening now.',
          'The Abbot stopped ringing them years ago. That is when I knew.',
        ] },
      },
    ],
    reward: { xp: 790, cash: 300, items: [{ id: 'pill_dragon_vein', count: 2 }] },
  },
  {
    id: 'sq_lineman', kind: 'side', name: 'Last Mile', zh: '最後一里', level: 17, giver: 'lineman_chow',
    summary: 'Crown hornets have nested in the relay masts. Lineman Chow needs the relay reset before the whole crown goes deaf.',
    steps: [
      {
        title: 'Hornets',
        objectives: [{ type: 'kill', typeId: 'crown_hornet', cityLevel: 9, count: 8, text: 'Swat 8 crown hornets' }],
      },
      {
        title: 'Reset',
        world: { enable: ['terminal_mast'] },
        objectives: [{ type: 'interact', target: 'terminal_mast', text: 'Reset the relay mast' }],
        onComplete: { speaker: 'lineman_chow', lines: [
          'Signal. Five bars. On the crown. In a storm.',
          'I am going to call my mother. She will not answer. She never answers. But she will see it ring.',
        ] },
      },
    ],
    reward: { xp: 790, cash: 300, items: [{ id: 'tonic_ginseng', count: 3 }] },
  },
  {
    id: 'sq_last_kite', kind: 'side', name: 'The Last Kite', zh: '末鳶', level: 18, giver: 'kite_siu',
    summary: 'Kite-maker Siu builds one kite a year to let go into the typhoon, for the dead. This year the elders will not let her near the wall.',
    steps: [
      {
        title: 'Clear the Wall',
        objectives: [{ type: 'kill', typeId: 'struck_elder', cityLevel: 9, count: 3, text: 'Drive off 3 lightning-struck elders' }],
      },
      {
        title: 'Let It Go',
        world: { enable: ['cache_kite'] },
        objectives: [
          { type: 'reach', place: 'typhoon_vista', text: 'Carry the kite to the Typhoon Wall' },
          { type: 'interact', target: 'cache_kite', text: 'Let the last kite go' },
        ],
      },
      {
        title: 'Watch',
        objectives: [{ type: 'talk', npc: 'kite_siu', text: 'Watch it go with Siu' }],
        onComplete: { speaker: 'kite_siu', lines: [
          'There. Into the eye.',
          'My brother flew the first one. He was better at kites than at living. Most people are better at something than at living.',
        ] },
      },
    ],
    reward: { xp: 825, cash: 320, items: [{ id: 'mat_dragon_scale', count: 1 }] },
  },
];

// ====================================================================================== BOUNTIES

const BOUNTIES: QuestDef[] = [
  {
    id: 'b_rat_tails', kind: 'bounty', name: 'Bounty: Rat Tails', zh: '懸賞：鼠尾', level: 2,
    summary: 'Ward council pays per Rat Gang tough. Proof required. Do not bring actual tails.',
    steps: [{ title: 'Rat Tails', objectives: [{ type: 'kill', typeId: 'rat_tough', count: 8, text: 'Defeat 8 Rat Gang toughs' }] }],
    reward: { xp: 180, cash: 40 },
  },
  {
    id: 'b_foreman_nine', kind: 'bounty', name: 'Bounty: Foreman Unit 9', zh: '懸賞：九號工頭機', level: 3,
    summary: 'The sweeper foreman has declared the yard a sovereign state. Sanitation Bureau disagrees.',
    steps: [{ title: 'Decommission', objectives: [{ type: 'kill', typeId: 'sweeper_foreman', count: 1, text: 'Decommission Foreman Unit 9' }] }],
    reward: { xp: 250, cash: 80, items: [{ id: 'mat_scrap', count: 5 }] },
  },
  {
    id: 'b_visor_cull', kind: 'bounty', name: 'Bounty: Visor Blades', zh: '懸賞：霓虹刀手', level: 5, minLevel: 4,
    summary: 'Market Traders\' Association pays for every Neon Visor blade who stops collecting protection.',
    steps: [{ title: 'Visor Blades', objectives: [{ type: 'kill', archetype: 'triad_blade', cityLevel: 4, count: 10, text: 'Defeat 10 triad blades in the Lantern Market' }] }],
    reward: { xp: 400, cash: 120, items: [{ id: 'mat_neon_tube', count: 2 }] },
  },
  {
    id: 'b_iron_cricket', kind: 'bounty', name: 'Bounty: Iron Cricket Ma', zh: '懸賞：鐵蟋蟀馬', level: 6, minLevel: 5,
    summary: 'Undefeated since Tuesday. Bookie Sung would like a Wednesday.',
    steps: [{ title: 'Iron Cricket', objectives: [{ type: 'kill', typeId: 'pit_champion', count: 1, text: 'Defeat Iron Cricket Ma in the Pit' }] }],
    reward: { xp: 420, cash: 150, items: [{ id: 'charm_iron_cricket', count: 1 }] },
  },
  {
    id: 'b_neon_hawk', kind: 'bounty', name: 'Bounty: Neon Hawk Lok', zh: '懸賞：霓虹鷹樂', level: 6, minLevel: 5,
    summary: 'Sniper on the Visor Roost. Has shot four songbirds and a magistrate\'s hat.',
    steps: [{ title: 'Neon Hawk', objectives: [{ type: 'kill', typeId: 'roost_hawk', count: 1, text: 'Ground Neon Hawk Lok' }] }],
    reward: { xp: 420, cash: 150, items: [{ id: 'tonic_ginseng', count: 2 }] },
  },
  {
    id: 'b_jiangshi_cull', kind: 'bounty', name: 'Bounty: Hoppers', zh: '懸賞：跳屍', level: 8, minLevel: 7,
    summary: 'Coffin Row Residents\' Committee pays by the head. Heads, as usual, optional.',
    steps: [{ title: 'Hoppers', objectives: [{ type: 'kill', archetype: 'jiangshi', cityLevel: 3, count: 12, text: 'Put down 12 jiangshi in the Ghost Alleys' }] }],
    reward: { xp: 560, cash: 180, items: [{ id: 'talisman_vermilion', count: 2 }] },
  },
  {
    id: 'b_coffin_matron', kind: 'bounty', name: 'Bounty: The Matron', zh: '懸賞：棺材巷婆', level: 8, minLevel: 7,
    summary: 'She collects rent on Coffin Row. From the tenants who are still breathing.',
    steps: [{ title: 'The Matron', objectives: [{ type: 'kill', typeId: 'coffin_matron', count: 1, text: 'Lay the Matron of Coffin Row to rest' }] }],
    reward: { xp: 600, cash: 220, items: [{ id: 'mat_neon_tube', count: 4 }] },
  },
  {
    id: 'b_chop_shop', kind: 'bounty', name: 'Bounty: Chop-Shop Chan', zh: '懸賞：拆車陳', level: 9, minLevel: 8,
    summary: 'Rail Authority wants back the three monorail cars Chan has turned into furniture.',
    steps: [{ title: 'Chop-Shop', objectives: [{ type: 'kill', typeId: 'chop_shop_chan', count: 1, text: 'Take down Chop-Shop Chan at the depot' }] }],
    reward: { xp: 650, cash: 250, items: [{ id: 'dit_da_jow', count: 3 }] },
  },
  {
    id: 'b_porcelain_cull', kind: 'bounty', name: 'Bounty: Broken Porcelain', zh: '懸賞：碎瓷', level: 11, minLevel: 10,
    summary: 'The Pavilions Residents\' Council will pay for the guard it paid for, once the guard is in pieces.',
    steps: [{ title: 'Porcelain', objectives: [{ type: 'kill', typeId: 'porcelain_guard', count: 10, text: 'Shatter 10 porcelain guards' }] }],
    reward: { xp: 760, cash: 300, items: [{ id: 'mat_jade_chip', count: 2 }] },
  },
  {
    id: 'b_slag_king', kind: 'bounty', name: 'Bounty: The Slag King', zh: '懸賞：渣王', level: 12, minLevel: 11,
    summary: 'A welder-mech that crowned itself in the Slag Pit. Foundry Guild wants it scrapped and the crown melted.',
    steps: [{ title: 'Slag King', objectives: [{ type: 'kill', typeId: 'slag_king', count: 1, text: 'Dethrone the Slag King' }] }],
    reward: { xp: 820, cash: 360, items: [{ id: 'mat_jade_chip', count: 4 }] },
  },
  {
    id: 'b_drowned_cull', kind: 'bounty', name: 'Bounty: Black Water', zh: '懸賞：黑水', level: 14, minLevel: 13,
    summary: 'The stilt village pays in pearls for every drowned that stops climbing its ladders.',
    steps: [{ title: 'Black Water', objectives: [{ type: 'kill', archetype: 'drowned', cityLevel: 1, count: 12, text: 'Send 12 drowned back under' }] }],
    reward: { xp: 950, cash: 380, items: [{ id: 'junk_sump_pearl', count: 4 }] },
  },
  {
    id: 'b_carp_staff', kind: 'bounty', name: 'Bounty: Carp Bouncers', zh: '懸賞：金鯉保鏢', level: 15, minLevel: 14,
    summary: 'Anonymous donor. The note smells of fish heads. Pays for every Golden Carp bouncer on the gangway.',
    steps: [{ title: 'Bouncers', objectives: [{ type: 'kill', typeId: 'carp_bouncer', count: 8, text: 'Throw 8 Golden Carp bouncers in the water' }] }],
    reward: { xp: 1000, cash: 420, items: [{ id: 'wine_snake', count: 2 }] },
  },
  {
    id: 'b_hornets', kind: 'bounty', name: 'Bounty: Crown Hornets', zh: '懸賞：冠蜂', level: 17, minLevel: 16,
    summary: 'Crown Relay Authority. Pays per hornet. Does not pay for masts you break swatting them.',
    steps: [{ title: 'Hornets', objectives: [{ type: 'kill', typeId: 'crown_hornet', count: 10, text: 'Swat 10 crown hornets' }] }],
    reward: { xp: 1100, cash: 450, items: [{ id: 'mat_dragon_scale', count: 1 }] },
  },
  {
    id: 'b_thunder_prior', kind: 'bounty', name: 'Bounty: Thunder Prior Hong', zh: '懸賞：雷院主洪', level: 18, minLevel: 17,
    summary: 'The prior of the Storm Temple took the Abbot\'s side. The hermit would rather not do this himself.',
    steps: [{ title: 'The Prior', objectives: [{ type: 'kill', typeId: 'thunder_prior', count: 1, text: 'Defeat Thunder Prior Hong' }] }],
    reward: { xp: 1250, cash: 520, items: [{ id: 'mat_dragon_scale', count: 2 }] },
  },
  // ---- endgame (level 20)
  {
    id: 'b_iron_kite', kind: 'bounty', name: 'Bounty: The Iron Kite', zh: '懸賞：鐵鳶', level: 20, minLevel: 20, requires: ['mq22_nine_coils'],
    summary: 'A war-kite of the old crown defence, strung to the storm. It has started taking people off the Typhoon Wall.',
    steps: [{ title: 'Iron Kite', objectives: [{ type: 'kill', typeId: 'iron_kite', count: 1, text: 'Cut down the Iron Kite at the Typhoon Wall' }] }],
    reward: { xp: 2400, cash: 1200, items: [{ id: 'mat_dragon_scale', count: 4 }] },
  },
  {
    id: 'b_hollow_emperor', kind: 'bounty', name: 'Bounty: The Hollow Emperor', zh: '懸賞：空帝', level: 20, minLevel: 20, requires: ['mq22_nine_coils'],
    summary: 'A jiangshi in imperial robes, wired into every mast of the Antenna Forest. It speaks on all channels at once.',
    steps: [{ title: 'Hollow Emperor', objectives: [{ type: 'kill', typeId: 'hollow_emperor', count: 1, text: 'Depose the Hollow Emperor' }] }],
    reward: { xp: 2400, cash: 1200, items: [{ id: 'mat_dragon_scale', count: 4 }] },
  },
  {
    id: 'b_coil_wardens', kind: 'bounty', name: 'Bounty: Coil Wardens', zh: '懸賞：盤龍衛', level: 20, minLevel: 20, requires: ['mq22_nine_coils'],
    summary: 'The Abbot\'s last guard still walks the crown, keeping a fused god nobody needs any more.',
    steps: [{ title: 'Wardens', objectives: [{ type: 'kill', typeId: 'coil_warden', cityLevel: 9, count: 15, text: 'Break 15 Coil Wardens on the Crown' }] }],
    reward: { xp: 2200, cash: 1000, items: [{ id: 'pill_dragon_vein', count: 3 }] },
  },
];

export const QUESTS: QuestDef[] = [...MAIN, ...SIDE, ...BOUNTIES];
