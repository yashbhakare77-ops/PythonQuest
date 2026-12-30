// Compact helpers for authoring Python Quest curriculum modules cleanly.
// Ensures consistent structure for dynamic levels, scrolls, MCQs, and milestone exams.

export function q(id, question, options, correctIndex, explanation, difficulty = 'Beginner', xp = 25) {
  return { id, question, options, correctIndex, explanation, difficulty, xp };
}

export function lvl({
  n,
  title,
  diff = 'Beginner',
  xp = 50,
  objective,
  intro,
  detail,
  syntax,
  code,
  output,
  exampleTitle = 'Example from Notes',
  pitfall,
  proTip,
  realWorld,
  takeaways,
  questions,
}) {
  return {
    number: n,
    title,
    difficulty: diff,
    xp,
    objective,
    scroll: {
      sections: [
        { heading: 'Ancient Lore & Concept', body: intro },
        ...(detail ? [{ heading: 'Deeper Understanding', body: detail }] : []),
      ],
      syntax: syntax || '',
      examples: code ? [{ title: exampleTitle, code, output }] : [],
      pitfall: pitfall || '',
      proTip: proTip || '',
      realWorld: realWorld || '',
      takeaways: takeaways || [],
    },
    questions,
  };
}

// Dynamically generates Milestone Examinations in blocks of `size` (default: 10 levels).
// Supports any flexible number of levels (e.g., 10, 20, 25, 30, 50) without hardcoding 20!
export function buildMilestones(kingdom, chunkSize = 10) {
  const milestones = [];
  const total = kingdom.levels.length;
  const banks = kingdom.examBanks || {};

  for (let startIdx = 0; startIdx < total; startIdx += chunkSize) {
    const slice = kingdom.levels.slice(startIdx, startIdx + chunkSize);
    const index = Math.floor(startIdx / chunkSize) + 1;
    const startLevel = slice[0].number;
    const endLevel = slice[slice.length - 1].number;
    const id = `${kingdom.id}:m${index}`;

    let examQuestions = banks[index] || [];
    if (examQuestions.length < 10) {
      const pool = slice.flatMap((l) => l.questions.map((qq) => ({ ...qq, sourceLevel: l.number })));
      const needed = 10 - examQuestions.length;
      examQuestions = [...examQuestions, ...pool.slice(0, needed)];
    }

    milestones.push({
      id,
      kingdomId: kingdom.id,
      index,
      title: `Milestone ${index}: Levels ${startLevel}–${endLevel}`,
      rewardTitle: `${kingdom.name} — Tome ${index} (Lv ${startLevel}–${endLevel})`,
      startLevel,
      endLevel,
      levels: slice,
      requiredScore: examQuestions.length, // Strict 10/10 mastery!
      examQuestions: examQuestions.slice(0, 10),
    });
  }
  return milestones;
}
