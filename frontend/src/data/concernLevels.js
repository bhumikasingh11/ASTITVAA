/**
 * ASTITVA - Concern Level Configuration & Situation-Specific Guidance Rules
 * 
 * STRICT RULES:
 * 1. NO AI / NO LLM. Purely deterministic rules based on selected situation IDs.
 * 2. ONLY situation IDs that exist in rightsData.js.
 * 3. Priority Order: HIGH (3) > MODERATE (2) > GENERAL (1).
 * 4. Safety-oriented, non-judgmental wording. No legal declarations.
 * 5. Situation-Specific Next Steps: Guidance is compiled ONLY for selected situations.
 */

export const concernLevels = {
  high: {
    id: "high",
    priority: 3,
    badge: "HIGH CONCERN",
    badgeColor: "bg-[#E86A6A]/20 text-[#E86A6A] border-[#E86A6A]/40",
    borderStripe: "bg-[#E86A6A]",
    title: "Immediate Safety & Protection Guidance",
    summary: "Your selected situation may involve an immediate safety concern.",
    guidanceNote: "If you are in immediate danger, consider moving to a safer place and contacting local emergency services or an appropriate authority.",
    situations: [
      "physical-violence",
      "sexual-abuse",
      "child-sexual-abuse",
      "child-abuse",
      "trafficking-exploitation",
      "forced-bonded-labour",
      "forced-bonded-labour-abuse",
      "threats",
      "threats-abuse",
      "online-threats",
      "domestic-violence"
    ],
    defaultNextSteps: [
      { icon: "", title: "Prioritize immediate safety", text: "Move to a safe location or connect with trusted support." },
      { icon: "", title: "Consider contacting trusted support", text: "Reach out to trusted family members, friends, or support services." },
      { icon: "", title: "Immediate safety guidance", text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority." },
      { icon: "", title: "Preserve relevant evidence safely", text: "Keep messages, photos, documents, or records safely where it is secure to do so." },
      { icon: "", title: "Consider qualified legal assistance", text: "Seek guidance from qualified legal professionals or NALSA legal aid." }
    ]
  },

  moderate: {
    id: "moderate",
    priority: 2,
    badge: "MODERATE CONCERN",
    badgeColor: "bg-[#F2A65A]/20 text-[#F2A65A] border-[#F2A65A]/40",
    borderStripe: "bg-[#F2A65A]",
    title: "Timely Support & Guidance",
    summary: "Your situation may require timely support and structured guidance.",
    guidanceNote: "Consider documenting what happened, preserving relevant evidence, and seeking appropriate support or professional advice.",
    situations: [
      "sexual-harassment",
      "workplace-sexual-harassment",
      "domestic-abuse",
      "stalking",
      "cyberstalking",
      "blackmail-extortion",
      "dowry-concern",
      "employment-exploitation",
      "workplace-harassment",
      "cyber-harassment",
      "online-harassment",
      "private-content-sharing",
      "child-labour",
      "child-marriage",
      "child-exploitation",
      "identity-misuse",
      "online-financial-fraud",
      "workplace-safety"
    ],
    defaultNextSteps: [
      { icon: "", title: "Document what happened", text: "Keep relevant messages, communications, dates, and other records where safe." },
      { icon: "", title: "Record important details", text: "Record when and where the incident occurred while details are clear." },
      { icon: "", title: "Consider appropriate support", text: "Speak with trusted individuals or relevant support services." },
      { icon: "", title: "Consider legal assistance", text: "Consult NALSA legal-aid services or a qualified legal professional." },
      { icon: "", title: "Review official legislation", text: "Read verified government resources and legislation to understand your options." }
    ]
  },

  general: {
    id: "general",
    priority: 1,
    badge: "GENERAL CONCERN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    borderStripe: "bg-emerald-500",
    title: "General Information & Awareness",
    summary: "Understanding your rights and available options may be helpful.",
    guidanceNote: "You can review the official information and consider seeking assistance if the situation continues or becomes more serious.",
    situations: [
      "unpaid-wages",
      "wage-dispute",
      "other-worker-issue",
      "other-safety-concern",
      "other-child-concern",
      "other-abuse-concern",
      "other-cyber-concern"
    ],
    defaultNextSteps: [
      { icon: "📖", title: "Read official legal resources", text: "Review the verified acts and government guidance applicable to your query." },
      { icon: "📁", title: "Maintain organized records", text: "Keep copies of employment agreements, pay slips, emails, or written notices." },
      { icon: "🤝", title: "Consider appropriate assistance", text: "Reach out to administrative bodies or legal services if disputes persist." },
      { icon: "⚖️", title: "Consider legal aid support", text: "Consult NALSA or qualified professionals if you need assistance." }
    ]
  }
};

/**
 * Situation-specific guidance dictionary.
 * Maps exact situation IDs from rightsData.js to specific, context-appropriate next steps.
 */
export const situationSpecificSteps = {
  // SEXUAL HARASSMENT / WORKPLACE SEXUAL HARASSMENT
  "sexual-harassment": [
    { icon: "📁", title: "Document what happened", text: "Keep relevant messages, emails, workplace communications, dates, and other records where safe." },
    { icon: "📝", title: "Record important details", text: "Record when and where the incident occurred and what happened while the details are clear." },
    { icon: "🏢", title: "Learn about workplace complaint mechanisms", text: "Review the applicable workplace sexual-harassment complaint and redressal mechanisms." },
    { icon: "🤝", title: "Consider appropriate support", text: "Consider speaking with a trusted person or appropriate workplace or support authority." },
    { icon: "⚖️", title: "Consider legal assistance", text: "Consider contacting NALSA/legal-aid services or a qualified legal professional if you need help understanding your options." },
    { icon: "📜", title: "Review the relevant official legislation", text: "Read the official Sexual Harassment of Women at Workplace legislation and government resources." }
  ],
  "workplace-sexual-harassment": [
    { icon: "📁", title: "Document what happened", text: "Keep relevant messages, emails, workplace communications, dates, and other records where safe." },
    { icon: "📝", title: "Record important details", text: "Record when and where the incident occurred and what happened while the details are clear." },
    { icon: "🏢", title: "Learn about workplace complaint mechanisms", text: "Review the applicable workplace sexual-harassment complaint and redressal mechanisms." },
    { icon: "🤝", title: "Consider appropriate support", text: "Consider speaking with a trusted person or appropriate workplace or support authority." },
    { icon: "⚖️", title: "Consider legal assistance", text: "Consider contacting NALSA/legal-aid services or a qualified legal professional if you need help understanding your options." },
    { icon: "📜", title: "Review the relevant official legislation", text: "Read the official Sexual Harassment of Women at Workplace legislation and government resources." }
  ],

  // WORKPLACE HARASSMENT
  "workplace-harassment": [
    { icon: "📁", title: "Document workplace communications", text: "Keep copies of emails, notices, messages, performance notes, and relevant dates." },
    { icon: "🏢", title: "Review internal workplace policies", text: "Check your workplace grievance procedure or HR reporting options." },
    { icon: "🤝", title: "Consider appropriate support", text: "Speak with a trusted supervisor, representative, or legal aid advisor." }
  ],

  // UNPAID WAGES & WAGE DISPUTES
  "unpaid-wages": [
    { icon: "📁", title: "Keep wage and employment records", text: "Maintain pay slips, attendance registers, bank statements, work agreements, and wage notices." },
    { icon: "📝", title: "Document communication", text: "Keep written copies or notes of communications regarding payment requests or wage dues." },
    { icon: "🏢", title: "Consider contacting appropriate labour authorities", text: "Review information regarding local labor commissioner offices or official wage grievance mechanisms." },
    { icon: "⚖️", title: "Consider legal aid or assistance", text: "Consider seeking assistance from NALSA legal services or qualified legal counsel if dues remain unpaid." }
  ],
  "wage-dispute": [
    { icon: "📁", title: "Keep wage and employment records", text: "Maintain pay slips, attendance registers, bank statements, work agreements, and wage notices." },
    { icon: "📝", title: "Document communication", text: "Keep written copies or notes of communications regarding payment requests or wage dues." },
    { icon: "🏢", title: "Consider contacting appropriate labour authorities", text: "Review information regarding local labor commissioner offices or official wage grievance mechanisms." },
    { icon: "⚖️", title: "Consider legal aid or assistance", text: "Consider seeking assistance from NALSA legal services or qualified legal counsel if dues remain unpaid." }
  ],

  // WORKPLACE SAFETY & EXPLOITATION
  "workplace-safety": [
    { icon: "📁", title: "Document safety hazards", text: "Record dates, locations, photographs (if safe), and details of unsafe working conditions." },
    { icon: "🏢", title: "Learn about occupational safety codes", text: "Review information on safety codes and official government labor inspection authorities." },
    { icon: "⚖️", title: "Seek legal or support guidance", text: "Consider consulting NALSA legal aid or labor guidance services regarding safety rights." }
  ],
  "employment-exploitation": [
    { icon: "📁", title: "Keep work and payment records", text: "Retain contracts, wage payments, work hours notes, and employer communications." },
    { icon: "🏢", title: "Identify labor protection authorities", text: "Review information on government labor departments and worker welfare frameworks." },
    { icon: "⚖️", title: "Consider legal aid guidance", text: "Consult NALSA or legal assistance providers regarding employment exploitation rights." }
  ],

  // CYBER SAFETY SITUATIONS
  "cyberstalking": [
    { icon: "📁", title: "Preserve digital evidence", text: "Take screenshots of messages, emails, profile pages, and timestamps securely." },
    { icon: "🔐", title: "Enhance digital account security", text: "Update account passwords, adjust privacy settings, and enable two-factor authentication." },
    { icon: "🌐", title: "Review official cybercrime portal info", text: "Read guidance provided on the official National Cyber Crime Reporting Portal (cybercrime.gov.in)." }
  ],
  "cyber-harassment": [
    { icon: "📁", title: "Preserve digital evidence", text: "Keep copies of online messages, posts, comments, screenshots, and sender handles." },
    { icon: "🔐", title: "Adjust online privacy settings", text: "Block harassing accounts and restrict privacy settings on digital platforms." },
    { icon: "🌐", title: "Review official cybercrime resources", text: "Consult official information on reporting online harassment via cybercrime.gov.in." }
  ],
  "online-financial-fraud": [
    { icon: "📁", title: "Preserve transaction details", text: "Keep transaction reference numbers, bank statements, messages, and call logs." },
    { icon: "🏦", title: "Contact your bank immediately", text: "Notify your bank or card issuer promptly to freeze compromised accounts or cards." },
    { icon: "🌐", title: "Review CyberCrime Portal info", text: "Check official instructions on reporting financial fraud at cybercrime.gov.in or helpline 1930." }
  ],
  "blackmail-extortion": [
    { icon: "📁", title: "Preserve digital evidence securely", text: "Save threat messages, call logs, account names, and financial demands safely." },
    { icon: "🌐", title: "Review cybercrime reporting guidance", text: "Read official reporting procedures on the National Cyber Crime Reporting Portal." },
    { icon: "🤝", title: "Consider trusted support", text: "Speak with trusted individuals or seek professional guidance." }
  ],
  "identity-misuse": [
    { icon: "📁", title: "Document unauthorized activity", text: "Keep screenshots or records showing fake accounts or misuse of personal identity." },
    { icon: "🌐", title: "Review cybercrime reporting steps", text: "Check reporting mechanisms on the National Cyber Crime Reporting Portal." }
  ],
  "private-content-sharing": [
    { icon: "📁", title: "Preserve evidence confidentially", text: "Keep URL links, screenshots, and communication records securely." },
    { icon: "🌐", title: "Review cybercrime portal provisions", text: "Consult official guidance on reporting non-consensual content on cybercrime.gov.in." }
  ],

  // DOMESTIC VIOLENCE & DOMESTIC ABUSE
  "domestic-violence": [
    { icon: "🛡️", title: "Prioritize safety & safe spaces", text: "Identify safe locations and connect with trusted support persons or protection officers." },
    { icon: "📁", title: "Preserve relevant records safely", text: "Keep incident notes, communications, or medical documents securely where safe." },
    { icon: "🤝", title: "Explore legal protection orders", text: "Review official legal information on protection orders under domestic violence legislation." },
    { icon: "⚖️", title: "Consider legal aid counsel", text: "Seek guidance from NALSA or qualified legal aid professionals." }
  ],
  "domestic-abuse": [
    { icon: "🛡️", title: "Prioritize personal safety", text: "Identify trusted support contacts and safe options." },
    { icon: "📁", title: "Keep safe records", text: "Maintain records of incidents and communications where safe." },
    { icon: "⚖️", title: "Consider legal assistance", text: "Consult NALSA legal aid services for guidance on domestic protection rights." }
  ],

  // HIGH CONCERN SITUATIONS (THREATS, VIOLENCE, ASSAULT, TRAFFICKING)
  "threats": [
    { icon: "🛡️", title: "Prioritize immediate safety", text: "Move to a safe location or connect with trusted support." },
    { icon: "🤝", title: "Consider contacting trusted support", text: "Reach out to trusted family members, friends, or support services." },
    { icon: "🏛️", title: "Immediate safety guidance", text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority." },
    { icon: "📁", title: "Preserve relevant evidence safely", text: "Keep messages, recordings, or notes safely where it is secure to do so." }
  ],
  "threats-abuse": [
    { icon: "🛡️", title: "Prioritize immediate safety", text: "Move to a safe location or connect with trusted support." },
    { icon: "🤝", title: "Consider contacting trusted support", text: "Reach out to trusted family members, friends, or support services." },
    { icon: "🏛️", title: "Immediate safety guidance", text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority." },
    { icon: "📁", title: "Preserve relevant evidence safely", text: "Keep messages, recordings, or notes safely where it is secure to do so." }
  ],
  "physical-violence": [
    { icon: "🛡️", title: "Prioritize immediate safety", text: "Move to a safe location or connect with trusted support." },
    { icon: "🏛️", title: "Immediate safety guidance", text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority." },
    { icon: "📁", title: "Preserve evidence safely", text: "Keep medical records, photos, or incident details securely where safe." },
    { icon: "⚖️", title: "Consider qualified legal counsel", text: "Consult NALSA legal aid or a qualified attorney." }
  ],
  "sexual-abuse": [
    { icon: "🛡️", title: "Prioritize immediate safety & medical care", text: "Ensure safety and seek supportive medical or professional assistance." },
    { icon: "🤝", title: "Reach out to trusted support", text: "Connect with trusted individuals or dedicated victim support bodies." },
    { icon: "🏛️", title: "Immediate safety guidance", text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority." },
    { icon: "⚖️", title: "Consider legal assistance", text: "Consult NALSA legal aid or qualified legal professionals." }
  ]
};

/**
 * Deterministically calculates the Concern Level and situation-specific next steps based ONLY on selected situation IDs.
 * Priority Rule: HIGH > MODERATE > GENERAL
 * 
 * @param {string[]} selectedSituations Array of selected situation IDs
 * @returns {object} Object containing level details and situation-specific next steps
 */
export function getConcernLevel(selectedSituations = []) {
  const safeSituations = Array.isArray(selectedSituations) ? selectedSituations : [];

  // Determine Level (HIGH > MODERATE > GENERAL)
  const isHigh = safeSituations.some((id) =>
    concernLevels.high.situations.includes(id)
  );

  const isModerate = !isHigh && safeSituations.some((id) =>
    concernLevels.moderate.situations.includes(id)
  );

  const level = isHigh
    ? concernLevels.high
    : isModerate
    ? concernLevels.moderate
    : concernLevels.general;

  // Compile situation-specific next steps
  let compiledSteps = [];
  const addedTitles = new Set();

  // 1. Gather situation-specific steps for selected situations
  safeSituations.forEach((sitId) => {
    const steps = situationSpecificSteps[sitId];
    if (steps && Array.isArray(steps)) {
      steps.forEach((step) => {
        if (!addedTitles.has(step.title)) {
          addedTitles.add(step.title);
          compiledSteps.push(step);
        }
      });
    }
  });

  // 2. If HIGH level, ensure top safety step is present
  if (isHigh) {
    const highSafetyStep = {
      icon: "🏛️",
      title: "Immediate safety guidance",
      text: "If you are in immediate danger, consider contacting local emergency services or an appropriate authority."
    };
    if (!addedTitles.has(highSafetyStep.title)) {
      compiledSteps.unshift(highSafetyStep);
    }
  }

  // 3. Fallback to default level next steps if no situation-specific steps found
  if (compiledSteps.length === 0) {
    compiledSteps = level.defaultNextSteps;
  }

  return {
    ...level,
    nextSteps: compiledSteps
  };
}
