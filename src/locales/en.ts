// Every word CareCircle shows. Each language in this folder has the same keys,
// and TypeScript refuses to build if one is missing. Keep the {names} as they are.
const en = {
  // Around every page
  home: 'Home', tasks: 'Tasks', visits: 'Visits', journal: 'Journal', circle: 'Circle',
  main: 'Main', language: 'Language', logOut: 'Log out', close: 'Close', cancel: 'Cancel', edit: 'Edit', editOf: 'Edit {title}',
  remove: 'Delete', saving: 'Saving…', saveChanges: 'Save changes', somethingWrong: 'Something went wrong and nothing was saved. Check your connection and try again.',
  loadFailed: 'We couldn’t load this. Check your connection and refresh the page.', loading: 'One moment…',
  formerMember: 'A former member', cantUndo: 'Delete this for everyone? This can’t be undone.', notes: 'Notes (optional)', notDecided: 'Not decided yet',

  // Days and greetings
  today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday', dayAtTime: '{day} at {time}',
  hello: 'Hello', morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening',

  // Logging in
  tagline1: 'Care together.', tagline2: 'Stay connected.', welcome: 'Welcome back', welcomeText: 'Log in to see how things are at home.',
  createAccountTitle: 'Create your account', createAccountText: 'Then start a care circle, or join your family’s.',
  yourName: 'Your name', yourNameHint: 'Your family will see this', email: 'Email', password: 'Password', passwordHint: 'At least 8 characters',
  createAccount: 'Create account', creatingAccount: 'Creating account…', logIn: 'Log in', loggingIn: 'Logging in…',
  haveAccount: 'Already have an account?', newHere: 'New to CareCircle?', checkEmail: 'Check your email',
  checkEmailText: 'Open the link we sent to {email} to finish creating your account.',
  wrongPassword: 'That email and password don’t match. Check them and try again.', confirmEmail: 'Confirm your email first, using the link we sent you.',
  accountExists: 'There is already an account with this email. Log in instead.', weakPassword: 'Choose a longer or less common password.',
  tooMany: 'Too many attempts. Wait a few minutes, then try again.', cantReach: 'We couldn’t reach CareCircle. Check your connection and try again.',

  // Home: the circle
  circleToday: '{name}’s circle today', oneLeft: '1 gap left to close', manyLeft: '{n} gaps left to close', whole: 'The circle is whole.',
  nothingNeeded: 'Nothing needed today', slide: 'Slide around the circle', aNote: 'A note', wroteNote: '{name} wrote a note', readIt: 'Read it',
  chooseSomeone: 'Choose someone', undo: 'Undo', holdToFinish: 'Hold to finish', keepHolding: 'Keep holding',
  nobodyGoing: 'Nobody is going along yet', nobodyHas: 'Nobody has this yet', dueDay: 'Due {day}', overdueDay: 'Overdue since {day}',
  nextVisit: 'Next visit: {title}, {day}', personsDay: '{name}’s day', writeNote: 'Write a note', memoryBook: 'Memory book', show: 'Show {name}',

  // Tasks
  addTask: 'Add a task', editTask: 'Edit task', whatDoing: 'What needs doing?', taskExample: 'Collect medicines', whoDo: 'Who will do it?', dueDate: 'Due date (optional)',
  doneBy: 'Done by {name}', allDone: 'Everything is done. Time for a cup of tea.', noTasks: 'No tasks yet. Add the first one, such as collecting medicines.', recentlyDone: 'Recently done',

  // Visits
  addVisit: 'Add a visit', editVisit: 'Edit visit', whatFor: 'What is it for?', visitExample: 'Eye check-up', dateTime: 'Date and time', indiaTime: 'India time',
  doctor: 'Doctor (optional)', place: 'Place (optional)', whoGoing: 'Who is going along?', bringOrAsk: 'Things to bring or ask', isGoing: '{name} is going along',
  noVisits: 'Nothing coming up. Add doctor’s appointments and check-ups here.', pastVisits: 'Past visits',

  // Journal and speaking
  howIs: 'How is {name} today?', howIsHint: 'Write what you saw or did. Everyone in the circle can read it.', about: 'About',
  general: 'General', meals: 'Meals', mood: 'Mood', activity: 'Activity', observation: 'Something I noticed',
  addUpdate: 'Add update', saved: 'Saved. The family can see it now.', noUpdates: 'No updates yet. The first one will show up here.', older: 'Show older updates',
  speak: 'Speak', listening: 'Listening… tap to stop', speakingIn: 'Language you are speaking',
  speakHint: 'Check the words before saving. Your browser’s speech service turns your voice into text.', speakChrome: 'To speak instead of typing, open CareCircle in Chrome.',
  micBlocked: 'The microphone is blocked. Allow it in your browser’s address bar, then try again.', noMic: 'We couldn’t find a microphone.',
  heardNothing: 'We didn’t hear anything. Try again, a little closer.', speechFailed: 'Speech isn’t working right now. You can still type.',

  // CarePulse
  period: 'Period', thisWeek: 'This week', pulseIntro: 'A short summary of what everyone wrote in the journal.', wrote: '{name} wrote, {when}',
  writeToday: 'Write today’s summary', writeWeek: 'Write this week’s summary', updateSummary: 'Update summary', reading: 'Reading the updates…',
  summaryFailed: 'We couldn’t write the summary just now. Try again in a minute.', translateFailed: 'We couldn’t translate this just now, so it’s still in English. Try again in a minute.',
  translate: 'Translate', translating: 'Translating…', aiAway: 'The AI summary isn’t available right now, so here are the latest updates as written.',
  aiBusy: 'The AI is busy right now, so this is still the earlier summary. Try again in a minute.', nothingToday: 'No journal updates were recorded today.', nothingWeek: 'No journal updates were recorded this week.',
  worthReading: 'Worth reading in full', newSince: 'There are new journal updates since {when}', writtenAt: 'Written {when}',
  translatedByAi: 'Translated by AI, so check the original if something seems odd.', writtenByAi: 'Written by AI from your family’s journal. Tap a line to see the original.',
  notAdvice: 'CarePulse isn’t medical advice. If something worries you, speak to a doctor.', listen: 'Listen', stop: 'Stop', noVoice: 'This browser has no voice for this language.',

  // Memory book, and the screen for the person being cared for
  bookOf: '{name}’s memory book', bookText: 'One question at a time, in {name}’s own words.', questionFor: 'Today’s question for {name}', answerOf: '{name}’s answer',
  answerHint: 'In their own words. Everyone in the circle can read it.', saveBook: 'Save to the memory book', savedBook: 'Saved in the memory book.', another: 'Ask another question', different: 'A different question', savedBy: 'Saved by {name}, {day}',
  didOne: 'Your family did 1 caring thing for you this week.', didMany: 'Your family did {n} caring things for you this week.', hereWithYou: 'Your family is here with you.', goingWithYou: '{name} is going with you.',
  q1: 'What was your first job?', q2: 'What games did you play as a child?', q3: 'Which festival did you love most, and why?', q4: 'What did your mother cook best?',
  q5: 'Who was your best friend at school?', q6: 'Which film could you watch again and again?', q7: 'What was your home like when you were small?', q8: 'Which journey do you remember best?',
  q9: 'What song always makes you smile?', q10: 'What did you buy with your first salary?', q11: 'Which teacher do you still remember?', q12: 'What mischief did you get up to as a child?',
  q13: 'What was the first big thing you saw on television?', q14: 'What would you like your grandchildren to know?',

  // The care circle
  circleOf: '{name}’s circle', born: 'Born {year}', editProfile: 'Edit care profile', people: 'People in this circle', you: 'you', coordinator: 'Coordinator', family: 'Family', caregiver: 'Caregiver',
  leave: 'Leave', takeOut: 'Remove', leaveAsk: 'Leave this circle? You’ll stop seeing its updates.', takeOutAsk: 'Remove {name}? They’ll lose access, and their tasks will become unassigned. The circle’s code will change too.',
  whichCircle: 'Circle to show', startAnother: 'Start another circle', joinAnother: 'Join another circle',
  invite: 'Invite family and caregivers', inviteText: 'They create an account, choose “Join a circle” and enter this code. Share it only with people you trust.', copyCode: 'Copy code', copied: 'Copied',
  startTitle: 'Start with a care circle', startText: 'It’s the shared space for everyone looking after one person.', startCircle: 'Start a circle', joinCircle: 'Join a circle',
  whoFor: 'Who are you caring for?', whoForText: 'You’ll get a code to invite family and caregivers next.', theirName: 'Their name', theirNameHint: 'What the family calls them is fine', city: 'City (optional)', birthYear: 'Year of birth (optional)',
  goodToKnow: 'Good to know (optional)', goodToKnowHint: 'Everyone in the circle can read this', goodToKnowExample: 'Prefers morning visits. Spare key is with the neighbour.',
  joinText: 'Ask whoever started the circle for its code.', code: 'Circle code', codeHint: '8 letters and numbers', badCode: 'That code does not match a care circle.', youAre: 'You are…', familyText: 'A relative or close friend', caregiverText: 'Someone who visits to help with care', joining: 'Joining…',
}
export default en
