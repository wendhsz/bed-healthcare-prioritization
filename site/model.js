/*
 * Bedwise model: the single source of truth for the Simulator and the How the Model Works page.
 *
 * Variables, options, indicators and effect numbers come from the group's data document, except ten effects
 * revised on 17 December 2026: eight so that every option has an advantage over each alternative on at least one
 * indicator, and two (AI decision authority's effect on environmental sustainability) because who makes the
 * decision does not change how much computing the AI does. Each revised option keeps the document's original
 * value in `revised` (listed on How the Model Works).
 * Effects are listed in indicator order: HE, PS, AC, DP, ES, OE, PT.
 * The four interactions (`draft: true`), the one-line option descriptions (`desc`), the who-gains /
 * who-loses lines (`gains`, `loses`) and the justification of each decision's rules (`ruleNotes`) are DRAFTS
 * written with Claude for the group to verify.
 * Anything the group has not supplied yet is a "[Placeholder: …]".
 *
 * Edit text here and every page picks it up. An option without `gains` or `loses`, or a decision without one of
 * its `ruleNotes` fields, shows a placeholder instead.
 */
(function () {
  const placeholder = (text) => `[Placeholder: ${text}]`;

  // `short` labels the small bar strip on phones; \u00AD marks where a long word may break onto a second line.
  const indicators = [
    { id: 'HE', name: 'Healthcare equity', short: 'Equity', area: 'equity',
      measures: 'Fairness of access regardless of socioeconomic status, disability or background' },
    { id: 'PS', name: 'Patient safety', short: 'Safety', area: 'other',
      measures: 'Safeguards against inappropriate admission decisions and harmful delays' },
    { id: 'AC', name: 'Accountability', short: 'Account\u00ADability', area: 'governance',
      measures: 'Clarity of responsibility and effectiveness of human oversight' },
    { id: 'DP', name: 'Data privacy', short: 'Privacy', area: 'other',
      measures: 'Protection of confidential patient information' },
    { id: 'ES', name: 'Environmental sustainability', short: 'Environ\u00ADment', area: 'sustainability',
      measures: 'Responsible energy consumption and computing resource usage' },
    { id: 'OE', name: 'Operational efficiency', short: 'Effi\u00ADciency', area: 'other',
      measures: 'Timeliness of decisions and administrative resource utilization' },
    { id: 'PT', name: 'Public trust', short: 'Trust', area: 'governance',
      measures: "Patients' confidence in the fairness and integrity of the allocation process" },
  ];

  // Course areas each indicator covers (How the Model Works, "Consequence indicators").
  const areas = {
    equity:         { label: 'Equity & social justice' },
    governance:     { label: 'Governance & responsible innovation' },
    sustainability: { label: 'Computing & sustainability' },
    other:          { label: 'Privacy, safety & efficiency' },
  };

  // Names and labels follow the group's variable list.
  // fx      = effects in indicator order (HE, PS, AC, DP, ES, OE, PT)
  // revised = the data document's original value for each effect changed on 17 Dec 2026
  // desc    = one-line description of the option: a DRAFT written with Claude for the group to verify
  // gains, loses = who gains and who loses with the option (Simulator): DRAFTS written with Claude for the
  //           group to verify. They name the stakeholder groups listed on the Home page.
  const priorityLink = { href: 'model_works.html#factors', text: 'How the priority score works' };
  const variables = [
    { id: 'V1', name: 'Allocation criteria', options: [
      { id: 'fcfs',    label: 'First come, first served',                   fx: [-15, -15,   0,   0,   0,  15, -10],
        desc: 'Beds go to patients in the order they arrive, whatever their condition.',
        gains: 'Patients who reach the hospital early, and doctors and nurses, because the rule is quick to apply and easy to defend.',
        loses: 'Critically ill patients who arrive after the beds fill up, and disadvantaged patients from far-off towns and islands.' },
      { id: 'urgency', label: 'Medical urgency',                            fx: [  5,  20,   0,   0,   0,  10,   5],
        desc: 'Beds go to the patients with the highest priority score, built from five weighted clinical factors.', link: priorityLink,
        gains: 'Critically ill patients, who are admitted first because the priority score ranks them highest.',
        loses: 'Less urgent patients, who wait longer, and patients whose barriers to care are not medical, since the score does not count them.' },
      { id: 'equity',  label: 'Medical urgency with equity considerations', fx: [ 20,  15,   0,   0,   0,  -5,  10], revised: { PS: 20 },
        desc: 'The same priority score, plus an adjustment for patients who face barriers to care, such as poverty, disability or distance.', link: priorityLink,
        gains: 'Disadvantaged patients, whose barriers to care now count toward their place in line.',
        loses: 'A slightly sicker patient who may be placed behind them, and doctors and nurses, who need more information and time per case.' },
    ] },
    { id: 'V2', name: 'AI decision authority', options: [
      { id: 'advisory',  label: 'Advisory only',                                       fx: [  0,  10,  20,   0,   0, -10,  10], revised: { AC: 15, ES: 5 },
        desc: 'The AI suggests a ranking; clinicians make every bed decision and can set the suggestion aside.',
        gains: 'Doctors and nurses, who make every bed decision themselves, and families who want a person, not a machine, to decide.',
        loses: 'Patients who wait while each case is decided by hand, and hospital management, which needs more clinician time per admission.' },
      { id: 'approval',  label: 'AI recommendation with mandatory clinician approval', fx: [  5,  15,  15,   0,   0,   5,  10], revised: { AC: 20 },
        desc: 'The AI recommends who gets each bed, and a clinician must approve or change every recommendation.',
        gains: "Patients and families, who get the AI's speed with a clinician's check on every decision.",
        loses: 'Doctors and nurses, who answer for every approval even when there is little time to check. If approval becomes a formality, patients lose that check.' },
      { id: 'automatic', label: 'Automatic allocation',                                fx: [ -5, -10, -20,   0,   0,  20, -10], revised: { ES: -5 },
        desc: 'The AI assigns beds directly, with no clinician sign-off.',
        gains: 'Hospital management, through faster admissions and bed turnover, and patients who need a bed right away.',
        loses: 'Patients the AI ranks wrongly, with no clinician to catch it, and doctors and nurses, who lose their say over who gets a bed.' },
    ] },
    { id: 'V3', name: 'Patient data processing', options: [
      { id: 'essential', label: 'Essential clinical data',                  fx: [  0,   5,   0,  20,   5,   5,   5],
        desc: 'Only the clinical data needed to judge medical need, such as vital signs, diagnosis and test results.',
        gains: 'Patients and families, whose privacy is protected because only the data needed for care is collected.',
        loses: 'Disadvantaged patients, when the equity adjustment is on: without socioeconomic data it cannot see their barriers.' },
      { id: 'socio',     label: 'Clinical and relevant socioeconomic data', fx: [ 10,   5,   0,  -5,   0,   0,   0],
        desc: 'Clinical data plus a few socioeconomic details, such as income bracket or distance from the hospital.',
        gains: 'Disadvantaged patients, whose barriers to care, such as income or distance, become visible to the score.',
        loses: 'Patients and families, who give up some privacy, especially those who would rather not share income details.' },
      { id: 'profiling', label: 'Extensive patient profiling',              fx: [  0,  10,  -5, -25, -10,  -5, -15], revised: { PS: 0 },
        desc: 'Broad data on each patient, from full medical history to social and behavioral data, to predict risk as closely as possible.',
        gains: 'Critically ill patients whose decline is predicted in time, because the AI has more data to learn from.',
        loses: "Patients and families, who give up the most privacy, and groups harmed when social data stands in for class or ethnicity. The community's trust falls." },
    ] },
    { id: 'V4', name: 'Algorithmic bias assessment', options: [
      { id: 'none',       label: 'No regular assessment', fx: [-15, -10, -10,   0,   5,  10, -10],
        desc: "No one routinely checks whether the AI's scores treat some groups of patients unfairly.",
        gains: 'Hospital management, which saves the cost and staff time of audits.',
        loses: 'Patient groups the AI scores unfairly, possibly for a long time before anyone notices.' },
      { id: 'periodic',   label: 'Periodic assessment',   fx: [ 10,   5,  10,   0,   0,   0,   5],
        desc: "The AI's decisions are audited for unfair gaps between patient groups at set times, such as every quarter.",
        gains: 'Patient groups at risk of bias, whose unfair treatment is caught at the next audit, at a moderate cost.',
        loses: 'Patients harmed by a bias in the time between audits.' },
      { id: 'continuous', label: 'Continuous monitoring', fx: [ 20,  10,  15,  -5, -10, -10,  10], revised: { DP: 0 },
        desc: 'Every decision is checked for unfair gaps between patient groups as it happens, which needs demographic data.',
        gains: 'Patient groups at risk of bias, because unfair gaps are caught almost as they happen.',
        loses: 'Hospital management, which pays for constant checking; patients, whose demographic data the checks need; and the environment, through extra energy use.' },
    ] },
    { id: 'V5', name: 'Decision transparency', options: [
      { id: 'none',     label: 'No explanation',                      fx: [  0,   0, -15,   0,   0,  10, -15],
        desc: 'Patients and families learn the decision but not the reasons.',
        gains: 'Doctors and nurses, who spend no time explaining, and hospital management, which faces fewer disputes in the short run.',
        loses: 'Patients and families, who cannot tell whether a decision was fair or what to challenge.' },
      { id: 'basic',    label: 'Basic explanation',                   fx: [  0,   0,   5,   0,   0,   0,   5],
        desc: 'Patients and families are told the main factors behind the decision.',
        gains: 'Patients and families, who learn the main reasons, at a small cost in staff time.',
        loses: 'Patients who need more detail to challenge a decision.' },
      { id: 'detailed', label: 'Detailed and accessible explanation', fx: [  5,   0,  15,   0,   0,  -5,  15],
        desc: 'A full explanation in plain language, including how each factor counted, that patients and families can check.',
        gains: 'Patients and families, who can check how each factor counted, including those with low health literacy if it is given in Filipino or their local language.',
        loses: 'Doctors and nurses, who need more time per case, and the system itself, if people learn to game the score.' },
    ] },
    { id: 'V6', name: 'Patient appeal mechanism', options: [
      { id: 'none',         label: 'No formal appeal',       fx: [-10,  -5, -15,   0,   0,  10, -15],
        desc: 'Patients and families cannot formally challenge a bed decision.',
        gains: 'Doctors, nurses and hospital management, because decisions are final and no time goes to disputes.',
        loses: 'Patients who were ranked wrongly, who have no way to correct the decision.' },
      { id: 'reassessment', label: 'Clinician reassessment', fx: [  5,  10,  10,   0,   0,  -5,  10],
        desc: 'A different clinician re-checks the decision when the patient or family asks.',
        gains: 'Patients who were ranked wrongly, who get a quick second look from another clinician.',
        loses: 'Doctors and nurses, who spend time re-checking, and other patients, who wait while a case is reviewed.' },
      { id: 'independent',  label: 'Independent review',     fx: [ 10,  10,  20,  -5,   0, -15,  15], revised: { DP: 0 },
        desc: "A review panel outside the care team examines contested decisions, with access to the patient's records.",
        gains: 'Patients who were ranked wrongly, who get the strongest check, and the community, whose trust in the hospital grows.',
        loses: "Patients waiting for a bed during a review, patients whose records outside reviewers see, and the hospital's budget." },
    ] },
    { id: 'V7', name: 'Computing infrastructure', options: [
      { id: 'conventional', label: 'Conventional computing',      fx: [  0,   0,   0,   0, -15,  10,   0], revised: { OE: 0 },
        desc: "The hospital's existing servers on ordinary grid power, with no new spending.",
        gains: 'Hospital management, which spends nothing new, and IT staff, who already know the system.',
        loses: 'The environment, and communities living near fossil-fuel power plants.' },
      { id: 'efficient',    label: 'Energy-efficient computing',  fx: [  0,   0,   0,   0,  15,   5,   0],
        desc: 'Lower-power hardware and leaner software that use less energy for the same work.',
        gains: 'The environment, and hospital management, through a lower energy bill over time.',
        loses: 'Hospital management, a little at first, because new hardware costs money up front.' },
      { id: 'renewable',    label: 'Renewable-powered computing', fx: [  0,   0,   0,   0,  25,  -5,   5], revised: { OE: 0 },
        desc: 'Computing powered by renewable energy, such as solar panels or a green cloud provider, at a higher upfront cost.',
        gains: 'The environment and the wider community, which also trusts the hospital more.',
        loses: 'Hospital management, which pays more up front and must plan for days when the renewable supply is low.' },
    ] },
  ];

  // Justification of each decision's rules (How the Model Works, "Rules and their justification"), following the
  // brief's Step 3: why the rules exist, what supports them, assumptions and limitations, how the scores were set,
  // and the course areas they apply. DRAFTS written with Claude for the group to verify; every source named here
  // is on the References page. `support` and `scores` are lists, shown as bullet points.
  const ruleNotes = {
    V1: {
      why: "The allocation rule decides who waits, and waiting harms the sickest patients most. Arrival order is simple and looks neutral, but it ignores need. Ranking by medical urgency protects the patients at greatest risk from delay, and the equity adjustment also counts barriers to care, such as poverty, disability or distance, that a clinical score alone misses.",
      support: [
        "WHO’s Interagency Integrated Triage Tool sorts emergency patients by how urgently they need care, not by when they arrive.",
        "RA 10932 forbids hospitals from refusing or delaying emergency care for lack of a deposit, so access in an emergency rests on need, not ability to pay.",
        "RA 11223, the Universal Health Care Act, commits the health system to equitable access to care, and WHO (2021) makes inclusiveness and equity a principle for AI in health.",
      ],
      limits: "We assume that the priority score measures clinical need accurately, that barriers to care can be identified without stigmatising patients, and that staff can apply the score quickly in an emergency. The model treats the equity adjustment as one fixed option: it does not model how large the adjustment is or who sets it.",
      scores: [
        "Medical urgency has the largest patient-safety effect (+20), because ranking by need is the main protection against harmful delay. It also gains 5 equity, because need, not who arrives first, decides.",
        "First come, first served is the quickest rule to apply (+15 efficiency) but scores −15 on safety and on equity, because arrival order ignores need and favours patients who live near the hospital.",
        "The equity option has the largest equity gain (+20). It sits 5 below plain urgency on safety (revised from +20), because a slightly sicker patient may be placed behind a disadvantaged one, and costs 5 efficiency for the extra information staff must gather.",
      ],
      areas: "Equity and Social Justice; ethical frameworks: utilitarianism (the most benefit from each bed) against justice / Rawlsian fairness (protect the least advantaged).",
    },
    V2: {
      why: "Who has the final say decides who answers for a wrong bed decision. When a clinician decides or approves, a person who can explain the decision owns it and can catch the AI’s errors. Automatic allocation is fastest, but no one checks the ranking before it affects a patient. Mandatory approval sits in between, with the risk that approval becomes a formality (automation bias).",
      support: [
        "The World Medical Association (2025) says AI should be “supporting rather than replacing human judgment”, and that a physician must “retain final authority over all AI outputs before they shape clinical care”.",
        "WHO (2021) says humans should remain in control of medical decisions.",
        "UNESCO (2021) says that, as a rule, life-and-death decisions should not be ceded to AI systems.",
        "RA 10173, Section 16(c)(6), gives patients a right to information on automated processes that are the sole basis of a decision significantly affecting them.",
      ],
      limits: "We assume that clinicians have time to review every recommendation, that the AI is accurate enough for its suggestions to help, and that automatic allocation is faster in practice. The model scores approval as if clinicians really check: it cannot show how often approval becomes a rubber stamp.",
      scores: [
        "Automatic allocation has the largest efficiency gain (+20) and the largest accountability loss (−20), because it removes the human step entirely.",
        "Advisory only now scores highest on accountability (+20, revised from +15), since clinicians make every decision themselves; its −10 efficiency is the cost of deciding every case by hand.",
        "Mandatory approval gets +15 accountability (revised from +20), because responsibility can blur when a clinician signs off on the AI’s choice.",
        "Neither Advisory only nor Automatic allocation changes environmental sustainability (revised from +5 and −5), because who makes the decision does not change how much computing the AI does.",
      ],
      areas: "Technology Governance and Responsible Innovation; AI; ethical frameworks and professional responsibility.",
    },
    V3: {
      why: "The AI and the equity adjustment can only use data the hospital collects, but every extra item is health information that can leak or be misused. Essential clinical data protects privacy; a few socioeconomic details let the system see barriers to care; extensive profiling may predict deterioration better, but it exposes the most data and lets social data stand in for class or ethnicity.",
      support: [
        "RA 10173 treats health information as sensitive personal information (Section 3(l)) and requires personal data to be “adequate and not excessive” for its purpose (Section 11(d)), under the principle of proportionality.",
        "The ACM Code of Ethics (1.6, “Respect privacy”) says only the minimum personal information necessary should be collected.",
        "WHO (2021) ties privacy and confidentiality to protecting patients’ autonomy, and UNESCO (2021) lists the right to privacy and data protection as a principle.",
      ],
      limits: "We assume that more data actually improves predictions, that the hospital can keep the data secure, and that socioeconomic data is accurate and up to date. The model does not include data breaches or the consent process as separate events.",
      scores: [
        "Extensive profiling has the largest privacy loss in the model (−25) and a −15 public-trust loss, because it collects the most sensitive data with the least link to the bed decision; it also costs 10 sustainability for the extra storage and processing.",
        "Profiling now gains 10 patient safety (revised from 0) for better prediction of who will deteriorate.",
        "Essential data gets +20 privacy as the most data-minimal option, and socioeconomic data +10 equity for a −5 privacy cost.",
      ],
      areas: "Equity and Social Justice; privacy, data and digital rights.",
    },
    V4: {
      why: "A ranking model can treat some patient groups unfairly without anyone intending it, for example if it learned from past records in which those groups were under-treated. Only checking outcomes group by group reveals this. More frequent checks catch bias sooner, but they cost money, energy and the demographic data needed to compare groups.",
      support: [
        "NIST’s AI Risk Management Framework (AI RMF 1.0) counts “fair – with harmful bias managed” as a mark of trustworthy AI, and calls for measuring bias and monitoring systems after deployment.",
        "WHO (2021) calls for inclusiveness and equity, and for AI to be assessed continuously during actual use.",
        "The World Medical Association (2025) says risks, including bias, “must be properly understood, anticipated, and mitigated”.",
        "The ACM Code of Ethics (1.4) says to “be fair and take action not to discriminate”.",
      ],
      limits: "We assume that bias can be measured with the data the hospital holds, that problems that are found get fixed, and that the hospital can afford the checks. The model scores how often bias is checked, not how good each audit is.",
      scores: [
        "No assessment has this decision’s largest equity loss (−15), because bias can persist unnoticed, and gains +10 efficiency and +5 sustainability from the checks it skips.",
        "Continuous monitoring has the largest equity gain (+20), but costs 10 efficiency and 10 sustainability for round-the-clock checking, and 5 privacy (revised from 0) for the demographic data it needs.",
        "Periodic assessment is the middle ground: +10 equity at no cost in efficiency.",
      ],
      areas: "Equity and Social Justice; Technology Governance and Responsible Innovation; AI.",
    },
    V5: {
      why: "Patients and families can only judge whether a decision was fair, and challenge it, if they know the reasons. Explanations make the system answerable to patients and build trust, but they take staff time, and a fully detailed explanation may help people game the score.",
      support: [
        "WHO (2021) makes transparency, explainability and intelligibility a principle for AI in health.",
        "The World Medical Association (2025) says patients “must have access to understandable and non-biased explanations of how AI contributes to their care”.",
        "RA 10173 gives patients the right to be informed (Section 16(a)) and to information on automated decisions (Section 16(c)(6)).",
        "UNESCO (2021) lists transparency and explainability as a principle.",
      ],
      limits: "We assume that patients can understand the explanation, given in Filipino or a local language where needed, that staff have time to give it, and that explaining the score does not let people game it. The model scores the level of explanation, not its quality.",
      scores: [
        "No explanation scores −15 on accountability and on public trust, because patients cannot see or contest the reasons, and gains +10 efficiency for the staff time saved.",
        "A detailed explanation earns +15 on both, plus +5 equity because plain language helps patients with low health literacy, for −5 efficiency.",
        "A basic explanation sits between, at +5 on both.",
      ],
      areas: "Technology Governance and Responsible Innovation; privacy, data and digital rights; AI.",
    },
    V6: {
      why: "Any ranking system makes mistakes, and an appeal is how a wrongly ranked patient gets a decision corrected. A second clinician gives a quick check; an independent panel gives the strongest check, but it takes longer and sees more of the patient’s records, which matters when a bed is needed within hours.",
      support: [
        "WHO (2021) says there should be mechanisms for questioning and redress for people adversely affected by decisions based on algorithms.",
        "UNESCO (2021) names responsibility and accountability as a principle.",
        "RA 10173 governs how reviewers may access and use patient records.",
      ],
      limits: "We assume that appeals are decided fast enough to matter, in hours rather than weeks, that patients know they can appeal, and that reviewers are truly independent. The model does not count how many appeals the hospital would receive.",
      scores: [
        "Independent review has the largest accountability gain (+20) and +15 public trust, but the largest efficiency cost (−15), and −5 privacy (revised from 0) because outside reviewers see records.",
        "No appeal scores −15 on accountability and on public trust, and −10 on equity, since the patients least able to push back informally lose most; it gains +10 efficiency.",
        "Clinician reassessment gives +10 safety, because a second clinician catches errors, for −5 efficiency.",
      ],
      areas: "Technology Governance and Responsible Innovation; ethical frameworks: rights and duties.",
    },
    V7: {
      why: "The AI runs on servers that use electricity. On a fossil-fuel grid, more computing means more emissions, which harm the environment and public health. Energy-efficient hardware cuts the energy used; renewable power cuts the emissions further, but costs more up front.",
      support: [
        "The Green Software Foundation’s carbon-aware computing guidance shows that the same computing work emits less carbon when it runs on cleaner electricity.",
        "WHO (2021) says AI systems should be designed to minimise their environmental consequences and increase energy efficiency.",
        "UNESCO (2021) lists environment and ecosystem flourishing as a value, and the ACM Code of Ethics (1.1) asks computing professionals to promote environmental sustainability.",
      ],
      limits: "We assume that the hospital can get renewable power, that the AI’s computing is a large enough share of the hospital’s energy use to matter, and that efficient hardware does the work as well as the old servers. The model does not count the e-waste from replacing hardware.",
      scores: [
        "Renewable power has the largest sustainability gain in the model (+25), because it removes most of the emissions, and +5 public trust, at −5 efficiency (revised from 0) for the higher upfront cost.",
        "Energy-efficient computing gets +15 sustainability for using less energy for the same work, and +5 efficiency for lower bills.",
        "Conventional computing scores −15 on sustainability and +10 efficiency (revised from 0), because it needs no new spending.",
      ],
      areas: "Computing and Sustainability.",
    },
  };
  variables.forEach((v) => { v.notes = ruleNotes[v.id]; });

  // DRAFT interactions (Claude-drafted, group to verify). Each uses a different pair of variables.
  // A case fires when every listed variable has one of the listed options.
  // `because` and `sources` are kept as the group's notes; since 19 Dec 2026 the site no longer shows them.
  const interactions = [
    { id: 'I1', pair: ['V1', 'V3'], draft: true,
      title: 'Equity needs information about disadvantage',
      because: 'An equity adjustment can only correct for disadvantage the system can see. Socioeconomic data lets it work; without that data it has little to act on. Collecting that data still costs privacy, which the Patient data processing effects already count.',
      sources: ['WHO (2021): inclusiveness and equity', 'RA 11223 Universal Health Care Act: equitable access'],
      cases: [
        { when: { V1: ['equity'], V3: ['essential'] }, fx: { HE: -10 },
          note: 'Urgency + equity runs on essential clinical data only, so the equity adjustment has little to work with.' },
        { when: { V1: ['equity'], V3: ['socio', 'profiling'] }, fx: { HE: 5 },
          note: 'Socioeconomic data lets the equity adjustment reach patients who face real barriers.' },
      ] },
    { id: 'I2', pair: ['V2', 'V4'], draft: true,
      title: 'Automation without bias checks',
      because: 'Bias in a ranking model only harms patients if nobody catches it. Clinician review and regular bias assessment are the two checks; removing both lets any bias run at full scale.',
      sources: ['WHO (2021): human oversight and accountability', 'NIST AI RMF 1.0: measure and manage harmful bias', 'WMA (2025): physician-in-the-loop'],
      cases: [
        { when: { V2: ['automatic'], V4: ['none'] }, fx: { HE: -10, PT: -10 },
          note: 'Fully automated allocation with no bias assessment applies any bias at scale, with no clinician or audit to catch it.' },
      ] },
    { id: 'I3', pair: ['V5', 'V6'], draft: true,
      title: 'Appeals need reasons',
      because: 'A person can only contest a decision whose reasons they can see. An appeal path without explanations is weaker; detailed explanations make an independent review stronger.',
      sources: ['WHO (2021): transparency and explainability', 'UNESCO (2021): transparency and explainability', 'RA 10173 Data Privacy Act: right to be informed'],
      cases: [
        { when: { V5: ['none'], V6: ['reassessment', 'independent'] }, fx: { AC: -10, PT: -5 },
          note: 'Patients can appeal, but with no explanation they cannot see what to contest.' },
        { when: { V5: ['detailed'], V6: ['independent'] }, fx: { PT: 5 },
          note: 'Independent reviewers and patients can check a detailed, accessible explanation.' },
      ] },
    { id: 'I4', pair: ['V4', 'V7'], draft: true,
      title: 'The energy cost of monitoring depends on the power source',
      because: 'Continuous bias monitoring keeps computers running around the clock. How much that harms the environment depends on how the computing is powered.',
      sources: ['Green Software Foundation: carbon-aware computing', 'WHO (2021): AI that is responsive and sustainable'],
      cases: [
        { when: { V4: ['continuous'], V7: ['conventional'] }, fx: { ES: -5 },
          note: 'Continuous monitoring on conventional computing adds energy use from conventional power.' },
        { when: { V4: ['continuous'], V7: ['renewable'] }, fx: { ES: 5 },
          note: 'Renewable power offsets part of the energy cost of continuous monitoring.' },
      ] },
  ];

  const ids = indicators.map((i) => i.id);
  const varById = Object.fromEntries(variables.map((v) => [v.id, v]));
  const optionOf = (state, varId) => varById[varId].options.find((o) => o.id === state[varId]);

  const defaults = () => Object.fromEntries(variables.map((v) => [v.id, v.options[0].id]));

  function matches(when, state) {
    return Object.entries(when).every(([varId, allowed]) => allowed.includes(state[varId]));
  }

  // Score every indicator: start at the baseline, add each chosen option's effects,
  // add the effects of any interaction case that fires, then cap at 0–100.
  function score(state) {
    const raw = Object.fromEntries(ids.map((id) => [id, MODEL.baseline]));
    const parts = Object.fromEntries(ids.map((id) => [id, [{ label: 'Starting value', value: MODEL.baseline, kind: 'base' }]]));
    for (const v of variables) {
      const opt = optionOf(state, v.id);
      opt.fx.forEach((value, i) => {
        raw[ids[i]] += value;
        if (value) parts[ids[i]].push({ label: opt.label, value, kind: 'rule' });
      });
    }
    const active = [];
    for (const ix of interactions) {
      for (const c of ix.cases) {
        if (!matches(c.when, state)) continue;
        active.push({ interaction: ix, case: c });
        for (const [id, value] of Object.entries(c.fx)) {
          raw[id] += value;
          parts[id].push({ label: `${ix.id} (draft interaction)`, value, kind: 'interaction' });
        }
      }
    }
    const scores = Object.fromEntries(ids.map((id) => [id, Math.max(0, Math.min(100, raw[id]))]));
    return { scores, raw, parts, active };
  }

  // Context data from the same document.
  const hospital = {
    beds: [
      { name: 'General medicine', beds: 30, use: 'Adult medical admissions' },
      { name: 'Surgery', beds: 20, use: 'Preoperative and postoperative care' },
      { name: 'Obstetrics and maternity', beds: 15, use: 'Pregnant and postpartum patients' },
      { name: 'Pediatrics', beds: 12, use: 'Infants, children, and adolescents' },
      { name: 'Intensive Care Unit', beds: 8, use: 'Critically ill patients needing continuous monitoring' },
      { name: 'Emergency observation', beds: 5, use: 'Short-term assessment and stabilization' },
      { name: 'Isolation', beds: 5, use: 'Patients requiring transmission-based precautions' },
      { name: 'Flexible or surge capacity', beds: 5, use: 'Overflow, outbreaks, and emergency demand' },
    ],
    factors: [
      { name: 'Clinical urgency', weight: 30, signs: ['How soon care is needed', 'Emergency signs', 'Need for immediate treatment'],
        consequence: 'Death or serious harm from delay', why: 'Prioritizes time-sensitive care' },
      { name: 'Severity of illness', weight: 25, signs: ['Stability of vital signs', 'Seriousness of the condition', 'Level of care needed'],
        consequence: 'Complications, organ failure, or disability', why: 'Severe illness needs faster access' },
      { name: 'Risk of deterioration', weight: 20, signs: ['Chance of getting worse', 'Speed of worsening', 'Need for close monitoring'],
        consequence: 'Emergency intervention, ICU transfer, or death', why: 'Identifies patients likely to become critical' },
      { name: 'Specialized-bed need', weight: 15, signs: ['Type of bed needed', 'Medical equipment needed', 'Specialist staff needed'],
        consequence: 'Unsafe treatment in an unsuitable bed', why: 'Ensures clinically appropriate placement' },
      { name: 'Expected clinical benefit', weight: 10, signs: ['Chance of improvement', 'Prevention of complications', 'Prevention of death or permanent harm'],
        consequence: 'Lost benefit if admission is delayed', why: 'Connects admission to meaningful benefit' },
    ],
  };

  const MODEL = {
    baseline: 50, // assumption: the data document gives no starting value; the course sample uses 50
    indicators, areas, variables, interactions, hospital,
    ids, varById, defaults, score, matches, optionOf, placeholder,
    who: (variable, option) => ({
      gains: option.gains || placeholder(`who gains with “${option.label}”`),
      loses: option.loses || placeholder(`who loses with “${option.label}”`),
    }),
    notes: (variable) => {
      const n = variable.notes || {};
      return {
        why: n.why || placeholder('why these rules exist'),
        support: n.support || placeholder('what supports them: sources from the References page'),
        limits: n.limits || placeholder('assumptions and limitations'),
        scores: n.scores || placeholder('how these effect sizes were set'),
        areas: n.areas || placeholder('course areas these rules apply'),
      };
    },
  };
  window.MODEL = MODEL;
})();
