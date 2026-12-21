import type { GameSave } from '../game/state';

// Each pair belongs to one landing. Their voices, work and turns on the
// street stay the same. Only the conversation on the next visit changes.
// Keep the spoken text, performance direction and English caption together.
export const NEIGHBOURS = {
  square: {
    voices:['shop','granny'],
    yard: {
      before:[
        ['quietly counting','樓上只有三台縫紉機，我怎麼聽見四台在響？','Three sewing machines upstairs. Why do I hear four?'],
        ['pleased with herself','第四台是我的，手搖的。','The fourth is mine. Hand crank.'],
      ],
      cable:[
        ['amused disbelief','樓上還沒電，樓下飯都煮好了。','Still dark upstairs. The rice downstairs is done.'],
        ['a practical invitation','端兩碗上來，我這兒有蠟燭。','Bring up two bowls. I’ve got candles.'],
      ],
      crew:[
        ['raises her voice above the clatter','來電了！樓上那三台機器又開始轉了！','Power’s back! All three machines upstairs are running again!'],
        ['dry as ever','那我這台能歇會兒了。','Then mine can have a rest.'],
      ],
      failed:[
        ['calling up the stair','婆婆，這麼黑，能看清楚手裡的針嗎？','Can you see that needle in the dark?'],
        ['matter of fact','看不見。你幫我穿上，天亮再做。','No. Thread it for me. I’ll sew at dawn.'],
      ],
    },
  },
  station: {
    voices:['porter','skewer'],
    yard:{
      before:[
        ['carrying something awkward','你往裡挪挪，別讓門夾了。','Move in a bit. Mind the doors.'],
        ['mildly offended','我進來了，是你那箱子還在外頭。','I’m in. It’s your crate that’s still outside.'],
      ],
      rescued:[
        ['still catching his breath','剛才差一點就把她拖走了。','It nearly dragged her along the platform.'],
        ['impressed','拉那紅把手的，手真快。','Whoever pulled that red handle was quick.'],
      ],
      missed:[
        ['worried','人還在車上！下一站有人接嗎？','She’s still on board! Someone meeting her?'],
        ['speaking into the noise of a departing train','打過電話了。廣場那邊等著呢。','I called ahead. They’re waiting at the Square.'],
      ],
      checked:[
        ['relieved but embarrassed','她說沒事，還問我箱子到了沒。','She’s fine. She asked about my crate.'],
        ['laughing under his breath','箱子早到了，你還在這兒呢。','Crate got there ages ago. You’re still here.'],
      ],
    },
  },
  market:{
    voices:['granny','bun'],
    yard:{
      before:[
        ['looking into a tank','那條小的，怎麼老跟著我？','Why does that little one keep following me?'],
        ['gently teasing','您手裡拿著半個包子呢。','You’ve got half a bun in your hand.'],
      ],
      valves:[
        ['calling someone over','你看，泡泡一冒，小的就出來了。','Look. Bubbles came back and out she swam.'],
        ['mock scolding','兩邊的水都通了，你可別再碰了！','Water’s flowing both ways. Leave them alone now!'],
      ],
      crew:[
        ['wryly','平時叫他們吃飯都跑不了這麼快。','They never run that fast when I call them to eat.'],
        ['laughing','修好了！給他們一人留兩個。','Pump’s fixed! Save them two buns each.'],
      ],
      missed:[
        ['hushed','這幾條先放我湯碗裡。','These few can stay in my soup bowl.'],
        ['reassuring her','等我一下，我去樓上拿個水桶。','Hold on. I’ll fetch a bucket from upstairs.'],
      ],
    },
  },
  steps:{
    voices:['tiles','shop'],
    yard:{
      before:[
        ['a little out of breath','剛才數到第幾級了？','Which step was I up to?'],
        ['trying not to laugh','你每次停下來，都要從頭再數一遍。','You start over every time you stop for breath.'],
      ],
      bucket:[
        ['complaining fondly','兩頭的火都滅了，我鞋裡還全是水。','Both fires are out. My shoes are full of water.'],
        ['teasing','下次接好水桶，小心你的鞋！','Catch the bucket next time. Mind your shoes!'],
      ],
      glide:[
        ['astonished','一把傘，真把人從那兒接下來了。','One umbrella. Got her down from all the way up there.'],
        ['freshly decided','我那把不賣了。','I’m keeping mine.'],
      ],
      missed:[
        ['sighing','這一段燒斷了，得繞多遠啊？','The stair burned through. How far round is it?'],
        ['kindly offering an arm','我陪您一起走吧，這次我來數台階。','I’ll walk with you. My turn to count.'],
      ],
    },
  },
  ward:{
    voices:['shop','porter'],
    yard:{
      before:[
        ['quietly anxious','等會兒鈴聲一響，你就過來，好嗎？','If the bell rings, come straight over. Please?'],
        ['confident','我把手搖柄帶著呢。','I’ve got the crank with me.'],
      ],
      theatre:[
        ['relief','手術室的燈亮起來了。你的手還疼嗎？','The theatre lights are back. How’s your hand?'],
        ['weary but satisfied','搖了整整三層。你說呢？','Cranked the lift three floors. What do you think?'],
      ],
      lift:[
        ['speaking softly outside the ward','剛才那個病人，你們送到樓上了嗎？','Did you get that patient upstairs?'],
        ['very quietly','到了。把這盞燈也送進去。','It did. Take this lamp in too.'],
      ],
      missed:[
        ['under her breath','現在連鈴聲都聽不到了。','Even the bell’s gone quiet.'],
        ['calling up the stair','聽得見就敲兩下！','Knock twice if you can hear me!'],
      ],
    },
  },
  vein:{
    voices:['porter','tiles'],
    yard:{
      before:[
        ['listening to the pipe','又響了。你聽見沒？','There it goes again. Hear that?'],
        ['very practised','聽見了。把茶杯挪開。','I hear it. Move the teacups.'],
      ],
      saved:[
        ['satisfied','壓力降了。這下能喝口茶了。','Pressure’s down. We can have that tea now.'],
        ['rueful pause','水涼了。','Water’s cold.'],
      ],
      missed:[
        ['inspecting the damage','你那套杯子，還剩幾個？','How many cups have you got left?'],
        ['with a chuckle','兩個。正好。','Two. Just enough.'],
      ],
    },
  },
} as const;

export type Landing = keyof typeof NEIGHBOURS;
export type LocalEvents = Pick<GameSave, 'blackout' | 'station' | 'fishPump' | 'stepsFire' | 'battery' | 'surge'>;

/** A failed attempt survives a reload. The passenger’s follow-up supersedes her missed stop. */
export function remembered(events: LocalEvents, landing: Landing): string {
  switch (landing) {
    case 'square': return events.blackout?.last === 'abandoned' ? 'failed' : events.blackout?.last ?? 'before';
    case 'station': return events.station?.lastJam ?? 'before';
    case 'market': return events.fishPump?.last ?? 'before';
    case 'steps': return events.stepsFire?.last ?? 'before';
    case 'ward': return events.battery?.last ?? 'before';
    case 'vein': return events.surge?.last ?? 'before';
  }
}
