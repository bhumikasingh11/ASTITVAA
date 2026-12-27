/**
 * ASTITVA - Know Your Rights Dataset
 * 
 * STRICT LEGAL SOURCE POLICY:
 * Only verified official Government of India sources (India Code, CyberCrime Portal, NALSA, India.gov.in).
 * No invented laws, section numbers, or external blogs.
 */

export const rightsCategories = [
  {
    id: "workers",
    title: "WORKERS & EMPLOYMENT",
    description: "Wages, workplace issues, safety and exploitation",
    icon: "💼",
    situations: [
      { id: "unpaid-wages", label: "Unpaid wages" },
      { id: "wage-dispute", label: "Wage/payment dispute" },
      { id: "workplace-safety", label: "Workplace safety concern" },
      { id: "forced-bonded-labour", label: "Forced/bonded labour" },
      { id: "workplace-harassment", label: "Workplace harassment" },
      { id: "employment-exploitation", label: "Employment-related exploitation" },
      { id: "other-worker-issue", label: "Other worker-related issue" }
    ]
  },
  {
    id: "women",
    title: "WOMEN & SAFETY",
    description: "Safety, harassment, domestic violence and related concerns",
    icon: "🛡️",
    situations: [
      { id: "sexual-harassment", label: "Sexual harassment" },
      { id: "workplace-sexual-harassment", label: "Workplace sexual harassment" },
      { id: "stalking", label: "Stalking" },
      { id: "domestic-violence", label: "Domestic violence" },
      { id: "dowry-concern", label: "Dowry-related concern" },
      { id: "threats", label: "Threats" },
      { id: "online-harassment", label: "Online harassment" },
      { id: "other-safety-concern", label: "Other safety concern" }
    ]
  },
  {
    id: "children",
    title: "CHILDREN & PROTECTION",
    description: "Child safety, child labour, abuse and protection",
    icon: "👶",
    situations: [
      { id: "child-labour", label: "Child labour" },
      { id: "child-marriage", label: "Child marriage" },
      { id: "child-abuse", label: "Child abuse" },
      { id: "child-sexual-abuse", label: "Child sexual abuse" },
      { id: "child-exploitation", label: "Child exploitation" },
      { id: "other-child-concern", label: "Other child protection concern" }
    ]
  },
  {
    id: "abuse",
    title: "ABUSE, VIOLENCE & EXPLOITATION",
    description: "Violence, exploitation, trafficking and abuse",
    icon: "⚖️",
    situations: [
      { id: "domestic-abuse", label: "Domestic abuse" },
      { id: "physical-violence", label: "Physical violence" },
      { id: "sexual-abuse", label: "Sexual abuse" },
      { id: "trafficking-exploitation", label: "Human trafficking / exploitation" },
      { id: "forced-bonded-labour-abuse", label: "Forced/bonded labour" },
      { id: "threats-abuse", label: "Threats" },
      { id: "other-abuse-concern", label: "Other abuse/violence concern" }
    ]
  },
  {
    id: "cyber",
    title: "CYBER & DIGITAL SAFETY",
    description: "Online fraud, harassment, identity misuse and cyber safety",
    icon: "🌐",
    situations: [
      { id: "cyber-harassment", label: "Cyber harassment" },
      { id: "cyberstalking", label: "Cyberstalking" },
      { id: "online-threats", label: "Online threats" },
      { id: "identity-misuse", label: "Identity misuse" },
      { id: "online-financial-fraud", label: "Online financial fraud" },
      { id: "blackmail-extortion", label: "Blackmail/extortion" },
      { id: "private-content-sharing", label: "Non-consensual sharing of private content" },
      { id: "other-cyber-concern", label: "Other cyber safety concern" }
    ]
  }
];

