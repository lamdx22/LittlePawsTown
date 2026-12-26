// The script. Grandpa left the valley three autumns ago, and with him went the Harvest Fair. Chapter by chapter the stall
// opens again, one neighbour after the other brings out a piece of the fair, and at the fair he comes home to it.
// Then half of the fair stays for breakfast, the farm and the house grow with everybody who drops in, and his sister, who has too many chairs, finds out what they are for.
import type { NpcId } from '../../town/people';

export type Speaker = NpcId | 'grandpa' | 'marigold';
export type Said = [Speaker, string];
export interface Scene {
  id: string;
  /** starts once this was counted so often since the chapter began; without it, as the chapter begins */
  when?: [stat: string, n: number];
  lines: Said[];
}
export interface Part {
  scenes: Scene[];
  /** the last word, on the page at the end of the chapter */
  end: Said;
  /** what Jasper puts in the mailbox during the chapter, and the coins under the seal */
  letter: { title: string; text: string[]; coins: number; /** Grandpa when left out */ by?: 'marigold' };
  /** told differently to whoever has this trade (town/role.ts); scenes with the same id take each other's place */
  as?: Record<string, Partial<Pick<Part, 'scenes' | 'end'>>>;
}

/** One part for every chapter in modules/chapters/data.ts, in the same order. */
export const STORY: Part[] = [
  {
    scenes: [
      { id: 'hello', lines: [
        ['raccoon', 'So, all of this is yours now: your Grandpa\'s house, and the farm behind Daisy Green. It has been asleep since he moved to the sea, three autumns ago.'],
        ['bunny', 'He left a tin of carrot seeds with a note on it: "For when the little one comes." That is you!'],
        ['bunny', 'I will show you the first steps, or my name is not Mochi. Take your time, nobody here is in a hurry.'],
      ] },
      { id: 'carrot', when: ['harvest', 1], lines: [['bunny', 'A carrot! The first one from this farm in three years. Smell it before you sell it.']] },
      { id: 'coin', when: ['sold', 1], lines: [['bear', 'Was that a coin on Grandpa\'s old counter? I know that sound. I had missed it.']] },
    ],
    end: ['bear', 'The old stall is open again. By supper the whole valley will know.'],
    letter: {
      title: 'The first letter', coins: 15,
      text: ['If you are reading this, Jasper has found the right mailbox at last. The farm is yours now. I live by the sea with my sister, where the wind does all the sweeping.', 'My paws grew too sore for the spade, but not for the pen. So I will write.', 'Water first, worry later.', 'P.S. Look under the seal. There is always a coin under the seal.'],
    },
    as: {
      tea: {
        scenes: [
          { id: 'hello', lines: [
            ['raccoon', 'So, this is your Grandpa\'s place: a house, a farm, and a stall by the square. It has all been asleep since he moved to the sea, three autumns ago.'],
            ['sheep', 'All but my tea stand! I am Clover. Your Grandpa used to help me out on busy days. I kept his apron, and it is your size.'],
            ['sheep', 'Come by as soon as you have found your feet, dear. The kettle is on, and nobody here is in a hurry.'],
          ] },
          { id: 'cup', when: ['served_tea', 3], lines: [['sheep', 'Three cups, three smiles, and only one puddle. I have seen worse first days. My own, for example.']] },
          { id: 'carrot', when: ['harvest', 1], lines: [['bunny', 'Look at that! The first one from this farm in three years. Smell it before you do anything else.']] },
          { id: 'coin', when: ['sold', 1], lines: [['bear', 'Was that a coin on Grandpa\'s old counter? I know that sound. I had missed it.']] },
        ],
        end: ['sheep', 'Two aprons, and nobody on the hook. All day long people asked me whose paws those are.'],
      },
      baker: {
        scenes: [
          { id: 'hello', lines: [
            ['raccoon', 'So, this is your Grandpa\'s place: a house, a farm, and a stall by the square. It has all been asleep since he moved to the sea, three autumns ago.'],
            ['pig', 'I am Truffle, and this is flour, not snow. Your Grandpa used to lick all my spoons. I hear that it runs in the family.'],
            ['pig', 'My cake table is beside the kitchen, across the square. Somebody always has something to celebrate. Come over, and roll up your sleeves!'],
          ] },
          { id: 'cakes', when: ['served_cake', 2], lines: [['pig', 'Two cakes, and not one of them on the floor! That is better than my own first day. Do not ask me about my own first day.']] },
          { id: 'oven', when: ['cooked', 1], lines: [['bunny', 'Carrots in a cake? I have eaten carrots all my life, and nobody ever told me about cake!']] },
          { id: 'carrot', when: ['harvest', 1], lines: [['bunny', 'A carrot! The first one from this farm in three years. Smell it before you bake it.']] },
          { id: 'coin', when: ['sold', 1], lines: [['bear', 'Was that a coin on Grandpa\'s old counter? I know that sound. I had missed it.']] },
        ],
        end: ['pig', 'Three years I baked alone. Today I had to ask for my own whisk back. I did not mind at all.'],
      },
    },
  },
  {
    scenes: [
      { id: 'wishes', lines: [
        ['bear', 'Word gets around. Now everybody has remembered something they need.'],
        ['mouse', 'Pip, clock keeper. When somebody wants something, you see it in a bubble over their head. I also made a schedule, but nobody reads it.'],
      ] },
      { id: 'visit', when: ['delivered', 1], lines: [['fox', 'You brought it over yourself? Grandpa did that too. Folks here pay more for a visit than for a carrot.']] },
    ],
    end: ['fox', 'I had a look at the old fair stage today. Only a look. The boards are still good.'],
    letter: {
      title: 'About the counter', coins: 15,
      text: ['Bruno writes that the stall is open. He pressed so hard on the paper that I could read it from the back.', 'A secret about that counter: the left side wobbles. Put the good things on the right, and a smile on the left.', 'If somebody only wants to look, let them look. Lookers are buyers who are not hungry yet.'],
    },
  },
  {
    scenes: [
      { id: 'stove', lines: [
        ['pig', 'My stove is free in the afternoons. Your Grandpa and I cooked for the Harvest Fair on it, every single year.'],
        ['pig', 'There has been no fair since he left. No stall, no fair, they said. But a pot of jam needs nobody\'s permission.'],
      ] },
      { id: 'smell', when: ['cooked', 1], lines: [['bunny', 'Is that yours? I could smell it from my window. So could the bees.']] },
    ],
    as: {
      baker: {
        scenes: [
          { id: 'stove', lines: [
            ['pig', 'You know this stove by now. But did you know what it was for? Your Grandpa and I cooked for the Harvest Fair on it, every single year.'],
            ['pig', 'There has been no fair since he left. No stall, no fair, they said. But a pot of jam needs nobody\'s permission.'],
          ] },
          { id: 'smell', when: ['cooked', 1], lines: [['bunny', 'Is that yours? I could smell it from my window. So could the bees.']] },
        ],
      },
    },
    end: ['pig', 'Three people asked me today if there will be a fair again. I stirred and said nothing. Loudly.'],
    letter: {
      title: 'About jam', coins: 20,
      text: ['Truffle will tell you that jam is two berries and one spoon of sugar. It is. It is also standing still for a while, which is harder.', 'One year we cooked so much for the fair that we ran out of jars and filled the teapots. The next day people came to bring the teapots back, and stayed for tea.', 'That is how I got to know half the town.'],
    },
  },
  {
    scenes: [
      { id: 'dock', lines: [
        ['dog', 'Ahoy! Biscuit, ferryman. I rowed your Grandpa across, the morning he left. That is his rod on the dock. He said you would need it.'],
        ['frog', 'The fish in the old pond are polite. First they nibble, then the bobber dips, then you pull. In that order, please.'],
      ] },
      { id: 'fish', when: ['caught', 1], lines: [['dog', 'Nicely done! Stop by at Bruno\'s, too. He wants to know what you will be known for: farm, oven or pond.']] },
    ],
    end: ['dog', 'My old fair flags turned up under the boat seat. A bit damp. I hung them out to dry, just in case.'],
    letter: {
      title: 'About waiting', coins: 20,
      text: ['So you found my rod. I never caught the big gold one under the lilies. I told everybody that I did. Please do not tell Biscuit.', 'Fishing is mostly waiting, and waiting is mostly looking. Count the dragonflies. When you lose count, something bites.'],
    },
  },
  {
    scenes: [
      { id: 'paint', lines: [
        ['duck', 'Dilly, painter. I am painting the whole street, but the street has to help! A bench here, a lantern there.'],
        ['sheep', 'A pretty town brings visitors, dear, and visitors buy carrots. That is the whole secret of towns.'],
      ] },
      { id: 'spot', when: ['placed', 1], lines: [['duck', 'Oh, that is the spot! Do not move it. Well, move it if you like, but I have already painted it.']] },
      { id: 'nail', when: ['raised', 1], lines: [['fox', 'Hear that? The last nail! Your Grandpa and I built the first shed on that farm with one borrowed hammer and no plan at all.']] },
    ],
    end: ['sheep', 'I found the fair banner in my chest, half knitted. I suppose I could knit the other half.'],
    letter: {
      title: 'About home', coins: 25,
      text: ['When I came to the valley I owned one chair. Rusty\'s father made me a second one and said: now you have to invite somebody.', 'That is all there is to decorating. You make a place, and someone comes to sit in it.', 'My sister\'s house is very tidy. It has a great many chairs.'],
    },
  },
  {
    scenes: [
      { id: 'clock', lines: [
        ['mouse', 'Do you know why my clock runs four minutes late? Everybody has a story about it. Mine is this: that is how long the ferry had to wait, because nobody would let go of your Grandpa.'],
        ['bunny', 'He knew what everybody liked. Talk to them, bring them something small. There was never more to it than that.'],
      ] },
      { id: 'asked', when: ['delivered', 2], lines: [
        ['raccoon', 'A letter came from the sea today. He asks how everybody is. He never asks if he may come back.'],
        ['raccoon', 'I think he would like to be asked.'],
      ] },
    ],
    end: ['bunny', 'We sat together tonight and wrote to him. All ten of us, on one page. Clover\'s part goes around the edge.'],
    letter: {
      title: 'About friends', coins: 25,
      text: ['You ask if I miss it. I miss Mochi\'s daisies on the gate. I miss the clock. I miss Clover asking me what I think, and then telling me.', 'I did not want to be the old cat whom everybody has to look after. So I left before anybody could start.', 'I am no longer sure that this was clever.'],
    },
  },
  {
    scenes: [
      { id: 'pie', lines: [
        ['pig', 'Pumpkin pie is what the Harvest Fair smells like. I have the recipe, in your Grandpa\'s own writing. Here, take these seeds.'],
        ['fox', 'The stage is up. Flags, lanterns, banner, all there. Now it only wants pie, and somebody behind the stall. That is you.'],
      ] },
      { id: 'song', when: ['harvest_pumpkin', 2], lines: [['frog', 'I sang to your pumpkins last night. No need to thank me. But they are rounder, are they not?']] },
    ],
    end: ['raccoon', 'An answer from the sea! It is only three words long: "Save me pie."'],
    letter: {
      title: 'About pumpkins', coins: 30,
      text: ['Your letter came. All ten of you on one page, and a paw print that I believe is jam.', 'I read it to my sister. She blew her nose and said that I was in the way here anyhow.', 'Pumpkins want sun, water and a little praise. I would tell you more, but I have to go and look for my bag.'],
    },
  },
  {
    scenes: [
      { id: 'fair', lines: [
        ['mouse', 'The Harvest Fair, the first in three years! I gave the clock a polish this morning. Today it may be as late as it likes.'],
        ['bear', 'Fill your trays and keep them full. Half the valley is on the road, and all of them are hungry.'],
      ] },
      { id: 'home', when: ['sold', 6], lines: [
        ['dog', 'The ferry is in! And look who is first down the plank. One small bag, and it is full of empty jam jars.'],
        ['grandpa', 'So that is my little one, behind my counter. Go on, go on! Do not let an old cat hold up the queue.'],
        ['grandpa', 'I thought a fair is over when somebody leaves. It was only waiting for somebody to come.'],
      ] },
    ],
    end: ['grandpa', 'I told my sister I would be gone for a week. But the farm could use a second pair of paws, and somebody has to eat the pie. I am staying.'],
    letter: {
      title: 'The last letter', coins: 50,
      text: ['By the time you read this I am on Biscuit\'s ferry, keeping an eye on the leak.', 'I always thought the fair was about the stall. Then I thought it was about me. It is about having somewhere to bring your pie.', 'Thank you for keeping it open.', 'I have nothing more to write. I would rather tell you.'],
    },
  },
  {
    scenes: [
      { id: 'stay', lines: [
        ['pig', 'The fair is over, and nobody went home. There is a family of mice asleep in my flour bin.'],
        ['bear', 'Forty breakfasts this morning! I sold my last egg to somebody who had asked for bread.'],
        ['grandpa', 'We had a barn once, and a mill that one could see from the sea. The pegs are still in the ground. Go and have a look, little one.'],
      ] },
      { id: 'roof', when: ['started', 1], lines: [['fox', 'My cousin builds it for you. Bring him something you cooked, and it is done at once. That is not magic, that is carpenters.']] },
      { id: 'ducks', when: ['rides', 1], lines: [['dog', 'So you took the train. I have rowed for twenty years, and nobody ever put ducklings in MY boat.']] },
    ],
    end: ['mouse', 'My clock used to wake the town. Now your farm does it, four minutes sooner. I have decided to be grateful.'],
    letter: {
      title: 'From the tidy house', coins: 60, by: 'marigold',
      text: ['You do not know me yet. I am the sister with the tidy house. Your Grandpa left on that ferry with one bag and four of my teaspoons.', 'It is very quiet here. I had not noticed how much noise he makes until it stopped.', 'He writes that you are building. Please make the doors wide. He never looks where he is going.'],
    },
  },
  {
    scenes: [
      { id: 'chair', lines: [
        ['sheep', 'I came for tea and sat on your flour sack, dear. A lovely sack. But a house with so many friends wants one more chair.'],
        ['fox', 'One more chair, one more room! My cousin has already measured the wall. Twice.'],
      ] },
      { id: 'sunroom', when: ['raised_house', 1], lines: [['grandpa', 'So much light, and room for two more chairs! I shall sit here all day and look busy.']] },
    ],
    end: ['bear', 'A stranger asked me the way to the market. I walked them there myself. Twice, because we were talking.'],
    letter: {
      title: 'About the teaspoons', coins: 70, by: 'marigold',
      text: ['He sent two of the teaspoons back. He says that the other two are needed.', 'I went to the market here and tried to talk to somebody about the weather, the way he does. It took an hour. It was not unpleasant.', 'Is it true that there are ducks on the train?'],
    },
  },
  {
    scenes: [
      { id: 'light', lines: [
        ['dog', 'Twelve boats on Sunday, and nothing to steer by but Truffle\'s kitchen window. We need something tall, I say. With sails.'],
        ['frog', 'I sang in Blossom Park last night. The swans stayed to the end. One of them even turned around.'],
      ] },
      { id: 'sails', when: ['raised_windmill', 1], lines: [['dog', 'I saw your sails from the harbour, and I steered straight home. Well, nearly straight.']] },
      { id: 'above', when: ['flights', 1], lines: [['mouse', 'You were up THERE? Tell me one thing. From above, was my clock right?']] },
    ],
    end: ['frog', 'You can see all the windows from the hill now. I sing one good night for each. I am up to Thursday.'],
    letter: {
      title: 'About chairs', coins: 80, by: 'marigold',
      text: ['I counted my chairs. There are fourteen. I sit on one of them.', 'He writes about your farm as if he had built it himself, so I know how proud he is. He would never say so. I thought somebody should tell you.', 'I have looked up the trains. Only looked.'],
    },
  },
  {
    scenes: [
      { id: 'names', lines: [
        ['raccoon', 'My round takes all day now. I bought new boots and learned a hundred and four names. I like every one of them.'],
        ['grandpa', 'If I walk past the station now and then, that is for my health. Who says that I am waiting for somebody?'],
      ] },
      { id: 'chairs', when: ['greeted', 5], lines: [
        ['dog', 'The noon train is in! One lady, one hat, and fourteen chairs. The ducklings had to move over.'],
        ['grandpa', 'Marigold! You always said that the town was too loud for you.'],
        ['marigold', 'It was too quiet where I was. And I thought: in a whole city, somebody must have use for a chair.'],
      ] },
    ],
    end: ['grandpa', 'One sleepy farm, little one. That was all I left you, and look at it now. Come, sit down with us. We have enough chairs.'],
    letter: {
      title: 'The shortest letter', coins: 100, by: 'marigold',
      text: ['I am on the noon train.', 'P.S. He has to carry the chairs.'],
    },
  },
];
/** The scene in which Grandpa arrives; from then on he lives here. And the one that brings his sister. */
export const HOMECOMING = 'home', ARRIVAL = 'chairs';

