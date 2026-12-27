export const EXPENSE_CATEGORIES = [
  {
    name: "HOUSING",
    items: ["Rent", "Electricity", "Water"],
  },
  {
    name: "FOOD",
    items: ["Groceries", "Vegetables", "Milk", "Cooking gas"],
  },
  {
    name: "FAMILY",
    items: ["Family support", "Children's education", "Medical"],
  },
  {
    name: "TRAVEL",
    items: ["Transport", "Fuel"],
  },
  {
    name: "PERSONAL",
    items: ["Mobile", "Personal expenses"],
  },
];

export const SKILL_WORK_OPTIONS = {
  Masonry: [
    "Small wall repair",
    "Brick work",
    "Plastering assistance",
    "Construction repair",
  ],

  Plastering: [
    "Wall plastering",
    "Plaster repair",
    "Construction finishing",
  ],

  Painting: [
    "Room painting",
    "Wall touch-up",
    "Small repainting jobs",
  ],

  Carpentry: [
    "Furniture repair",
    "Door repair",
    "Woodwork assistance",
  ],

  "Electrical work": [
    "Basic electrical repair",
    "Fan installation",
    "Light installation",
  ],

  Plumbing: [
    "Pipe repair",
    "Tap replacement",
    "Basic plumbing maintenance",
  ],

  Welding: [
    "Gate repair",
    "Metal repair",
    "Welding assistance",
  ],

  Driving: [
    "Local driving work",
    "Delivery driving",
    "Transport assistance",
  ],

  Tailoring: [
    "Clothing alterations",
    "Basic stitching",
    "Tailoring assistance",
  ],

  Cooking: [
    "Home cooking",
    "Small event cooking",
    "Kitchen assistance",
  ],

  Cleaning: [
    "House cleaning",
    "Office cleaning",
    "Deep cleaning assistance",
  ],

  Other: [
    "Local service work",
    "Part-time assistance",
    "Small independent jobs",
  ],
};

export const SKILLS = Object.keys(SKILL_WORK_OPTIONS);