export const legalResources = [
  {
    id: "res-code-on-wages",
    category: "workers",
    situations: ["unpaid-wages", "wage-dispute", "employment-exploitation"],
    actName: "Code on Wages, 2019",
    year: 2019,
    section: null,
    explanation: "Legislation consolidating laws relating to wages, minimum wage standards, payment of wages, and bonus provisions for workers.",
    relevance: "This law MAY be relevant to issues concerning non-payment of wages, payment disputes, or wage calculation concerns.",
    authority: "Government of India / Ministry of Labour & Employment",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/handle/123456789/21456",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-osh-code",
    category: "workers",
    situations: ["workplace-safety", "employment-exploitation"],
    actName: "Occupational Safety, Health and Working Conditions Code, 2020",
    year: 2020,
    section: null,
    explanation: "Legislation regulating safety, health, and working conditions of workers in industrial establishments, construction, and other sectors.",
    relevance: "This law MAY be relevant to workplace safety hazards, unsafe working environments, or lack of mandated protective measures.",
    authority: "Government of India / Ministry of Labour & Employment",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-bonded-labour",
    category: "workers",
    situations: ["forced-bonded-labour", "employment-exploitation"],
    actName: "Bonded Labour System (Abolition) Act, 1976",
    year: 1976,
    section: null,
    explanation: "Legislation abolishing the bonded labour system in India to prevent physical and economic exploitation of individuals compelled into labor.",
    relevance: "This law MAY be relevant if work is enforced under debt obligations, physical restraint, or restriction of freedom.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-posh-act",
    category: "women",
    situations: ["sexual-harassment", "workplace-sexual-harassment"],
    actName: "Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013",
    year: 2013,
    section: null,
    explanation: "Legislation protecting women against sexual harassment at all workplaces in India and mandating complaint and redressal committees.",
    relevance: "This law MAY be relevant to unwelcome physical, verbal, or non-verbal conduct of a sexual nature experienced in connection with work.",
    authority: "Government of India / Ministry of Women & Child Development",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/handle/123456789/2104",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-domestic-violence-women",
    category: "women",
    situations: ["domestic-violence", "stalking", "dowry-concern", "threats"],
    actName: "Protection of Women from Domestic Violence Act, 2005",
    year: 2005,
    section: null,
    explanation: "Legislation providing civil remedies, residence rights, and protection orders for women facing physical, emotional, or economic abuse within domestic relationships.",
    relevance: "This law MAY be relevant to physical violence, intimidation, or safety threats occurring within a shared household.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-bns-code",
    category: "women",
    situations: ["stalking", "threats", "online-harassment", "dowry-concern"],
    actName: "Bharatiya Nyaya Sanhita, 2023",
    year: 2023,
    section: null,
    explanation: "India's criminal code establishing legal definitions, procedures, and penalties for criminal offenses against individuals and public safety.",
    relevance: "This law MAY be relevant to acts of criminal intimidation, physical assault, or severe harassment.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-pocso-act",
    category: "children",
    situations: ["child-sexual-abuse", "child-abuse", "child-exploitation"],
    actName: "Protection of Children from Sexual Offences Act, 2012 (POCSO)",
    year: 2012,
    section: null,
    explanation: "Comprehensive legislation protecting children under 18 years from offenses of sexual assault, sexual harassment, and exploitation.",
    relevance: "This law MAY be relevant to any concern involving sexual abuse, exploitation, or improper conduct involving a minor.",
    authority: "Government of India / Ministry of Women & Child Development",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/handle/123456789/2079",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-child-marriage",
    category: "children",
    situations: ["child-marriage", "child-exploitation"],
    actName: "Prohibition of Child Marriage Act, 2006",
    year: 2006,
    section: null,
    explanation: "Legislation prohibiting the solemnisation of child marriages and protecting minors from underage marriage arrangements.",
    relevance: "This law MAY be relevant if there is a threat or arrangement of underage marriage involving a minor.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-child-labour",
    category: "children",
    situations: ["child-labour", "child-exploitation"],
    actName: "Child and Adolescent Labour (Prohibition and Regulation) Act, 1986",
    year: 1986,
    section: null,
    explanation: "Legislation prohibiting the employment of children in all occupations and regulating adolescent working conditions.",
    relevance: "This law MAY be relevant to situations where a child under 14 is employed or an adolescent is working in unlawful conditions.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-domestic-abuse-general",
    category: "abuse",
    situations: ["domestic-abuse", "physical-violence", "threats-abuse"],
    actName: "Protection of Women from Domestic Violence Act, 2005",
    year: 2005,
    section: null,
    explanation: "Civil protection legislation providing immediate legal orders against domestic abuse, physical harm, and economic deprivation within families.",
    relevance: "This law MAY be relevant to physical violence, verbal abuse, or domestic threats.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-immoral-traffic",
    category: "abuse",
    situations: ["trafficking-exploitation", "sexual-abuse"],
    actName: "Immoral Traffic (Prevention) Act, 1956",
    year: 1956,
    section: null,
    explanation: "Legislation preventing human trafficking and commercial sexual exploitation.",
    relevance: "This law MAY be relevant to situations involving forced trafficking, coercion, or commercial exploitation.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-bonded-labour-abuse",
    category: "abuse",
    situations: ["forced-bonded-labour-abuse", "trafficking-exploitation"],
    actName: "Bonded Labour System (Abolition) Act, 1976",
    year: 1976,
    section: null,
    explanation: "Legislation abolishing bonded labor and protecting individuals against forced labor conditions.",
    relevance: "This law MAY be relevant if an individual is held in servitude or forced labor due to debt or coercion.",
    authority: "Government of India",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-it-act",
    category: "cyber",
    situations: [
      "cyber-harassment",
      "cyberstalking",
      "online-threats",
      "identity-misuse",
      "online-financial-fraud",
      "blackmail-extortion",
      "private-content-sharing"
    ],
    actName: "Information Technology Act, 2000",
    year: 2000,
    section: null,
    explanation: "Primary legislation addressing cybercrime, electronic commerce, digital security, identity theft, and online privacy violations.",
    relevance: "This law MAY be relevant to online harassment, identity theft, unauthorized content distribution, or digital extortion.",
    authority: "Government of India / Ministry of Electronics & IT",
    sourceName: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/handle/123456789/1999",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-cyber-portal",
    category: "cyber",
    situations: [
      "online-financial-fraud",
      "cyber-harassment",
      "blackmail-extortion",
      "identity-misuse"
    ],
    actName: "National Cyber Crime Reporting Portal",
    year: 2019,
    section: null,
    explanation: "Official Government of India portal for reporting cybercrimes, financial frauds, and online harassment directly to authorities.",
    relevance: "This official portal allows victims of online fraud or cyber harassment to lodge complaints and seek law enforcement response.",
    authority: "Ministry of Home Affairs / Government of India",
    sourceName: "National Cyber Crime Reporting Portal",
    sourceUrl: "https://www.cybercrime.gov.in/",
    lastVerified: "2026-08-14"
  },
  {
    id: "res-nalsa",
    category: "general",
    situations: [
      "other-worker-issue",
      "other-safety-concern",
      "other-child-concern",
      "other-abuse-concern",
      "other-cyber-concern"
    ],
    actName: "Free Legal Aid & Legal Services Authorities Act, 1987",
    year: 1987,
    section: null,
    explanation: "Constitutional framework providing free and competent legal services to eligible citizens, including women, children, workers, and marginalized communities.",
    relevance: "This framework MAY be relevant if you need legal guidance or assistance from state/district legal service authorities.",
    authority: "National Legal Services Authority (NALSA)",
    sourceName: "NALSA Official Portal",
    sourceUrl: "https://nalsa.gov.in/",
    lastVerified: "2026-08-14"
  }
];

