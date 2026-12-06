export interface Question {
  q: string;
  answers: [string, string, string];
}

export interface PickedQuestion {
  q: string;
  answers: string[];
  correct: number;
}

export const QUESTIONS: Question[] = [
  { q: 'When was Edison born?', answers: ['In 1847', 'In 1879', 'In 1931'] },
  { q: 'Where was Edison born?', answers: ['In Milan, Ohio', 'In New York', 'In Paris'] },
  { q: 'Who taught Edison at home?', answers: ['His mother', 'His teacher', 'His brother'] },
  { q: 'What did Edison sell on trains?', answers: ['Newspapers', 'Light bulbs', 'Telephones'] },
  { q: 'What can the phonograph do?', answers: ['Record and play sounds', 'Show moving pictures', 'Make light'] },
  { q: 'The light bulb filament was made of...', answers: ['Bamboo', 'Gold', 'Plastic'] },
  { q: 'What did the Kinetoscope show?', answers: ['Moving pictures', 'Music', 'The weather'] },
  { q: 'The carbon microphone helped...', answers: ['Telephones', 'Trains', 'Newspapers'] },
  { q: 'How many patents did Edison register?', answers: ['1,093', '10', '100'] },
  { q: "Where was Edison's famous lab in 1876?", answers: ['Menlo Park', 'Milan', 'Paris'] },
];

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickQuestions(n: number): PickedQuestion[] {
  return shuffle(QUESTIONS)
    .slice(0, n)
    .map((item) => {
      const order = shuffle([0, 1, 2]);
      return { q: item.q, answers: order.map((i) => item.answers[i]), correct: order.indexOf(0) };
    });
}
