// Built-in educational articles and pregnancy milestones (general information, not medical advice).
const ARTICLES = [
  { id: 'cycle-basics', tag: 'Cycle', title: 'Understanding your menstrual cycle',
    summary: 'What happens in each phase of the cycle and what is normal.',
    body: [
      'A menstrual cycle is counted from the first day of one period to the first day of the next. For most adults it lasts between 21 and 35 days, and it is common for it to change a little from month to month.',
      'The cycle has four phases. During the period, the lining of the uterus is shed. In the follicular phase, the body prepares an egg. Ovulation is when the egg is released, usually about 14 days before the next period. The luteal phase follows, and if pregnancy does not happen, the next period starts.',
      'Keeping a record of your periods helps you notice changes. See a health worker if your periods stop for more than three months, are very painful, last longer than seven days, or are very heavy.'
    ] },
  { id: 'taboos-nepal', tag: 'Nepal', title: 'Menstrual taboos in Nepal',
    summary: 'Chhaupadi and other restrictions, why they are harmful, and what the law says.',
    body: [
      'In some parts of Nepal, people who are menstruating are still kept away from the kitchen, temples, family members or school. In its most extreme form, chhaupadi, they are made to sleep in a separate hut or shed.',
      'These practices can be dangerous. People have suffered from cold, snake bites, smoke and attacks while sleeping outside, and missing school or work harms education and income. Being treated as impure also affects confidence and mental health.',
      'The Supreme Court of Nepal banned chhaupadi in 2005, and since 2018 forcing someone into the practice has been a criminal offence. Menstruation is a normal body process. Families, teachers and community leaders can help by talking openly about it and supporting people during their periods.'
    ] },
  { id: 'hygiene', tag: 'Hygiene', title: 'Menstrual hygiene at home and school',
    summary: 'Choosing and using pads, cloth, cups, and keeping clean.',
    body: [
      'Pads, reusable cloth pads, tampons and menstrual cups are all safe when used correctly. Change pads or cloth every four to six hours, or more often on heavy days.',
      'Reusable cloth should be washed with soap and clean water and dried in sunlight, which helps kill germs. Do not hide cloth to dry in dark, damp places.',
      'Wash your hands before and after changing, and wash the genital area with plain water. Strong soaps and douching are not needed and can cause irritation.'
    ] },
  { id: 'pain', tag: 'Health', title: 'Period pain: what helps and when to seek care',
    summary: 'Simple ways to ease cramps, and warning signs to watch for.',
    body: [
      'Mild cramps in the lower belly are common during the first days of a period. A warm water bottle, gentle exercise, rest and warm drinks can help.',
      'Pain relief medicine from a pharmacy can be used as directed on the packet. Ask a pharmacist or health worker which is right for you.',
      'See a health worker if pain stops you from doing daily activities, gets worse over time, or comes with fever, unusual discharge or very heavy bleeding.'
    ] },
  { id: 'fertility', tag: 'Fertility', title: 'Fertile window and family planning',
    summary: 'How the fertile window is estimated and its limits.',
    body: [
      'Pregnancy is most likely in the five days before ovulation and on the day of ovulation. Ivy Flow estimates this window from your past cycles.',
      'Calendar estimates are less accurate when cycles are irregular, so they should not be relied on alone to prevent pregnancy. Health posts in Nepal offer free family planning advice and methods.'
    ] },
  { id: 'pregnancy-care', tag: 'Pregnancy', title: 'Antenatal care in Nepal',
    summary: 'Why check-ups matter and what services are free.',
    body: [
      'Regular check-ups during pregnancy help find and treat problems early. Health workers usually recommend at least four antenatal visits, with the first as early as possible.',
      'Government health facilities in Nepal provide antenatal care and support for giving birth at a health facility. Ask your FCHV or local health post about the services near you.',
      'Go to a health facility straight away if you have heavy bleeding, severe headache, blurred vision, fits, high fever or reduced baby movement.'
    ] }
];

// Pregnancy milestones by week (general guidance).
const MILESTONES = [
  { from: 1,  to: 4,  text: 'Fertilisation and implantation happen. Many people do not know they are pregnant yet.' },
  { from: 5,  to: 8,  text: 'The heart begins to beat and major organs start forming. Nausea and tiredness are common. Book your first antenatal visit.' },
  { from: 9,  to: 12, text: 'The baby is about the size of a lime. Take iron and folic acid as advised by your health worker.' },
  { from: 13, to: 16, text: 'Second trimester begins. Many people feel more energy and less nausea.' },
  { from: 17, to: 20, text: 'You may start to feel the baby move. An ultrasound scan is often done around this time.' },
  { from: 21, to: 24, text: 'The baby can hear sounds. Keep attending check-ups and eat a balanced diet.' },
  { from: 25, to: 28, text: 'Third trimester begins at week 28. Watch for swelling, headaches or blurred vision and report them.' },
  { from: 29, to: 32, text: 'The baby is gaining weight quickly. Rest on your side and plan where you will give birth.' },
  { from: 33, to: 36, text: 'Prepare a bag for the birth and arrange transport to the health facility.' },
  { from: 37, to: 40, text: 'The baby is full term. Go to the health facility when labour starts or if your waters break.' },
  { from: 41, to: 42, text: 'Past the due date. Your health worker will check on you and the baby more often.' }
];

const EMERGENCY = [
  { name: 'Ambulance', detail: 'Medical emergency', phone: '102' },
  { name: 'Police', detail: 'Emergency and safety', phone: '100' },
  { name: 'Fire brigade', detail: 'Fire emergency', phone: '101' },
  { name: 'Child Helpline', detail: 'Free, nationwide', phone: '1098' },
  { name: 'Women\'s helpline', detail: 'National Women Commission, violence against women', phone: '1145' }
];

const SYMPTOMS = ['Cramps', 'Headache', 'Mood changes', 'Fatigue', 'Bloating', 'Back pain', 'Acne', 'Heavy flow'];
