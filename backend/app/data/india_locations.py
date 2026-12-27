"""
Canonical list of all 28 Indian States and 8 Union Territories,
plus problem-based worker support categories (English + Hindi labels).
"""

INDIA_STATES = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
]

INDIA_UNION_TERRITORIES = [
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
]

ALL_STATES_AND_UTS = INDIA_STATES + INDIA_UNION_TERRITORIES

SUPPORT_CATEGORIES = [
    {"id": "labour_office", "label": "Labour Departments & Grievance", "label_hi": "श्रम विभाग और शिकायत"},
    {"id": "legal_aid", "label": "Legal Aid & DLSA / SLSA", "label_hi": "मुफ्त कानूनी सहायता"},
    {"id": "women_support", "label": "Women Protection & Support", "label_hi": "महिला सुरक्षा और सहायता"},
    {"id": "child_protection", "label": "Child Protection Services", "label_hi": "बाल सुरक्षा सेवाएँ"},
    {"id": "emergency", "label": "Police & Emergency", "label_hi": "पुलिस और आपातकाल"},
    {"id": "government_scheme", "label": "Welfare Boards & Schemes", "label_hi": "कल्याण बोर्ड और योजनाएँ"},
    {"id": "migrant_support", "label": "Migrant Worker Support & Shelters", "label_hi": "प्रवासी श्रमिक सहायता"},
    {"id": "verified_ngo", "label": "Verified NGOs", "label_hi": "सत्यापित एनजीओ"},
]

# Search-by-problem shortcuts mapped to categories + search tokens
PROBLEM_SHORTCUTS = [
    {"id": "unpaid_wages", "label": "Unpaid Wages / Salary", "label_hi": "बकाया वेतन", "category": "labour_office", "query": "wage"},
    {"id": "workplace_accident", "label": "Unsafe Work / Accident", "label_hi": "कार्यस्थल दुर्घटना", "category": "labour_office", "query": "labour"},
    {"id": "legal_help", "label": "Need Free Lawyer", "label_hi": "मुफ्त वकील चाहिए", "category": "legal_aid", "query": "legal"},
    {"id": "women_safety", "label": "Harassment / Women Safety", "label_hi": "महिला उत्पीड़न / सुरक्षा", "category": "women_support", "query": "women"},
    {"id": "child_safety", "label": "Child Labour / Abuse", "label_hi": "बाल श्रम / सुरक्षा", "category": "child_protection", "query": "child"},
    {"id": "danger_now", "label": "Emergency / Danger Now", "label_hi": "तुरंत खतरा / पुलिस", "category": "emergency", "query": "112"},
    {"id": "migrant_help", "label": "Migrant / e-Shram Help", "label_hi": "प्रवासी / ई-श्रम", "category": "migrant_support", "query": "e-shram"},
    {"id": "online_fraud", "label": "Online Fraud / Cyber", "label_hi": "ऑनलाइन धोखाधड़ी", "category": "government_scheme", "query": "cyber"},
]
