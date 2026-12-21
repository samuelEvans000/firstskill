// Sample data taken from the design. [Placeholders] stand for details still to be supplied.
import { addDays, todayKey, toIsoIST, weekday } from '../../lib/dates.js';

const TIERS = [
  { id: 'child', name: 'Child sessions', discountPct: 5, recommended: false },
  { id: 'child-parent', name: 'Child + parent', discountPct: 10, recommended: true },
  { id: 'family', name: 'Comprehensive family', discountPct: 15, recommended: false },
];
const tiers = (...counts) =>
  counts.map(([childSessions, parentSessions], i) => ({ ...TIERS[i], childSessions, parentSessions }));

export const programs = [
  {
    id: 'adhd-attention',
    name: 'ADHD & attention',
    summary: 'Focus, impulsivity, organisation and school performance.',
    description: 'Support for children and teens who struggle with focus, restlessness, impulsivity or organisation — at school and at home.',
    signs: ['Trouble finishing schoolwork or following instructions', 'Restlessness, fidgeting or interrupting', 'Forgetting, losing things, missing deadlines', 'Frequent complaints from teachers'],
    help: 'A structured assessment, then skills-based therapy for attention, planning and self-control, with parent sessions on routines, positive behaviour support and working with your child’s school.',
    tiers: tiers([8, 0], [8, 4], [12, 6]),
  },
  {
    id: 'abuse-trauma',
    name: 'Abuse & trauma recovery',
    summary: 'Gentle, specialist care after physical, emotional or sexual abuse.',
    description: 'Specialist, gentle care for children and young people who have experienced physical, emotional or sexual abuse, or another traumatic event.',
    signs: ['Sudden fear, withdrawal or changes in behaviour', 'Nightmares, trouble sleeping or bed-wetting', 'Avoiding certain people or places', 'Unexplained anger, sadness or self-blame'],
    help: 'Trauma-focused therapy at your child’s pace in a safe, child-friendly setting, plus parent sessions on how to rebuild safety and trust. We follow child-protection guidelines at every step.',
    tiers: tiers([12, 0], [16, 6], [24, 8]),
  },
  {
    id: 'emotional-neglect',
    name: 'Emotional neglect',
    summary: 'Rebuilding emotional safety, connection and self-worth.',
    description: 'Helping children who have felt unseen or emotionally unsupported rebuild connection, emotional expression and self-worth.',
    signs: ['Difficulty naming or sharing feelings', 'Low self-worth or seeking constant approval', 'Distance from family members', 'Struggling to form close friendships'],
    help: 'Attachment-informed therapy for your child and guided parent counselling that strengthens warmth, communication and emotional availability at home.',
    tiers: tiers([10, 0], [10, 6], [16, 8]),
  },
  {
    id: 'anxiety-exam-stress',
    name: 'Anxiety & exam stress',
    summary: 'Worry, panic, board-exam and entrance-exam pressure.',
    description: 'For worry, panic and the pressure of board exams, entrance exams and high expectations.',
    signs: ['Constant worry or fear of failure', 'Headaches or stomach aches before school or exams', 'Avoiding school, classes or social events', 'Panic or freezing under pressure'],
    help: 'CBT-based tools to manage anxious thoughts and physical stress, study and sleep routines, and parent sessions on supporting without adding pressure.',
    tiers: tiers([6, 0], [6, 3], [10, 5]),
  },
  {
    id: 'depression-low-mood',
    name: 'Depression & low mood',
    summary: 'Withdrawal, sadness, low energy and loss of interest.',
    description: 'Support for persistent sadness, low energy and withdrawal in teens and young adults.',
    signs: ['Ongoing sadness, irritability or hopelessness', 'Loss of interest in friends or hobbies', 'Changes in sleep or appetite', 'Falling grades or skipping school'],
    help: 'Evidence-based therapy to lift mood and rebuild routine and motivation, with parent sessions on noticing warning signs and staying connected.',
    tiers: tiers([8, 0], [8, 4], [14, 6]),
  },
  {
    id: 'anger-behaviour',
    name: 'Anger & behaviour',
    summary: 'Outbursts, defiance and conflict at home or school.',
    description: 'For frequent outbursts, defiance, aggression or conflict at home or school.',
    signs: ['Frequent tantrums or explosive anger', 'Refusing rules or arguing constantly', 'Fights or complaints at school', 'Breaking things when upset'],
    help: 'Emotion-regulation and problem-solving skills for your child, and parent training on consistent, calm responses that reduce conflict.',
    tiers: tiers([8, 0], [8, 4], [12, 6]),
  },
  {
    id: 'screen-gaming',
    name: 'Screen & gaming overuse',
    summary: 'Healthy limits on phones, gaming and social media.',
    description: 'Helping families find a healthy balance with phones, gaming and social media.',
    signs: ['Distress or anger when devices are limited', 'Late nights and tiredness from screen use', 'Dropping hobbies, sport or friends', 'Grades slipping'],
    help: 'Motivation-based therapy for your child and a family plan for screen limits that everyone agrees on and sticks to.',
    tiers: tiers([6, 0], [6, 3], [10, 5]),
  },
  {
    id: 'self-esteem-identity',
    name: 'Self-esteem & identity',
    summary: 'Confidence, body image, peer pressure and belonging.',
    description: 'For confidence, body image, peer pressure and questions about who they are.',
    signs: ['Harsh self-criticism or comparison', 'Worry about looks or weight', 'Being easily influenced by peers', 'Feeling they don’t fit in'],
    help: 'A safe space to build self-acceptance and confidence, with parent sessions on how to encourage and listen without judgement.',
    tiers: tiers([6, 0], [6, 3], [10, 5]),
  },
];

