import { LOOKS } from './looks.js';
import { rankName } from './sim.js';
import { placeName } from './town.js';

function holdLine(state) {
  if (!state.parchHold.length) return 'He holds no new deeds today. He looks personally offended.';
  const names = state.parchHold.map(placeName).join(', ');
  return `He holds ${names}. "Rent is how a place learns manners."`;
}

export function scriptFor(id, state) {
  const name = state.name;
  if (id === 'parch') {
    const lines = [
      `Edwin Parch. And you are ${name}. I have already written you in, small.`,
      holdLine(state),
    ];
    if (state.lien) lines.push('Your house wears my plaque. I take no pleasure in it. Very little.');
    else if (state.loan) lines.push(`You owe $${state.loan.owe}. The date is not a suggestion.`);
    else lines.push('I am buying what the town will not admit is for sale.');
    lines.push('Flick\'s glitter is vulgar. My interest, at least, compounds.');
    const choices = [];
    if (!state.loan && !state.lien) choices.push({ id: 'loan', label: 'Take the $100 loan' });
    if (state.loan) choices.push({ id: 'repay', label: `Pay the $${state.loan.owe}` });
    choices.push({ id: 'bye', label: 'Leave the ledger' });
    return { speaker: 'Edwin Parch', look: LOOKS.parch, lines, choices };
  }
  if (id === 'juno') {
    const lines = [
      'Juno Flick. You need a Snibbit. Everyone who is anyone already clicks.',
      'It spins. It clicks. It makes you a person who has decided.',
    ];
    if (state.filter) lines.push('The filter is an insult I am choosing to call a feature.');
    else if (state.pollution >= 50) lines.push('The creek looks festive. That is called progress glitter.');
    else lines.push('I did not chop Wick Grove. I edited it.');
    if (state.hasSnibbit) lines.push('You bought one. I can hear it from here, which is the point.');
    lines.push('Parch keeps buying rooms. I am busy inventing the reason to stand in them.');
    const choices = [{ id: 'bye', label: 'Step back' }];
    return { speaker: 'Juno Flick', look: LOOKS.juno, lines, choices };
  }
  if (id === 'moss') {
    return {
      speaker: 'Sgt. Moss',
      look: LOOKS.moss,
      lines: [
        `${rankName(state)} ${name}. Fort Bramble does not care about your Snibbit.`,
        'Left, left, the other left. Pay follows rank. Rank follows not missing.',
        state.rank >= 3 ? 'Sergeant. Try not to announce it to the bakery.' : 'Drill when you are done talking.',
      ],
      choices: [{ id: 'bye', label: 'Yes, sergeant' }],
    };
  }
  if (id === 'nell') {
    return {
      speaker: 'Nell Voss',
      look: LOOKS.nell,
      lines: [
        'Nell. Sit or serve. The soup is honest, which is more than the bank.',
        state.parchHold.includes('diner') ? 'He bought the diner and not the butter. I still use too much.' : 'If Parch comes in, charge him double for the seat.',
      ],
      choices: [{ id: 'bye', label: 'Back to the counter' }],
    };
  }
  if (id === 'kip') {
    return {
      speaker: 'Kip Adeyemi',
      look: LOOKS.kip,
      lines: [
        'Kip. Hats, coats, things with sleeves. No Snibbits. I have a policy.',
        state.parchHold.includes('shop') ? 'He raised the shelf rent. I raised nothing. The toll is his.' : 'Buy the brim before the sun, or the sun, gets ideas.',
      ],
      choices: [{ id: 'bye', label: 'Look at the goods' }],
    };
  }
  if (id === 'doc') {
    return {
      speaker: 'Doc Ives',
      look: LOOKS.doc,
      lines: [
        'Doc Ives. If it clicks, it is not medicine. If it glitters in the creek, wash.',
        state.pollution > 40 ? 'I am seeing glitter coughs. Tell Flick the clinic is not a showroom.' : 'Sort the bins if you want pay. Talk is free and less useful.',
      ],
      choices: [{ id: 'bye', label: 'Wash your hands' }],
    };
  }
  if (id === 'teacher') {
    return {
      speaker: 'Nia Pell',
      look: LOOKS.teacher,
      lines: [
        'Nia Pell. Oddment School. We still teach the names of trees, which is becoming history.',
        'A word on the slate, then you say it back. The town could use the practice.',
      ],
      choices: [{ id: 'bye', label: 'To the slates' }],
    };
  }
  if (id === 'chief') {
    return {
      speaker: 'Chief Ade',
      look: LOOKS.chief,
      lines: [
        'Chief Ade. Fire, parade, or cat. The bell does not editorialize.',
        'A stay costs forty dollars and ruins Parch\'s morning. I recommend it.',
      ],
      choices: [{ id: 'bye', label: 'Mind the bell' }],
    };
  }
  if (id === 'hob') {
    return {
      speaker: 'Hob Kettle',
      look: LOOKS.hob,
      lines: [
        'Hob. Foreman. The Snibbit does not assemble itself, which is the one true thing about it.',
        state.filter ? 'The filter makes the shift louder and the creek quieter. I will take it.' : 'Juno calls the smoke a signature. I call it Tuesday.',
      ],
      choices: [{ id: 'bye', label: 'Back to the line' }],
    };
  }
  if (id === 'willa') {
    return {
      speaker: 'Willa Greer',
      look: LOOKS.willa,
      lines: [
        'Willa Greer, clerk. Mr. Parch is out counting other people\'s roofs.',
        'The drawer still needs counting. Exact change. He checks.',
      ],
      choices: [{ id: 'bye', label: 'Thank you' }],
    };
  }
  return {
    speaker: 'Someone',
    look: LOOKS.kip,
    lines: ['They nod, which in Pebble End is a full conversation.'],
    choices: [{ id: 'bye', label: 'Nod back' }],
  };
}
