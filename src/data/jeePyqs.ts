/**
 * Imported PYQ dataset from raydas970-hub/jee-main-pyq.
 * Data attribution and licensing: ./JEE_PYQ_ATTRIBUTION.md
 * These records are community-sourced and have not been independently verified
 * against official NTA question-paper PDFs.
 */
export type JEEPyqSubject = "Physics" | "Chemistry" | "Mathematics" | "Other";

export interface JEEPyqQuestion {
  id: string;
  year: number;
  month: string;
  session: string;
  subject: JEEPyqSubject;
  difficulty: string;
  question: string;
  options: string[];
  optionLabels: string[];
  correctAnswerIndex: number;
  explanation: string;
  marks: number;
  metadataInferred: boolean;
}

export const JEE_PYQ_SOURCE_URL = "https://github.com/raydas970-hub/jee-main-pyq";
export const JEE_PYQ_QUESTIONS: JEEPyqQuestion[] = [
  {
    "id": "2016_04_001",
    "year": 2016,
    "month": "April",
    "session": "JEE Main 2016",
    "subject": "Physics",
    "difficulty": "Easy",
    "question": "A body is thrown vertically upward with velocity u. The greatest height h to which it rises is:",
    "options": [
      "u²/2g",
      "u²/g",
      "2u²/g",
      "u/2g"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "Using v² = u² - 2gh, at maximum height v = 0, so h = u²/2g",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2016_04_002",
    "year": 2016,
    "month": "April",
    "session": "JEE Main 2016",
    "subject": "Chemistry",
    "difficulty": "Easy",
    "question": "The oxidation state of nitrogen in NO₂ is:",
    "options": [
      "+2",
      "+4",
      "+3",
      "+5"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "In NO₂, nitrogen has an oxidation state of +4. Using the rule that oxygen is -2, we get: N + 2(-2) = 0, so N = +4",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2016_04_003",
    "year": 2016,
    "month": "April",
    "session": "JEE Main 2016",
    "subject": "Mathematics",
    "difficulty": "Easy",
    "question": "The sum of first n natural numbers is:",
    "options": [
      "n(n+1)/2",
      "n(n-1)/2",
      "n²",
      "n(n+2)/2"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "The sum of first n natural numbers is 1+2+3+...+n = n(n+1)/2",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2016_04_004",
    "year": 2016,
    "month": "April",
    "session": "JEE Main 2016",
    "subject": "Physics",
    "difficulty": "Medium",
    "question": "A projectile is projected at an angle of 45° with velocity 20 m/s. The range is:",
    "options": [
      "20 m",
      "40 m",
      "60 m",
      "80 m"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "Range R = u²sin(2θ)/g = 400×sin(90°)/10 = 400/10 = 40 m (taking g = 10 m/s²)",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2016_04_005",
    "year": 2016,
    "month": "April",
    "session": "JEE Main 2016",
    "subject": "Chemistry",
    "difficulty": "Medium",
    "question": "Which of the following is not a greenhouse gas?",
    "options": [
      "CO₂",
      "CH₄",
      "N₂",
      "N₂O"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 2,
    "explanation": "N₂ (nitrogen gas) makes up about 78% of the atmosphere and is not a greenhouse gas. CO₂, CH₄, and N₂O are all greenhouse gases.",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2017_01_001",
    "year": 2017,
    "month": "January",
    "session": "JEE Main 2017",
    "subject": "Physics",
    "difficulty": "Medium",
    "question": "The escape velocity from Earth's surface is approximately:",
    "options": [
      "5.1 km/s",
      "9.8 km/s",
      "11.2 km/s",
      "15.3 km/s"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 2,
    "explanation": "The escape velocity from Earth is v_e = √(2GM/R) ≈ 11.2 km/s",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2017_01_002",
    "year": 2017,
    "month": "January",
    "session": "JEE Main 2017",
    "subject": "Chemistry",
    "difficulty": "Easy",
    "question": "The hybridization of carbon in CH₄ is:",
    "options": [
      "sp",
      "sp²",
      "sp³",
      "sp³d"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 2,
    "explanation": "In CH₄, carbon forms 4 single bonds with hydrogen atoms, resulting in sp³ hybridization",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2017_01_003",
    "year": 2017,
    "month": "January",
    "session": "JEE Main 2017",
    "subject": "Mathematics",
    "difficulty": "Easy",
    "question": "The derivative of x³ with respect to x is:",
    "options": [
      "3x",
      "3x²",
      "x²",
      "3x³"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "d/dx(x³) = 3x² by the power rule",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2017_01_004",
    "year": 2017,
    "month": "January",
    "session": "JEE Main 2017",
    "subject": "Chemistry",
    "difficulty": "Easy",
    "question": "The pH of a neutral solution at 25°C is:",
    "options": [
      "0",
      "7",
      "14",
      "10"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "At 25°C, a neutral solution has pH = 7, where [H⁺] = [OH⁻] = 10⁻⁷ M",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2017_01_005",
    "year": 2017,
    "month": "January",
    "session": "JEE Main 2017",
    "subject": "Physics",
    "difficulty": "Easy",
    "question": "The SI unit of force is:",
    "options": [
      "Dyne",
      "Newton",
      "Erg",
      "Joule"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "The SI unit of force is Newton (N), where 1 N = 1 kg·m/s²",
    "marks": 4,
    "metadataInferred": false
  },
  {
    "id": "2018_april_001",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Physics",
    "difficulty": "Not specified",
    "question": "What is the value of Planck's constant?",
    "options": [
      "6.626 × 10^-34 J·s",
      "9.109 × 10^-31 kg",
      "3.00 × 10^8 m/s",
      "1.602 × 10^-19 C"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "Planck's constant is a fundamental constant in quantum mechanics that relates energy and frequency.",
    "marks": 0,
    "metadataInferred": true
  },
  {
    "id": "2018_april_002",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Physics",
    "difficulty": "Not specified",
    "question": "Which law explains why oil floats on water?",
    "options": [
      "Boiling Point Elevation",
      "Archimedes' Principle",
      "Ideal Gas Law",
      "Newton's Second Law"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 1,
    "explanation": "Archimedes' principle states that a body submerged in fluid experiences a buoyant force equal to the weight of the fluid displaced by it.",
    "marks": 0,
    "metadataInferred": true
  },
  {
    "id": "2018_april_003",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Other",
    "difficulty": "Not specified",
    "question": "What is the primary product of the photosynthesis process?",
    "options": [
      "Glucose",
      "Oxygen",
      "Carbon Dioxide",
      "Water"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "Photosynthesis converts light energy into chemical energy in the form of glucose, and releases oxygen as a byproduct.",
    "marks": 0,
    "metadataInferred": true
  },
  {
    "id": "2018_april_004",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Chemistry",
    "difficulty": "Not specified",
    "question": "What is the molecular formula of water?",
    "options": [
      "H2O",
      "O2H2",
      "H2O2",
      "HO"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "Water is a chemical compound made of two hydrogen atoms and one oxygen atom.",
    "marks": 0,
    "metadataInferred": true
  },
  {
    "id": "2018_april_005",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Mathematics",
    "difficulty": "Not specified",
    "question": "Which theorem states that the sum of the angles in a triangle is 180 degrees?",
    "options": [
      "Pythagorean Theorem",
      "Thales' Theorem",
      "Triangle Sum Theorem",
      "Heron's Formula"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 2,
    "explanation": "The Triangle Sum Theorem states that the angles in a triangle add up to 180 degrees.",
    "marks": 0,
    "metadataInferred": true
  },
  {
    "id": "2018_april_006",
    "year": 2018,
    "month": "April",
    "session": "JEE Main 2018 · April",
    "subject": "Mathematics",
    "difficulty": "Not specified",
    "question": "What is the derivative of sin(x)?",
    "options": [
      "cos(x)",
      "-sin(x)",
      "tan(x)",
      "sec^2(x)"
    ],
    "optionLabels": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctAnswerIndex": 0,
    "explanation": "The derivative of sin(x) with respect to x is cos(x).",
    "marks": 0,
    "metadataInferred": true
  }
];
