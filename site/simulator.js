const $ = (id) => document.getElementById(id);
const ids = ['urgency', 'fairness', 'oversight', 'data', 'explain', 'appeal', 'compute', 'security'];
const labels = { equity: 'Equity & social justice', governance: 'Governance & responsible innovation', safety: 'Clinical safety', privacy: 'Privacy & digital rights', securityScore: 'Cybersecurity resilience', sustainability: 'Computing sustainability', efficiency: 'Operational efficiency', load: 'Resource load (lower is better)' };
const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

function calculate() {
    const urgency = +$('urgency').value;
    $('urgencyOut').value = urgency;
    const scores = { equity: 50, governance: 45, safety: 55, privacy: 60, securityScore: 45, sustainability: 55, efficiency: 55, load: 35 };
    const notes = [];

    scores.safety += (urgency - 60) * .35; scores.efficiency += (urgency - 60) * .25; scores.equity -= Math.max(0, urgency - 65) * .22;
    const fairness = $('fairness').value;
    if (fairness === 'group') { scores.equity += 19; scores.governance += 10; scores.load += 5; notes.push(['Patients from historically under-served groups gain from bias testing.', 'Staff carry added audit work; individual exceptions can be hidden by group averages.']); }
    if (fairness === 'vulnerability') { scores.equity += 25; scores.safety -= 4; scores.governance += 6; scores.load += 8; notes.push(['People facing poverty, disability barriers, or weak access histories gain an explicit safeguard.', 'Some equally urgent patients may wait longer; defining vulnerability can be contested.']); }
    if (fairness === 'none') { scores.efficiency += 8; scores.equity -= 15; notes.push(['Patients with complete, high-quality records gain from a simpler ranking.', 'Groups with missing or historically biased data risk systematic disadvantage.']); }

    const oversight = $('oversight').value;
    if (oversight === 'auto') { scores.efficiency += 16; scores.governance -= 18; scores.safety -= 7; scores.load -= 8; notes.push(['Patients may receive faster decisions.', 'Clinicians and patients lose a routine checkpoint against model error.']); }
    if (oversight === 'review') { scores.governance += 16; scores.safety += 12; scores.load += 7; notes.push(['Patients gain a professional judgment check.', 'Clinicians face review workload and possible automation bias.']); }
    if (oversight === 'committee') { scores.governance += 24; scores.safety += 17; scores.efficiency -= 15; scores.load += 18; notes.push(['Borderline cases gain broader accountability.', 'Time-critical patients may lose from slower allocation.']); }

    const data = $('data').value;
    if (data === 'minimal') { scores.privacy += 22; scores.securityScore += 8; scores.equity -= 3; scores.safety -= 3; scores.load -= 4; notes.push(['All patients gain from lower exposure of sensitive information.', 'The model may miss social barriers and relevant clinical context.']); }
    if (data === 'social') { scores.equity += 18; scores.safety += 5; scores.privacy -= 9; scores.securityScore -= 4; scores.load += 7; notes.push(['Patients facing structural disadvantage gain context-sensitive scoring.', 'Sensitive social data creates privacy, consent, and stigma risks.']); }
    if (data === 'broad') { scores.safety += 13; scores.efficiency += 8; scores.privacy -= 27; scores.securityScore -= 13; scores.sustainability -= 8; scores.load += 12; notes.push(['Complex patients may gain from richer longitudinal information.', 'Everyone bears larger breach, surveillance, and computing risks.']); }

    const explain = $('explain').value;
    if (explain === 'low') { scores.efficiency += 7; scores.governance -= 17; scores.equity -= 7; scores.load -= 3; }
    if (explain === 'reason') { scores.governance += 14; scores.equity += 6; scores.load += 4; }
    if (explain === 'full') { scores.governance += 24; scores.equity += 9; scores.efficiency -= 5; scores.load += 9; }
    const appeal = $('appeal').value;
    if (appeal === 'none') { scores.efficiency += 10; scores.governance -= 18; scores.equity -= 12; scores.load -= 6; }
    if (appeal === 'rapid') { scores.governance += 14; scores.equity += 10; scores.safety += 6; scores.load += 7; }
    if (appeal === 'independent') { scores.governance += 23; scores.equity += 15; scores.efficiency -= 11; scores.load += 16; }
    const compute = $('compute').value;
    if (compute === 'realtime') { scores.safety += 8; scores.efficiency += 8; scores.sustainability -= 22; scores.governance -= 5; scores.load += 16; notes.push(['Rapidly changing hospital conditions are reflected sooner.', 'Energy use, instability, and monitoring burden increase.']); }
    if (compute === 'daily') { scores.sustainability += 5; scores.governance += 6; scores.load += 4; }
    if (compute === 'efficient') { scores.sustainability += 24; scores.governance += 9; scores.efficiency += 3; scores.safety -= 5; scores.load -= 7; notes.push(['The hospital and environment gain from simpler, lower-compute operation.', 'Less frequent validation may detect drift more slowly.']); }
    const security = $('security').value;
    if (security === 'basic') { scores.securityScore -= 20; scores.efficiency += 5; scores.load -= 6; }
    if (security === 'strong') { scores.securityScore += 22; scores.governance += 7; scores.load += 7; }
    if (security === 'hardened') { scores.securityScore += 34; scores.governance += 11; scores.efficiency -= 5; scores.load += 15; }

    Object.keys(scores).forEach((key) => scores[key] = clamp(scores[key]));
    render(scores, notes);
}

