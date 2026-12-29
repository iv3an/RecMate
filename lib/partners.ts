export const gyms = ['Central Fitness', 'Iron District', 'Eastside Club'];
export const goals = ['Strength', 'Muscle gain', 'Conditioning', 'General fitness'];
export const levels = ['Beginner', 'Intermediate', 'Advanced'];
export const times = ['Morning', 'Afternoon', 'Evening'];
export const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type Partner = {
  id: number; name: string; gym: string; goal: string; level: string;
  time: string; start: string; weekdays: number[]; bio: string;
};

function member(id: number, name: string, gym: number, goal: number, level: number,
  time: number, start: string, weekdays: number[], bio: string): Partner {
  return {id, name, gym: gyms[gym], goal: goals[goal], level: levels[level],
    time: times[time], start, weekdays, bio};
}

export const partners = [
  member(0, 'Marcus Ellis', 0, 0, 1, 2, '6:30 PM', [1,3,5], 'Working toward a two-plate bench. Looking for a regular spotter for my after-work sessions.'),
  member(1, 'Sofia Reyes', 0, 1, 2, 0, '7:00 AM', [1,2,4,6], 'I train upper and lower body on alternating days. Happy to share a rack and swap form checks.'),
  member(2, 'Ethan Park', 1, 2, 1, 1, '12:30 PM', [2,4,0], 'I mix kettlebells and rowing into a 45-minute lunch break. Looking for someone who likes intervals.'),
  member(3, 'Maya Brooks', 2, 0, 0, 2, '5:30 PM', [1,3,6], 'New to free weights and learning the basics. I would love to train with another beginner.'),
  member(4, 'Leo Costa', 0, 1, 1, 2, '7:00 PM', [2,4,5], 'Push, pull, legs. I like a steady pace and keeping a log of each lift.'),
  member(5, 'Hannah Reed', 1, 3, 0, 0, '8:00 AM', [3,6,0], 'Getting back into a routine with full-body circuits and a little mobility work.'),
  member(6, 'Arjun Shah', 2, 0, 2, 1, '2:00 PM', [1,4,6], 'Training for my next powerlifting meet. Happy to help with squat and deadlift technique.'),
  member(7, 'Nina Chen', 0, 2, 1, 0, '6:30 AM', [2,3,5], 'Training for a 10K and adding more strength work. Early mornings are my favorite.'),
];

export const defaults = {gym: '', goal: '', time: '', level: '', day: ''};
export type Filters = typeof defaults;

export function discover(filters: Filters, query: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return partners.filter(p => {
    const text = [p.name, p.goal, p.gym, p.level, p.time].join(' ').toLowerCase();
    return words.every(w => text.includes(w))
      && (!filters.gym || p.gym === filters.gym)
      && (!filters.goal || p.goal === filters.goal)
      && (!filters.level || p.level === filters.level)
      && (!filters.time || p.time === filters.time)
      && (!filters.day || p.weekdays.includes(days.indexOf(filters.day)));
  });
}
