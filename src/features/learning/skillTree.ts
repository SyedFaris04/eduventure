import type { Path } from './mastery'

/**
 * Learning paths: each topic leads to the next, in the order schools teach them (KSSR / KSSM and most curricula).
 * Every topic has questions in content/questions (a test checks), so each step can really be practised.
 * Path ids name the path in i18n (learning.path.<id>).
 */
export const SKILL_TREE: Record<string, Path[]> = {
  mathematics: [
    { id: 'number', topics: ['Place value', 'Addition', 'Subtraction', 'Multiplication', 'Division'] },
    { id: 'fractions', topics: ['Fractions', 'Decimals', 'Percentages', 'Ratio'] },
    { id: 'algebra', topics: ['Patterns', 'Algebraic expressions', 'Linear equations', 'Linear inequalities', 'Quadratic equations'] },
    { id: 'geometry', topics: ['Shapes', 'Angles', 'Polygons', 'Circles', "Pythagoras' theorem", 'Trigonometry'] },
    { id: 'data', topics: ['Data handling', 'Statistics', 'Probability'] },
    { id: 'calculus', topics: ['Functions', 'Limits', 'Differentiation', 'Integration'] },
  ],
  science: [
    { id: 'life', topics: ['Living things', 'Cells', 'Human body', 'Nutrition', 'Respiration'] },
    { id: 'plants', topics: ['Plants', 'Photosynthesis', 'Ecosystems'] },
    { id: 'matter', topics: ['Materials', 'Matter', 'Elements', 'Acids and alkalis'] },
    { id: 'forces', topics: ['Forces', 'Motion', 'Energy', 'Electricity'] },
    { id: 'earth', topics: ['Earth', 'Water cycle', 'Space', 'Solar system'] },
  ],
  biology: [
    { id: 'cells', topics: ['Cell membrane', 'Enzymes', 'Respiration', 'Photosynthesis'] },
    { id: 'genes', topics: ['Nucleic acids', 'Protein synthesis', 'Genetics', 'Inheritance'] },
  ],
  programming: [{ id: 'code', topics: ['Python basics', 'Code reading', 'Functions', 'Algorithms', 'Data structures'] }],
  english: [{ id: 'words', topics: ['Phonics', 'Spelling', 'Vocabulary', 'Grammar', 'Sentences', 'Punctuation', 'Writing'] }],
}