export const psychologists = [
  {
    id: 'psy-1',
    name: 'Dr. [Name 1]',
    initials: 'N1',
    photoUrl: null,
    title: 'Clinical Psychologist',
    credentials: 'PhD, [University]',
    rciNumber: '[Number]',
    tagline: 'ADHD & behaviour',
    focusAreas: ['ADHD', 'Anger', 'Anxiety'],
    yearsExperience: '[X]+',
    casesHandled: '[X]+',
    parentsCounselled: '[X]+',
    ageRange: '10–18',
    bio: '[Bio: where they trained and worked — for example, hospital child-guidance clinics or schools — and the kind of families they help most. Describe their warm, practical style and how they involve parents.]',
    specialisms: ['ADHD & attention', 'Anger & behaviour', 'Anxiety & exam stress'],
    qualifications: ['[Degree, University]', '[Certification]', '[Training]'],
    languages: ['English', 'Hindi'],
    modes: ['in_person', 'online'],
    fee: 1500,
    availabilityText: 'Mon, Wed, Fri · 4–8 pm',
  },
  {
    id: 'psy-2',
    name: 'Dr. [Name 2]',
    initials: 'N2',
    photoUrl: null,
    title: 'Child Psychologist',
    credentials: 'PhD, [University]',
    rciNumber: '[Number]',
    tagline: 'Trauma & abuse recovery',
    focusAreas: ['Trauma', 'Emotional neglect'],
    yearsExperience: '[X]+',
    casesHandled: '[X]+',
    parentsCounselled: '[X]+',
    ageRange: '10–16',
    bio: '[Bio: their training in trauma-focused therapy, experience with child-protection cases, and how they create a safe, gentle space where children can open up at their own pace.]',
    specialisms: ['Abuse & trauma recovery', 'Emotional neglect'],
    qualifications: ['[Degree, University]', '[TF-CBT certification]', '[Training]'],
    languages: ['English', 'Hindi', 'Marathi'],
    modes: ['in_person'],
    fee: 2000,
    availabilityText: 'Tue, Thu, Sat · 10 am–5 pm',
  },
  {
    id: 'psy-3',
    name: '[Name 3]',
    initials: 'N3',
    photoUrl: null,
    title: 'Counselling Psychologist',
    credentials: 'M.Phil, [University]',
    rciNumber: '[Number]',
    tagline: 'Teens & young adults',
    focusAreas: ['Teens', 'Mood', 'Exam stress'],
    yearsExperience: '[X]+',
    casesHandled: '[X]+',
    parentsCounselled: '[X]+',
    ageRange: '15–25',
    bio: '[Bio: their work with teenagers and college students, and how they help young people through exam pressure, low mood, screen habits and questions of confidence and identity.]',
    specialisms: ['Depression & low mood', 'Exam stress', 'Screen overuse', 'Self-esteem'],
    qualifications: ['[Degree, University]', '[Certification]', '[Training]'],
    languages: ['English', 'Hindi', 'Tamil'],
    modes: ['in_person', 'online'],
    fee: 1000,
    availabilityText: 'Mon, Tue, Thu, Fri, Sat · 5:30–8:30 pm',
  },
];