/** What is on everybody's mind: before the fair is thought of, while its pieces turn up, when it is near, after Grandpa came home, and once the city grows. */
export const NEWS: Record<NpcId, [string, string, string, string, string]> = {
  bear: ['Your Grandpa paid for his seeds in carrots, too. I still have the ledger.', 'Somebody asked me for forty paper lanterns. Forty! I had forty-one.', 'I ordered extra sugar. Truffle gave me that look.', 'He came in and complained about my prices. It was wonderful.', 'I sell curtains now. A new house needs curtains, says everybody who has windows.'],
  pig: ['A kitchen without guests is only a warm room.', 'I dusted off the big pot. No reason. It was dusty.', 'Pie crust is patience and cold butter. Mostly patience.', 'He says my pie got better. I say his memory got worse.', 'Somebody from the harbour asked for my stew recipe. I gave it to them without the secret. The secret is nutmeg.'],
  bunny: ['Your Grandpa hummed while he watered. The carrots leaned over to listen.', 'I am growing something for the fair. I mean, if there were one.', 'Eighty daisies for the stage. I counted every one of them good morning.', 'There was a daisy on MY gate this morning. Guess who.', 'I plant a daisy at every new door. I am running out of daisies, and I have never been so happy.'],
  fox: ['That farm gate is his work. I would have used three nails. He used eleven.', 'I fixed one step of the stage. Then the next one looked so sad.', 'The stage holds ten dancing bears. I asked Bruno to test it.', 'He wants to build a second chair for your porch. I told him: make it three.', 'My cousin builds on your farm. He whistles while he works. I taught him the hammer, not the song.'],
  mouse: ['Four minutes late is still early for tea.', 'I found the fair programme from three years ago. Item one: jam. Item two: more jam.', 'I wound the big spring. It takes two paws and one song.', 'He asked if my clock is still four minutes late. I said yes, and he sat down as if somebody had brought him a chair.', 'The city has a clock of its own. We nod to each other on the hour.'],
  dog: ['Two bridges, one ferry, no hurry. That is my timetable.', 'The flags are nearly dry. They only smell of fish a little.', 'I painted the boat. Now the leak is blue.', 'He told me about the big gold one. He never caught it, did he?', 'The train is faster than my boat. But my boat has never once been on time, and nobody minded.'],
  sheep: ['Your Grandpa asked for a scarf without a pattern. I gave him one with eleven.', 'The banner said HARV. I am at the E now.', 'It says HARVEST FAIR. The two letters that lean are leaning on purpose.', 'He wears the scarf. In summer. That is love, dear.', 'I am knitting a scarf for the lighthouse, dear. It looks cold up there.'],
  frog: ['Lilies close at night. I tell them what they missed in the morning.', 'I have been practising a song for a big crowd. There is no crowd. Yet.', 'I shall sing at the fair. The rain has promised to stay home.', 'He joined in at the chorus. Not in tune, but on time.', 'There is a pond in Blossom Park. I have introduced myself to the lilies.'],
  raccoon: ['Your mailbox squeaks in G. The nicest one on my round.', 'Letters from the sea smell of salt. I keep them on top.', 'Eleven invitations in one bag! My shoulder is so proud.', 'No more letters from the sea. I walk past anyway. He makes good tea.', 'New street, new gates, new squeaks! I write them all down.'],
  duck: ['I paint the town a little brighter than it is. It usually catches up.', 'There is an empty place in my street picture, right behind the stall.', 'I need more orange. Everything is turning orange. I love it.', 'The picture is finished. You are in it, both of you.', 'I am painting the skyline. It will not hold still. Every morning there is another roof!'],
};

/** What Grandpa says when somebody stops by. */
export const GRANDPA = [
  'The left side of the counter still wobbles. Good. I would have worried.',
  'Three autumns by the sea, and I never found a carrot worth writing home about.',
  'Sit down a minute. The carrots know what they are doing.',
  'Your trays look better than mine ever did. Do not tell Bruno I said so.',
  'I walked past the wish tree. It is taller than I am. When did that happen?',
  'Jasper still walks by every morning. I think he misses the letters.',
  'Come by tomorrow, too. I will have thought of another story by then.',
];
/** And his sister. */
export const MARIGOLD = [
  'Fourteen chairs, and there is somebody on every one of them. I shall have to order more.',
  'I dusted the station. Do not look at me like that, it needed it.',
  'He snores. I had forgotten. It is like the sea, only with pauses.',
  'I said good morning to eleven people before breakfast. Eleven! I am quite exhausted. It is lovely.',
  'The ducklings have adopted my hat.',
];
