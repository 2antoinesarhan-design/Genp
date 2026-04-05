import React from 'react';

type CurriculumStage = {
  name: string;
  ageRange: string;
  focus: string;
  subjects: string[];
};

const curriculum: CurriculumStage[] = [
  {
    name: 'Early Childhood Care & Development (ECCDE)',
    ageRange: 'Ages 3–5',
    focus: 'Play-based learning, social skills, numeracy and literacy readiness.',
    subjects: ['Language Development', 'Numbers & Counting', 'Creative Arts', 'Health Habits', 'Social Norms'],
  },
  {
    name: 'Lower Basic (Primary 1–3)',
    ageRange: 'Ages 6–8',
    focus: 'Foundational literacy, numeracy, moral values, and national identity.',
    subjects: ['English Studies', 'Mathematics', 'Nigerian Language', 'Basic Science & Technology', 'Religion & National Values'],
  },
  {
    name: 'Middle Basic (Primary 4–6)',
    ageRange: 'Ages 9–11',
    focus: 'Stronger problem solving, communication, and civic awareness.',
    subjects: ['English Studies', 'Mathematics', 'Basic Science', 'Civic Education', 'Cultural & Creative Arts'],
  },
  {
    name: 'Upper Basic (JSS1–JSS3)',
    ageRange: 'Ages 12–14',
    focus: 'Preparation for BECE examinations and skill exploration.',
    subjects: ['English Language', 'Mathematics', 'Basic Science', 'Basic Technology', 'Business Studies', 'Computer Studies'],
  },
  {
    name: 'Senior Secondary (SSS1–SSS3)',
    ageRange: 'Ages 15–17',
    focus: 'Career pathways and WAEC/NECO/JAMB readiness.',
    subjects: ['Core: English, Mathematics, Civic Education', 'Science/Arts/Commercial electives', 'Entrepreneurship', 'ICT'],
  },
];

const features = [
  'Student portal for classwork, assignments, and progress tracking',
  'Teacher dashboard for lesson planning and grading',
  'Parent access for attendance, fees, and report cards',
  'Nigerian term structure (First, Second, Third term) with calendars',
  'WAEC/NECO/JAMB practice tests and CBT mode',
  'Local payment options (Paystack/Flutterwave) and offline-friendly notes',
];

export default function App() {
  return (
    <main className="min-h-screen px-6 py-10 md:px-16 md:py-14">
      <section className="mx-auto max-w-5xl rounded-3xl border border-neutral-200 bg-white p-8 shadow-xl shadow-neutral-200/60 md:p-12">
        <p className="label-micro">Nigerian eSchool starter</p>
        <h1 className="mt-3 text-3xl md:text-5xl">Build your Nigerian Curriculum eSchool Website</h1>
        <p className="mt-4 max-w-3xl text-neutral-600 md:text-base">
          This starter page gives you a clear structure for an eSchool platform aligned with Nigeria&apos;s basic and secondary
          education curriculum.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {features.map((feature) => (
            <article key={feature} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-sm font-semibold text-neutral-700">{feature}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-5xl">
        <h2 className="text-2xl md:text-3xl">Curriculum structure overview</h2>
        <div className="mt-5 space-y-4">
          {curriculum.map((stage) => (
            <article key={stage.name} className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <h3 className="text-lg">{stage.name}</h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{stage.ageRange}</p>
              </div>
              <p className="mt-3 text-sm text-neutral-600">{stage.focus}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {stage.subjects.map((subject) => (
                  <li key={subject} className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700">
                    {subject}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-5xl rounded-3xl border border-neutral-200 bg-neutral-900 p-8 text-white md:p-10">
        <h2 className="text-2xl">Next step</h2>
        <p className="mt-2 text-sm text-neutral-300 md:text-base">
          If you want, I can help you add student registration, class timetable, CBT exams, and school fee management in the
          next version.
        </p>
      </section>
    </main>
  );
}
