import {
  getAllPyqProgress,
  getAllPyqQuestions,
  type PyqSubject,
} from "./jeePyqOffline";

const PDF_CHAPTERS_BY_JEE_CHAPTER: Record<string, string[]> = {
  "physics-units-measurements": ["Units, Dimensions & Errors"],
  "physics-kinematics": ["Rectilinear Motion", "Projectile Motion & Relative Motion", "Circular Motion", "Vectors"],
  "physics-laws-of-motion": ["Newton's Laws of Motion", "Friction"],
  "physics-work-energy-power": ["Work, Energy & Power", "Collision"],
  "physics-rotational-motion": ["Rotational Motion", "Centre of Mass & Linear Momentum"],
  "physics-gravitation": ["Gravitation"],
  "physics-properties-solids-liquids": ["Elasticity", "Fluid Mechanics", "Surface Tension", "Heat Transfer", "Thermometry & Calorimetry"],
  "physics-thermodynamics": ["Thermodynamics"],
  "physics-kinetic-theory-gases": ["Kinetic Theory of Gases"],
  "physics-oscillations-waves": ["Simple Harmonic Motion", "Mechanical Waves", "Sound Waves"],
  "physics-electrostatics": ["Electrostatics I: Charges, Field & Gauss's Law", "Electrostatics II: Potential & Capacitance"],
  "physics-current-electricity": ["Current Electricity"],
  "physics-magnetic-effects": ["Moving Charges & Magnetism", "Magnetism & Matter"],
  "physics-emi-ac": ["Electromagnetic Induction", "Alternating Current"],
  "physics-electromagnetic-waves": ["Electromagnetic Waves"],
  "physics-optics": ["Ray Optics", "Wave Optics"],
  "physics-dual-nature": ["Dual Nature of Radiation & Matter"],
  "physics-atoms-nuclei": ["Atomic Physics", "Nuclear Physics"],
  "physics-electronic-devices": ["Semiconductors & Electronic Devices"],
  "physics-experimental-skills": ["Experimental Skills"],

  "maths-sets-relations-functions": ["Sets", "Relations & Functions (Basic)", "Functions (Advanced)"],
  "maths-complex-quadratic": ["Complex Numbers", "Quadratic Equations & Polynomial Inequalities"],
  "maths-matrices-determinants": ["Matrices", "Determinants"],
  "maths-permutations-combinations": ["Permutations & Combinations"],
  "maths-binomial-theorem": ["Binomial Theorem"],
  "maths-sequence-series": ["Sequences & Series"],
  "maths-limits-continuity-differentiability": ["Limits", "Continuity & Differentiability", "Differentiation", "Applications of Derivatives"],
  "maths-integral-calculus": ["Definite Integration", "Indefinite Integration", "Area Under Curves"],
  "maths-differential-equations": ["Differential Equations"],
  "maths-coordinate-geometry": ["Straight Lines", "Circles", "Parabola", "Ellipse", "Hyperbola"],
  "maths-three-dimensional-geometry": ["Three Dimensional Geometry"],
  "maths-vector-algebra": ["Vectors"],
  "maths-statistics-probability": ["Statistics", "Probability: Basic", "Probability: Advanced"],
  "maths-trigonometry": ["Trigonometric Ratios & Identities", "Trigonometric Equations", "Inverse Trigonometric Functions"],

  "chemistry-basic-concepts": ["Mole Concept & Stoichiometry"],
  "chemistry-atomic-structure": ["Atomic Structure"],
  "chemistry-chemical-bonding": ["Chemical Bonding & Molecular Structure"],
  "chemistry-thermodynamics": ["Chemical Thermodynamics"],
  "chemistry-solutions": ["Solutions & Colligative Properties"],
  "chemistry-equilibrium": ["Chemical Equilibrium", "Ionic Equilibrium"],
  "chemistry-redox-electrochemistry": ["Redox Reactions", "Electrochemistry"],
  "chemistry-chemical-kinetics": ["Chemical Kinetics"],
  "chemistry-periodicity": ["Periodic Table & Periodicity"],
  "chemistry-p-block": ["p-Block Elements: Part I (Group 13 & 14)", "p-Block Elements: Part II (Group 15-18)"],
  "chemistry-d-f-block": ["d & f Block Elements"],
  "chemistry-coordination-compounds": ["Coordination Compounds"],
  "chemistry-purification-characterisation": ["Purification & Characterisation of Organic Compounds"],
  "chemistry-basic-organic": ["General Organic Chemistry (GOC)"],
  "chemistry-hydrocarbons": ["Hydrocarbons: Alkanes", "Hydrocarbons: Alkenes & Alkynes", "Hydrocarbons: Aromatic (Arenes)"],
  "chemistry-halogen-compounds": ["Halogen Derivatives: Haloalkanes & Haloarenes"],
  "chemistry-oxygen-compounds": ["Alcohols, Phenols & Ethers", "Aldehydes & Ketones", "Carboxylic Acids & Their Derivatives"],
  "chemistry-nitrogen-compounds": ["Amines & Diazonium Salts"],
  "chemistry-biomolecules": ["Carbohydrates & Biomolecules"],
  "chemistry-practical-principles": ["Practical Organic Chemistry", "Qualitative Analysis: Salt Analysis"],
};

export interface JEEPracticeCounts {
  totalSolved: number;
  bySubject: Record<PyqSubject, number>;
  byChapter: Record<string, number>;
}

export async function getJEEPracticeCounts(): Promise<JEEPracticeCounts> {
  const [questions, progress] = await Promise.all([
    getAllPyqQuestions(),
    getAllPyqProgress(),
  ]);
  const solvedIds = new Set(
    progress
      .filter(item => item.checked && item.selectedAnswer.trim().length > 0)
      .map(item => item.id),
  );
  const bySubject: Record<PyqSubject, number> = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
  };
  const byChapter: Record<string, number> = {};
  const normalizeTitle = (value: string) => value
    .toLocaleLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .join(" ");
  const titleToChapterIds = new Map<string, string[]>();

  for (const [chapterId, titles] of Object.entries(PDF_CHAPTERS_BY_JEE_CHAPTER)) {
    byChapter[chapterId] = 0;
    for (const title of titles) {
      const key = normalizeTitle(title);
      const ids = titleToChapterIds.get(key) || [];
      ids.push(chapterId);
      titleToChapterIds.set(key, ids);
    }
  }

  for (const question of questions) {
    if (!solvedIds.has(question.id)) continue;
    bySubject[question.subject] += 1;
    const matchingChapterIds = titleToChapterIds.get(normalizeTitle(question.chapter)) || [];
    for (const chapterId of matchingChapterIds) {
      byChapter[chapterId] = (byChapter[chapterId] || 0) + 1;
    }
  }

  return {
    totalSolved: Object.values(bySubject).reduce((total, count) => total + count, 0),
    bySubject,
    byChapter,
  };
}
