/* EDUVORA syllabus chapter index.
   Chapter titles are navigation metadata; actual learning content is added separately. */
(() => {
  const commonPhysics = [
    "Units and Measurements","Motion in a Straight Line","Motion in a Plane","Laws of Motion","Work, Energy and Power","System of Particles and Rotational Motion","Gravitation","Mechanical Properties of Solids","Mechanical Properties of Fluids","Thermal Properties of Matter","Thermodynamics","Kinetic Theory","Oscillations","Waves","Electric Charges and Fields","Electrostatic Potential and Capacitance","Current Electricity","Moving Charges and Magnetism","Magnetism and Matter","Electromagnetic Induction","Alternating Current","Electromagnetic Waves","Ray Optics and Optical Instruments","Wave Optics","Dual Nature of Radiation and Matter","Atoms","Nuclei","Semiconductor Electronics"
  ];
  const commonChemistry = [
    "Some Basic Concepts of Chemistry","Structure of Atom","Classification of Elements and Periodicity","Chemical Bonding and Molecular Structure","Chemical Thermodynamics","Equilibrium","Redox Reactions","The p-Block Elements","The d- and f-Block Elements","Coordination Compounds","Organic Chemistry: Basic Principles and Techniques","Hydrocarbons","Haloalkanes and Haloarenes","Alcohols, Phenols and Ethers","Aldehydes, Ketones and Carboxylic Acids","Amines","Biomolecules","Solutions","Electrochemistry","Chemical Kinetics"
  ];
  const math = [
    "Sets","Relations and Functions","Trigonometric Functions","Complex Numbers and Quadratic Equations","Linear Inequalities","Permutations and Combinations","Binomial Theorem","Sequences and Series","Straight Lines","Conic Sections","Introduction to Three-Dimensional Geometry","Limits and Derivatives","Statistics","Probability","Matrices","Determinants","Continuity and Differentiability","Applications of Derivatives","Integrals","Applications of Integrals","Differential Equations","Vector Algebra","Three-Dimensional Geometry","Mathematical Reasoning"
  ];
  const biology = [
    "The Living World","Biological Classification","Plant Kingdom","Animal Kingdom","Morphology of Flowering Plants","Anatomy of Flowering Plants","Structural Organisation in Animals","Cell: The Unit of Life","Biomolecules","Cell Cycle and Cell Division","Transport in Plants","Mineral Nutrition","Photosynthesis in Higher Plants","Respiration in Plants","Plant Growth and Development","Digestion and Absorption","Breathing and Exchange of Gases","Body Fluids and Circulation","Excretory Products and their Elimination","Locomotion and Movement","Neural Control and Coordination","Chemical Coordination and Integration","Sexual Reproduction in Flowering Plants","Human Reproduction","Reproductive Health","Principles of Inheritance and Variation","Molecular Basis of Inheritance","Evolution","Human Health and Disease","Microbes in Human Welfare","Biotechnology: Principles and Processes","Biotechnology and its Applications","Organisms and Populations","Ecosystem","Biodiversity and Conservation"
  ];
  const cetPhysics = ["Vectors","Error Analysis","Motion in a Straight Line","Motion in a Plane","Laws of Motion","Gravitation","Thermal Properties of Matter","Sound","Optics","Electrostatics","Electric Current Through Conductors","Magnetic Effects of Electric Current","Magnetism","Electromagnetic Induction","AC Circuits","Dual Nature of Radiation","Structure of Atoms and Nuclei","Semiconductor Devices"];
  const cetChem = ["Basic Concepts of Chemistry","States of Matter","Structure of Atom","Chemical Bonding","Redox Reactions","Elements of Groups 1 and 2","States of Matter: Gaseous and Liquid State","Adsorption and Colloids","Chemical Thermodynamics","Chemical Equilibrium","Ionic Equilibria","Some Basic Principles of Organic Chemistry","Hydrocarbons","Basic Principles of Metallurgy","p-Block Elements","d- and f-Block Elements","Coordination Compounds","Halogen Derivatives","Alcohols, Phenols and Ethers","Aldehydes, Ketones and Carboxylic Acids","Organic Compounds Containing Nitrogen","Biomolecules","Polymers","Green Chemistry and Nanochemistry"];
  const cetMath = ["Mathematical Logic","Matrices","Trigonometric Functions","Pair of Straight Lines","Vectors","Line and Plane","Linear Programming Problems","Differentiation","Applications of Derivatives","Indefinite Integration","Definite Integration","Application of Definite Integration","Differential Equations","Probability Distribution","Binomial Distribution"];
  const exams = {
    "jee-main": {name:"JEE Main",subjects:{Physics:commonPhysics,Chemistry:commonChemistry,Mathematics:math}},
    "jee-advanced": {name:"JEE Advanced",subjects:{Physics:commonPhysics,Chemistry:commonChemistry,Mathematics:math}},
    "neet-ug": {name:"NEET UG",subjects:{Physics:commonPhysics,Chemistry:commonChemistry,Biology:biology}},
    "mht-cet-pcm": {name:"MHT-CET PCM",subjects:{Physics:cetPhysics,Chemistry:cetChem,Mathematics:cetMath}},
    "mht-cet-pcb": {name:"MHT-CET PCB",subjects:{Physics:cetPhysics,Chemistry:cetChem,Biology:biology}}
  };
  window.EDUVORA_SYLLABUS_CATALOG = {
    exams,
    getExam(id){return exams[id]||null;},
    slug(value){return String(value||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
  };
})();