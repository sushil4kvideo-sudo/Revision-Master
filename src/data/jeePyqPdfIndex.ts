export type PyqSubject = "Physics" | "Chemistry" | "Mathematics";

export interface PyqChapterEntry {
  subject: PyqSubject;
  title: string;
  questionCount: number;
  years: number[];
  questionBankUrl: string;
}

type RawChapter = [title: string, slug: string, count: number, years?: number[]];
const DEFAULT_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];

const RAW: Record<PyqSubject, RawChapter[]> = {
  Physics: [
    ["Experimental Skills","SwSM_FTXu2",58],
    ["Electromagnetic Waves","41Yrmy5XIU",133],
    ["Friction","ab1iCTisFp",41],
    ["Centre of Mass & Linear Momentum","2oXsZm8arn",54],
    ["Rectilinear Motion","i2BHcLdDuu",103],
    ["Elasticity","_VNSEnydzi",91],
    ["Units, Dimensions & Errors","bDcy-R2_nZ",167],
    ["Electrostatics II: Potential & Capacitance","Sw3rK3I_7A",168],
    ["Simple Harmonic Motion","Q_RFp8zOsQ",125],
    ["Heat Transfer","bvabLsv_Nm",27,[2020,2021,2022,2023,2025,2026]],
    ["Thermometry & Calorimetry","YHVv0Uclcj",48],
    ["Collision","4etlHaBo-i",40],
    ["Thermodynamics","tCMD5FFKd7",146],
    ["Surface Tension","EQstk44lXY",50],
    ["Mechanical Waves","I9F0W6wejY",61],
    ["Electromagnetic Induction","mbytTEXU7i",115],
    ["Kinetic Theory of Gases","TN5iyo3Fhz",130],
    ["Gravitation","ApDpMURCUE",157],
    ["Rotational Motion","XwKxbZvK_6",172],
    ["Semiconductors & Electronic Devices","BPv6jnzyHl",158],
    ["Fluid Mechanics","cX37TRxLBc",86],
    ["Work, Energy & Power","LAftZdOFJu",101],
    ["Wave Optics","zUemTS-eGH",132],
    ["Moving Charges & Magnetism","Xgbqjg3IdC",191],
    ["Sound Waves","aHZTthRlOE",36],
    ["Projectile Motion & Relative Motion","6Ka8FaTAtb",83],
    ["Vectors","QEYwgSCqxr",41],
    ["Magnetism & Matter","WdWDLkx0dF",55],
    ["Atomic Physics","l364JYe4WE",106],
    ["Dual Nature of Radiation & Matter","Y8-P2m-MEV",148],
    ["Nuclear Physics","R08xAg5bgx",114],
    ["Current Electricity","pBYiCdE4Jv",238],
    ["Alternating Current","t523XjN-NV",133],
    ["Ray Optics","3kybNTk1N4",196],
    ["Newton's Laws of Motion","Guky3bc4g5",65],
    ["Electrostatics I: Charges, Field & Gauss's Law","DHPjRi3KHM",145],
    ["Circular Motion","T3ftQ3IiZX",66],
  ],
  Chemistry: [
    ["Ionic Equilibrium","u1YQupAOha",96],
    ["Coordination Compounds","VE0pSQfnnX",244],
    ["Chemical Equilibrium","C0jTcNROGt",81],
    ["Practical Organic Chemistry","09zjA4OnSd",35],
    ["d & f Block Elements","8TYMP6FwCx",169],
    ["Polymers","7vwBmK40hA",46,[2020,2021,2022,2023,2025]],
    ["Chemical Thermodynamics","9ybrRl3zw1",161],
    ["Carboxylic Acids & Their Derivatives","ZnvmdSs40D",21,[2021,2022,2023,2024,2025,2026]],
    ["Environmental Chemistry","R4W6K8Y6i2",16,[2020,2021,2022,2023]],
    ["p-Block Elements: Part I (Group 13 & 14)","tzrNfByoo_",57],
    ["Nuclear & Radiochemistry","e64pcVwYPn",10,[2020,2021,2022,2023,2024,2025]],
    ["Solutions & Colligative Properties","qJRdiedrxR",150],
    ["Hydrocarbons: Alkenes & Alkynes","a8e92hkIyD",45],
    ["Aldehydes & Ketones","fQL2sv4wrN",70],
    ["Alcohols, Phenols & Ethers","hrgSNlf1s7",65],
    ["Solid State","3OmrYUmKe7",44,[2020,2021,2022,2023,2024]],
    ["Hydrocarbons: Aromatic (Arenes)","gP7tLmA63M",51],
    ["Chemical Kinetics","yXmm1clEWT",147],
    ["p-Block Elements: Part II (Group 15-18)","v_En3NRkmO",103],
    ["Chemical Bonding & Molecular Structure","MXmP0voIGz",203],
    ["Amines & Diazonium Salts","80qYkwAL-J",154],
    ["Atomic Structure","cX2VtEp6g4",169],
    ["Metallurgy","rBggrkAA50",84,[2020,2021,2022,2023,2024]],
    ["General Organic Chemistry (GOC)","c7ctZUTfXQ",156],
    ["Halogen Derivatives: Haloalkanes & Haloarenes","8NXBNHMETH",69],
    ["Periodic Table & Periodicity","i44HRmfXUc",122],
    ["Carbohydrates & Biomolecules","bfRFkICa3K",141],
    ["Mole Concept & Stoichiometry","VY7YCgFkrT",201],
    ["Qualitative Analysis: Salt Analysis","xF72POdsQa",77],
    ["Electrochemistry","R3NkShEULb",165],
    ["Hydrogen & s-Block Elements","-gTVK-x3h_",134,[2020,2021,2022,2023,2024]],
    ["Surface Chemistry","LNGt__WtCs",82,[2020,2021,2022,2023]],
    ["Hydrocarbons: Alkanes","Chk_UmxYrW",29],
    ["Chemistry in Everyday Life","0-y9DYHl6k",53,[2020,2021,2022,2023]],
    ["Redox Reactions","gQxKmrFE4Y",86],
    ["Purification & Characterisation of Organic Compounds","-tRrOU8E7C",123],
  ],
  Mathematics: [
    ["Definite Integration","0nM4bwJZPQ",223],
    ["Statistics","NYI1_LcjfX",104],
    ["Relations & Functions (Basic)","LiRAUyp2w7",137],
    ["Circles","MfR3RrCJsL",117],
    ["Trigonometric Ratios & Identities","ZUClHQtfoh",63],
    ["Trigonometric Equations","E6HMkpE2DL",48],
    ["Applications of Derivatives","YaoLPbzT2h",153],
    ["Functions (Advanced)","1cGLQQd7QJ",71],
    ["Continuity & Differentiability","OOIYTxRI-O",94],
    ["Differentiation","B_Q9xmelxq",38,[2020,2021,2022,2023,2024,2026]],
    ["Three Dimensional Geometry","920dOa2JTK",297],
    ["Area Under Curves","OTO2EpxQ_C",136],
    ["Parabola","ib3sYzEjmH",104],
    ["Hyperbola","UftmvW4SmU",62],
    ["Binomial Theorem","SqgoEoemni",196],
    ["Limits","-8jhEP_hq9",110],
    ["Inverse Trigonometric Functions","8iDg8daqyf",94],
    ["Straight Lines","sPIejZV3bT",123],
    ["Sequences & Series","P1Ku8F4KYG",246],
    ["Determinants","An0dP5O2Xi",188],
    ["Quadratic Equations & Polynomial Inequalities","Qw8UDZbNQr",128],
    ["Differential Equations","0bEJptnXIw",202],
    ["Matrices","Hb2pzo93u9",111],
    ["Ellipse","DY7nrL7c3B",100],
    ["Permutations & Combinations","YRE8-GxhRB",162],
    ["Sets","cxVsMYuyrt",39],
    ["Vectors","fbWO734pRG",212],
    ["Indefinite Integration","xNm4aa35rR",60],
    ["Probability: Basic","DXXJXcyQ5p",78],
    ["Complex Numbers","bu1xIna81_",161],
    ["Probability: Advanced","cKA3j1dRj3",97],
  ],
};

export const JEE_PYQ_CHAPTERS: PyqChapterEntry[] = (
  Object.entries(RAW) as [PyqSubject, RawChapter[]][]
).flatMap(([subject, rows]) =>
  rows.map(([title, slug, questionCount, years]) => ({
    subject,
    title,
    questionCount,
    years: years ?? [...DEFAULT_YEARS],
    questionBankUrl: `https://prepwiser.in/learn/chapter/${slug}/questions`,
  })),
);

export const JEE_PYQ_COUNTS_BY_SUBJECT: Record<PyqSubject, number> = {
  Physics: 0,
  Chemistry: 0,
  Mathematics: 0,
};

for (const chapter of JEE_PYQ_CHAPTERS) {
  JEE_PYQ_COUNTS_BY_SUBJECT[chapter.subject] += chapter.questionCount;
}

export const JEE_PYQ_TOTAL = Object.values(JEE_PYQ_COUNTS_BY_SUBJECT).reduce(
  (total, count) => total + count,
  0,
);
