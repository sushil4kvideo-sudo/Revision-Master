export type SubjectId =
  | "physics"
  | "mathematics"
  | "physical-chemistry"
  | "inorganic-chemistry"
  | "organic-chemistry";

export interface Chapter {
  id: string;
  title: string;
}

export interface JeeSubject {
  id: SubjectId;
  title: string;
  shortTitle: string;
  subjectGroup: "Physics" | "Mathematics" | "Chemistry";
  icon: "physics" | "maths" | "chemistry";
  chapters: Chapter[];
}

export const JEE_SUBJECTS: JeeSubject[] = [
  {
    id: "physics",
    title: "Physics",
    shortTitle: "Physics",
    subjectGroup: "Physics",
    icon: "physics",
    chapters: [
      { id: "physics-units-measurements", title: "Units and Measurements" },
      { id: "physics-kinematics", title: "Kinematics" },
      { id: "physics-laws-of-motion", title: "Laws of Motion" },
      { id: "physics-work-energy-power", title: "Work, Energy and Power" },
      { id: "physics-rotational-motion", title: "Rotational Motion" },
      { id: "physics-gravitation", title: "Gravitation" },
      { id: "physics-properties-solids-liquids", title: "Properties of Solids and Liquids" },
      { id: "physics-thermodynamics", title: "Thermodynamics" },
      { id: "physics-kinetic-theory-gases", title: "Kinetic Theory of Gases" },
      { id: "physics-oscillations-waves", title: "Oscillations and Waves" },
      { id: "physics-electrostatics", title: "Electrostatics" },
      { id: "physics-current-electricity", title: "Current Electricity" },
      { id: "physics-magnetic-effects", title: "Magnetic Effects of Current and Magnetism" },
      { id: "physics-emi-ac", title: "Electromagnetic Induction and Alternating Currents" },
      { id: "physics-electromagnetic-waves", title: "Electromagnetic Waves" },
      { id: "physics-optics", title: "Optics" },
      { id: "physics-dual-nature", title: "Dual Nature of Matter and Radiation" },
      { id: "physics-atoms-nuclei", title: "Atoms and Nuclei" },
      { id: "physics-electronic-devices", title: "Electronic Devices" },
      { id: "physics-experimental-skills", title: "Experimental Skills" },
    ],
  },
  {
    id: "mathematics",
    title: "Mathematics",
    shortTitle: "Mathematics",
    subjectGroup: "Mathematics",
    icon: "maths",
    chapters: [
      { id: "maths-sets-relations-functions", title: "Sets, Relations and Functions" },
      { id: "maths-complex-quadratic", title: "Complex Numbers and Quadratic Equations" },
      { id: "maths-matrices-determinants", title: "Matrices and Determinants" },
      { id: "maths-permutations-combinations", title: "Permutations and Combinations" },
      { id: "maths-binomial-theorem", title: "Binomial Theorem and its Simple Applications" },
      { id: "maths-sequence-series", title: "Sequence and Series" },
      { id: "maths-limits-continuity-differentiability", title: "Limit, Continuity and Differentiability" },
      { id: "maths-integral-calculus", title: "Integral Calculus" },
      { id: "maths-differential-equations", title: "Differential Equations" },
      { id: "maths-coordinate-geometry", title: "Co-ordinate Geometry" },
      { id: "maths-three-dimensional-geometry", title: "Three Dimensional Geometry" },
      { id: "maths-vector-algebra", title: "Vector Algebra" },
      { id: "maths-statistics-probability", title: "Statistics and Probability" },
      { id: "maths-trigonometry", title: "Trigonometry" },
    ],
  },
  {
    id: "physical-chemistry",
    title: "Physical Chemistry",
    shortTitle: "Physical",
    subjectGroup: "Chemistry",
    icon: "chemistry",
    chapters: [
      { id: "chemistry-basic-concepts", title: "Some Basic Concepts in Chemistry" },
      { id: "chemistry-atomic-structure", title: "Atomic Structure" },
      { id: "chemistry-thermodynamics", title: "Chemical Thermodynamics" },
      { id: "chemistry-solutions", title: "Solutions" },
      { id: "chemistry-equilibrium", title: "Equilibrium" },
      { id: "chemistry-redox-electrochemistry", title: "Redox Reactions and Electrochemistry" },
      { id: "chemistry-chemical-kinetics", title: "Chemical Kinetics" },
    ],
  },
  {
    id: "inorganic-chemistry",
    title: "Inorganic Chemistry",
    shortTitle: "Inorganic",
    subjectGroup: "Chemistry",
    icon: "chemistry",
    chapters: [
      { id: "chemistry-chemical-bonding", title: "Chemical Bonding and Molecular Structure" },
      { id: "chemistry-periodicity", title: "Classification of Elements and Periodicity in Properties" },
      { id: "chemistry-p-block", title: "p-Block Elements" },
      { id: "chemistry-d-f-block", title: "d- and f-Block Elements" },
      { id: "chemistry-coordination-compounds", title: "Coordination Compounds" },
      { id: "chemistry-practical-principles", title: "Principles Related to Practical Chemistry" },
    ],
  },
  {
    id: "organic-chemistry",
    title: "Organic Chemistry",
    shortTitle: "Organic",
    subjectGroup: "Chemistry",
    icon: "chemistry",
    chapters: [
      { id: "chemistry-purification-characterisation", title: "Purification and Characterisation of Organic Compounds" },
      { id: "chemistry-basic-organic", title: "Some Basic Principles of Organic Chemistry" },
      { id: "chemistry-hydrocarbons", title: "Hydrocarbons" },
      { id: "chemistry-halogen-compounds", title: "Organic Compounds Containing Halogens" },
      { id: "chemistry-oxygen-compounds", title: "Organic Compounds Containing Oxygen" },
      { id: "chemistry-nitrogen-compounds", title: "Organic Compounds Containing Nitrogen" },
      { id: "chemistry-biomolecules", title: "Biomolecules" },
    ],
  },
];
