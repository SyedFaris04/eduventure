import type { Path } from './mastery'

/**
 * Learning paths: each topic leads to the next, in the order schools teach them (KSSR / KSSM and most curricula).
 * Every topic has questions in content/questions (a test checks), so each step can really be practised.
 * Path ids name the path in i18n (learning.path.<id>). `after` links follow usual school order (a test checks for cycles).
 */
export const SKILL_TREE: Record<string, Path[]> = {
  mathematics: [
    { id: 'number', topics: ['Place value', 'Addition', 'Subtraction', 'Multiplication', 'Division'] },
    { id: 'fractions', after: ['number'], topics: ['Fractions', 'Decimals', 'Percentages', 'Ratio'] },
    { id: 'algebra', after: ['number'], topics: ['Patterns', 'Algebraic expressions', 'Linear equations', 'Linear inequalities', 'Quadratic equations'] },
    { id: 'geometry', after: ['number'], topics: ['Shapes', 'Angles', 'Polygons', 'Circles', "Pythagoras' theorem", 'Trigonometry'] },
    { id: 'data', after: ['fractions'], topics: ['Data handling', 'Statistics', 'Probability'] },
    { id: 'calculus', after: ['algebra'], topics: ['Functions', 'Limits', 'Differentiation', 'Integration'] },
  ],
  science: [
    { id: 'life', topics: ['Living things', 'Cells', 'Human body', 'Nutrition', 'Respiration'] },
    { id: 'plants', after: ['life'], topics: ['Plants', 'Photosynthesis', 'Ecosystems'] },
    { id: 'matter', topics: ['Materials', 'Matter', 'Elements', 'Acids and alkalis'] },
    { id: 'forces', after: ['matter'], topics: ['Forces', 'Motion', 'Energy', 'Electricity'] },
    { id: 'earth', topics: ['Earth', 'Water cycle', 'Space', 'Solar system'] },
  ],
  biology: [
    { id: 'cells', topics: ['Cell membrane', 'Enzymes', 'Respiration', 'Photosynthesis'] },
    { id: 'genes', after: ['cells'], topics: ['Nucleic acids', 'Protein synthesis', 'Genetics', 'Inheritance'] },
  ],
  programming: [{ id: 'code', topics: ['Python basics', 'Code reading', 'Functions', 'Algorithms', 'Data structures'] }],
  english: [{ id: 'words', topics: ['Phonics', 'Spelling', 'Vocabulary', 'Grammar', 'Sentences', 'Punctuation', 'Writing'] }],
}