export const generalNextSteps = [
  "Keep relevant records, receipts, contracts, and written communications safely.",
  "Preserve screenshots, messages, emails, or photographic evidence where appropriate.",
  "Identify the appropriate official authority, labor office, or protection committee.",
  "Read the official source directly on India Code or government portals to verify full details.",
  "Consider seeking advice from qualified legal professionals or legal aid services (such as NALSA)."
];

export const officialSupportResources = {
  workers: [
    { title: "Ministry of Labour & Employment", url: "https://www.india.gov.in/", note: "Official Government of India Labour Portal" },
    { title: "National Legal Services Authority (NALSA)", url: "https://nalsa.gov.in/", note: "Free legal assistance for eligible workers" }
  ],
  women: [
    { title: "Ministry of Women & Child Development", url: "https://www.india.gov.in/", note: "Official Women & Child Protection Info" },
    { title: "National Legal Services Authority (NALSA)", url: "https://nalsa.gov.in/", note: "Free legal services for women" }
  ],
  children: [
    { title: "Ministry of Women & Child Development", url: "https://www.india.gov.in/", note: "Official Child Welfare Policies" },
    { title: "National Legal Services Authority (NALSA)", url: "https://nalsa.gov.in/", note: "Free legal aid for child protection matters" }
  ],
  abuse: [
    { title: "National Legal Services Authority (NALSA)", url: "https://nalsa.gov.in/", note: "Free legal aid & victim support" },
    { title: "India.gov.in Official Portal", url: "https://www.india.gov.in/", note: "Government services and grievance information" }
  ],
  cyber: [
    { title: "National Cyber Crime Reporting Portal", url: "https://www.cybercrime.gov.in/", note: "Official Government Cybercrime Portal" },
    { title: "India.gov.in Cyber Services", url: "https://www.india.gov.in/", note: "Official Government Information" }
  ]
};

export const legalDisclaimer =
  "Astitva provides general legal information and support-navigation guidance. It is not legal representation and does not make a definitive legal determination. Laws and procedures may depend on the specific facts and location. Verify information with the official source or an appropriate qualified professional.";