/** Weekly working hours. 0 = Sunday. */
export const schedules = {
  'psy-1': { days: [1, 3, 5], times: ['16:00', '17:00', '18:00', '19:00'] },
  'psy-2': { days: [2, 4, 6], times: ['10:00', '11:30', '14:00', '16:00'] },
  'psy-3': { days: [1, 2, 4, 5, 6], times: ['17:30', '18:30', '19:30'] },
};

/** Nearest date with this weekday, strictly after (+1) or before (-1) today. */
function nearest(day, direction) {
  let d = addDays(todayKey(), direction);
  while (weekday(d) !== day) d = addDays(d, direction);
  return d;
}

/** Dates are relative to today, so the sample family always looks current. */
export function seedDatabase() {
  const wed = nearest(3, 1);
  const fri = nearest(5, -1);
  const sat = nearest(6, -1);
  const session = (id, childId, psychologistId, kind, label, date, time, mode, status) => ({
    id,
    childId,
    psychologistId,
    kind,
    label,
    startsAt: toIsoIST(date, time),
    mode,
    status,
  });

  return {
    currentUserId: null,
    users: [
      {
        id: 'usr-priya',
        fullName: 'Priya Sharma',
        relationship: 'Mother',
        mobile: '+91 90000 00000',
        email: 'priya@example.com',
        secondParent: { fullName: 'Rahul Sharma', relationship: 'Father' },
        notifications: { sms: true, whatsapp: true, email: false },
        referralCode: 'PRIYA99',
      },
    ],
    children: [
      {
        id: 'chd-aarav',
        parentId: 'usr-priya',
        firstName: 'Aarav',
        age: 14,
        school: 'Class 9 · [School]',
        programId: 'adhd-attention',
        psychologistId: 'psy-1',
        signs: ['Trouble focusing', 'Falling grades', 'Anger or outbursts'],
        duration: '6–12 months',
        description: 'He finds it hard to sit through homework and gets frustrated quickly. Teachers say he is often distracted in class.',
        goals: ['Finish homework with fewer reminders', 'Fewer arguments in the evenings', 'Better focus in class, as noticed by teachers'],
        notes: [
          {
            id: 'nte-1',
            title: 'Child session 5',
            date: fri,
            psychologistName: 'Dr. [Name 1]',
            summary: 'Aarav practised breaking homework into short 15-minute blocks with a visual checklist. He was engaged today and said maths feels easier when tasks are smaller.',
            tryAtHome: ['Use the visual checklist every school day', 'Praise effort, not just marks', 'Bring the school diary to the next session'],
          },
          {
            id: 'nte-2',
            title: 'Parent session 2',
            date: addDays(fri, -4),
            psychologistName: 'Dr. [Name 1]',
            summary: 'We discussed a calm evening routine and giving one instruction at a time. Evenings have had fewer arguments this week.',
            tryAtHome: ['Fixed homework start time at 5 pm', 'Screens off one hour before bed', 'Note one positive moment each day'],
          },
        ],
      },
      {
        id: 'chd-meera',
        parentId: 'usr-priya',
        firstName: 'Meera',
        age: 11,
        school: 'Class 6 · [School]',
        programId: 'anxiety-exam-stress',
        psychologistId: 'psy-3',
        signs: ['Worry or fear', 'Sleep problems'],
        duration: '1–6 months',
        description: 'She gets very anxious before tests and has stomach aches on school mornings.',
        goals: [],
        notes: [
          {
            id: 'nte-3',
            title: 'First session',
            date: sat,
            psychologistName: '[Name 3]',
            summary: 'Meera was nervous at first but settled in quickly. Her worry peaks the night before tests and shows up as stomach aches in the morning.',
            tryAtHome: ['Keep school mornings calm and unhurried', 'Practise the slow breathing we tried, before tests'],
          },
        ],
      },
    ],
    sessions: [
      session('ses-1', 'chd-aarav', 'psy-1', 'child', 'Child session', wed, '16:00', 'in_person', 'upcoming'),
      session('ses-2', 'chd-aarav', 'psy-1', 'parent', 'Parent session', addDays(wed, 5), '18:00', 'online', 'upcoming'),
      session('ses-3', 'chd-aarav', 'psy-1', 'child', 'Child session', addDays(wed, 7), '16:00', 'in_person', 'upcoming'),
      session('ses-4', 'chd-aarav', 'psy-1', 'child', 'Child session 5', fri, '16:00', 'in_person', 'completed'),
      session('ses-5', 'chd-aarav', 'psy-1', 'parent', 'Parent session 2', addDays(fri, -4), '18:00', 'online', 'completed'),
      session('ses-6', 'chd-aarav', 'psy-1', 'child', 'Child session 3', addDays(fri, -9), '16:00', 'in_person', 'completed'),
      session('ses-7', 'chd-aarav', 'psy-1', 'parent', 'Parent session 1', addDays(fri, -11), '18:00', 'online', 'completed'),
      session('ses-8', 'chd-aarav', 'psy-1', 'first', 'First session (₹99)', addDays(fri, -18), '16:00', 'in_person', 'completed'),
      session('ses-9', 'chd-meera', 'psy-3', 'first', 'First session (₹99)', sat, '17:30', 'in_person', 'completed'),
    ],
    packages: [
      {
        id: 'pkg-1',
        childId: 'chd-aarav',
        programId: 'adhd-attention',
        psychologistId: 'psy-1',
        name: 'Child + parent package',
        childSessions: 8,
        parentSessions: 4,
        sessionsDone: 5,
        childSessionsUnscheduled: 3,
        price: 18000,
        discount: 1800,
        paid: 16200,
        validUntil: addDays(todayKey(), 100),
      },
    ],
    recommendations: [
      {
        id: 'rec-1',
        childId: 'chd-meera',
        psychologistId: 'psy-3',
        programId: 'anxiety-exam-stress',
        tierId: 'child-parent',
        firstSessionDate: sat,
        status: 'open',
        note: 'Meera opened up well. Weekly sessions on managing worry, plus a few sessions with you on exam-time routines, should help before her term exams.',
      },
    ],
    orders: [
      { id: 'ord-1', childId: 'chd-aarav', status: 'paid', item: 'Child + parent package · 12 sessions', date: addDays(fri, -14), method: 'UPI', amount: 16200 },
      { id: 'ord-2', childId: 'chd-aarav', status: 'paid', item: 'First session · new family offer', date: addDays(fri, -18), method: 'UPI', amount: 99 },
      { id: 'ord-3', childId: 'chd-meera', status: 'paid', item: 'First session · new family offer', date: addDays(sat, -2), method: 'Card', amount: 99 },
    ],
  };
}
