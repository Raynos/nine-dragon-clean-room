// What whoever serves at a counter says as he comes up, and as he has bought something: by their body, since the same body is the same person's voice.
// Fetched at the first counter he presses at.
interface Counters {
  readonly hello: readonly string[];
  readonly thanks: readonly string[];
  /** A dish that gets its own reply in the same keeper’s voice. */
  readonly orders?: Readonly<Record<string, string>>;
}
export const COUNTERS: Readonly<Record<string, Counters>> = {
  tea: {
    hello: ['Tea? Of course tea. What else would it be?', 'Come closer. The cup does the rest.'],
    thanks: ['Drink it while it’s hot.', 'Good. And bring the cup back.'],
    orders: { 'egg-tart': 'There you are. It’s hot, so mind your fingers.' },
  },
  noodles: { hello: ['Hungry? Good. Then you’re in the right place.', 'What can I put in front of you?', 'The broth’s been on for hours. It’s ready when you are.'], thanks: ['Eat first. Talk later.', 'There. Mind, it’s hot.'] },
  smith: { hello: ['Show me what’s broken.', 'Let me see the edge. No, the other one.', 'If it’s steel, I can help you.'], thanks: ['That’ll hold.', 'Good steel, that. Treat it well.'] },
  second: { hello: ['What do you need, and how soon?', 'I don’t do pretty. I do strong.', 'Put it down there and let me look.'], thanks: ['Come back when it’s dull.', 'There. You won’t need two of those.'] },
  tailor: { hello: ['Stand straight. No, straighter.', 'That colour again? Well, we can change that.', 'Oh good. Somebody with shoulders.'], thanks: ['There. Now don’t sit on anything.', 'Much better. Turn round. Yes.'] },
  shop: { hello: ['Hello. Take your time.', 'Have a look. Looking is free.', 'If you can’t find it, ask me.'], thanks: ['Thank you. Come again.', 'You’ve got a good eye. I wanted that one.'] },
  granny: { hello: ['Come here, let me see you. What do you need?', 'I’ve sat here longer than the wall has.', 'Everything’s cheap today. It was yesterday, too.'], thanks: ['Thank you, dear. Mind how you go.', 'That’s kind. It was only getting dusty.'] },
  bun: { hello: ['Yes, yes, I’m coming. What’ll it be?', 'You look like somebody who needs something.', 'Don’t mind the mess. I know where everything is.'], thanks: ['There you go. Look after it.', 'Thank you. Tell your friends.'] },
  tiles: { hello: ['Evening. Nothing here bites.', 'Ask the price first. Everybody does.', 'Take your time. I’ve got plenty.'], thanks: ['Much obliged.', 'Good. One thing less to carry home.'] },
  porter: { hello: ['What do you need?', 'Have a look. I’m not going anywhere.', 'Good evening. Quick or cheap?'], thanks: ['Thanks. See you.', 'Good choice. I’d have taken that one too.'] },
  skewer: { hello: ['Come on up, there’s room.', 'You’re next. What’ll it be?', 'All good stuff. Well, nearly all.'], thanks: ['There you go, friend.', 'Thanks. Don’t tell the others what you paid.'] },
  // the five kitchens of the Night Market, in the voices that call out over it (src/night/hawkers.ts)
  goose: { hello: ['Leg or breast? The leg goes first.', 'You smelled it from the stairs, didn’t you?'], thanks: ['There. The skin is the best part.'] },
  'fish-balls': { hello: ['Three on a stick. Four, if you’re quick.', 'Hot or very hot? There’s no mild.'], thanks: ['Blow on it first. No, really.'] },
  'clay-pots': { hello: ['Sit down, sit down. The coals do the rest.', 'Hungry? Then don’t look in the other pots.'], thanks: ['Scrape the bottom. That’s where the good part is.'] },
  tofu: { hello: ['Don’t make that face. Try it first.', 'Hold your nose if you like. Everybody does, once.'], thanks: ['See? You’ll be back.'] },
  'snake-soup': { hello: ['Sit. You look like a man with bad knees.', 'I knew you’d come. They all come.'], thanks: ['Drink it slowly. It isn’t going anywhere now.'] },
};