function render(scores, notes) {
    const indicators = $('indicators');
    if (indicators) indicators.innerHTML = Object.entries(scores).map(([key, value]) => {
        const color = value < 45 ? 'bg-error' : value < 70 ? 'bg-warning' : 'bg-success';
        return `<div><div class="mb-1 flex items-center justify-between gap-4 font-semibold text-(--color-heading)"><span>${labels[key]}</span><span class="whitespace-nowrap">${value}/100</span></div><div class="h-3 w-full overflow-hidden rounded-full bg-base-300"><span class="block h-full rounded-full ${color}" style="width:${value}%"></span></div></div>`;
    }).join('');
    const balanced = Math.round((scores.equity + scores.governance + scores.safety + scores.privacy + scores.securityScore + scores.sustainability + scores.efficiency + (100 - scores.load)) / 8);
    const overall = $('overall');
    if (overall) overall.textContent = `Balanced policy index: ${balanced}/100. This average is a discussion aid, not a moral verdict; a high average can hide a serious low score.`;
    $('tradeoffs').innerHTML = notes.slice(0, 6).map(([gain, cost]) => `<article class="rounded-lg bg-accent p-4 md:p-5 text-base-content animate-fade-in-up"><p><strong class="text-(--color-heading)">Gains:</strong> ${gain}</p><p><strong class="text-(--color-heading)">Costs/risks:</strong> ${cost}</p></article>`).join('') || '<p>Use the controls to reveal trade-offs.</p>';
    $('lenses').innerHTML = `<p><span class="inline-block rounded-full bg-accent px-3 py-1 text-sm text-base-content">Utilitarianism</span> asks whether total health benefit and speed improve. Current efficiency: <strong class="text-(--color-heading)">${scores.efficiency}</strong>.</p><p><span class="inline-block rounded-full bg-accent px-3 py-1 text-sm text-base-content">Justice / Rawlsian fairness</span> asks whether the least advantaged are protected. Current equity: <strong class="text-(--color-heading)">${scores.equity}</strong>.</p><p><span class="inline-block rounded-full bg-accent px-3 py-1 text-sm text-base-content">Rights and duties</span> stresses privacy, explanation, appeal, and professional accountability. Governance/privacy: <strong class="text-(--color-heading)">${scores.governance}/${scores.privacy}</strong>.</p>`;
}

ids.forEach((id) => {
    $(id).addEventListener('input', calculate);
    $(id).addEventListener('change', calculate);
});
$('reset').addEventListener('click', () => location.reload());
calculate();
