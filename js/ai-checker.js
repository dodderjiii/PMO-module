// js/ai-checker.js  — replaces the old simulated version.
// Start the API first:  python app.py   (see similarity-api folder)
const API_URL = 'http://127.0.0.1:5000/check';

// Tune these after testing with a few known examples
const LOW_LIMIT = 20;   // below = unique
const HIGH_LIMIT = 40;  // above = high similarity

document.addEventListener('DOMContentLoaded', function () {
    // 1. User Session Sync (unchanged)
    const user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        let displayName = user.name || 'Student';
        if (displayName.includes('@')) displayName = displayName.split('@')[0];
        if (displayName.toLowerCase() === '23-arid-3134') displayName = 'Sehar Babar';
        const nameParts = displayName.trim().split(' ');
        let initials = nameParts[0][0].toUpperCase();
        if (nameParts.length > 1) initials += nameParts[nameParts.length - 1][0].toUpperCase();
        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.innerText = displayName;
        const avatarEl = document.getElementById('userAvatar');
        if (avatarEl) avatarEl.innerText = initials;
    }

    // 2. Character counter (unchanged)
    const descInput = document.getElementById('projectDescInput');
    const charCounter = document.getElementById('charCounter');
    if (descInput && charCounter) {
        descInput.addEventListener('input', function () {
            charCounter.innerText = `${this.value.length}/1000`;
        });
    }

    // 3. Form submit
    const form = document.getElementById('ideaCheckerForm');
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            runAIChecker();
        });
    }
});

function esc(s) {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
}

async function runAIChecker() {
    const btn = document.getElementById('btnCheckIdea');
    const title = document.getElementById('projectTitleInput').value.trim();
    const desc = document.getElementById('projectDescInput').value.trim();
    const domain = document.getElementById('domainSelect').value;
    const tech = document.getElementById('techInput').value.trim();

    if (!title || !desc) {
        alert('Please fill in both the Project Title and Description.');
        return;
    }

    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Analyzing with AI...`;

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description: desc, domain, technologies: tech })
        });
        if (!res.ok) throw new Error('Server returned ' + res.status);
        const data = await res.json();
        showResults(data);
    } catch (err) {
        console.error(err);
        alert('Could not reach the similarity server. Make sure "python app.py" is running.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Check Idea &rarr;`;
    }
}

function showResults(data) {
    const score = Math.round(data.top_score);

    document.getElementById('initialStateBox').style.display = 'none';
    document.getElementById('resultContentBox').style.display = 'block';

    // Circle
    const chart = document.getElementById('resultCircleChart');
    const color = score < LOW_LIMIT ? '#10b981' : (score < HIGH_LIMIT ? '#f59e0b' : '#ef4444');
    if (chart) chart.style.background = `conic-gradient(${color} 0% ${score}%, #e2e8f0 ${score}% 100%)`;
    document.getElementById('scoreText').innerText = `${score}%`;

    // Status box
    const h = document.getElementById('statusHeading');
    const s = document.getElementById('statusSubtext');
    const box = document.getElementById('statusBadgeContainer');
    let verdict;
    if (score < LOW_LIMIT) {
        verdict = 'Unique';
        h.innerText = 'Your idea appears unique!';
        s.innerText = 'The similarity score is low. Your idea is different from previously submitted projects.';
        box.style.background = '#ecfdf5'; box.style.borderColor = '#a7f3d0';
        h.style.color = '#065f46'; s.style.color = '#047857';
    } else if (score < HIGH_LIMIT) {
        verdict = 'Moderate Similarity';
        h.innerText = 'Some overlap found';
        s.innerText = 'Your idea shares concepts with existing projects. Make sure your scope and features are clearly different.';
        box.style.background = '#fffbeb'; box.style.borderColor = '#fde68a';
        h.style.color = '#92400e'; s.style.color = '#b45309';
    } else {
        verdict = 'High Similarity';
        h.innerText = 'High Similarity Detected!';
        s.innerText = 'Consider revising your project title or scope to make it unique.';
        box.style.background = '#fef2f2'; box.style.borderColor = '#fecaca';
        h.style.color = '#991b1b'; s.style.color = '#b91c1c';
    }

    document.getElementById('statVerdict').innerText = verdict;
    document.getElementById('statCheckedCount').innerText = data.checked_projects;
    document.getElementById('statTime').innerText = data.time_seconds + 's';

    // Similar projects list
    const list = document.getElementById('similarProjectsContainer');
    list.innerHTML = data.matches.map(m => {
        const c = m.similarity < LOW_LIMIT ? '#10b981' : (m.similarity < HIGH_LIMIT ? '#f59e0b' : '#ef4444');
        const kw = m.shared_keywords.length
            ? `<div style="font-size:10px; color:#64748b; margin-top:3px;">Shared: ${m.shared_keywords.map(esc).join(', ')}</div>` : '';
        return `
        <div style="background:#f8fafc; padding:10px; border-radius:6px; border:1px solid #e2e8f0; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:12px; color:#0f172a;">${esc(m.project)}</strong>
                <span style="font-size:12px; font-weight:700; color:${c};">${m.similarity}%</span>
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:3px;">${esc(m.summary)}</div>
            ${kw}
        </div>`;
    }).join('');

    // Suggestions (based on the result)
    const top = data.matches[0];
    const tips = [];
    if (score >= LOW_LIMIT) {
        tips.push(['Differentiate from "' + top.project + '"', 'Add a feature or target a different user group that this project does not cover.']);
    }
    tips.push(['Smart Feature Enhancement', 'Add real-time notifications or an AI-based recommendation to increase project value.']);
    if (top.shared_keywords.length) {
        tips.push(['Narrow your scope', 'Overlapping topics: ' + top.shared_keywords.join(', ') + '. Focus on a specific problem within them.']);
    }
    document.getElementById('aiSuggestionsContainer').innerHTML = tips.map(t => `
        <div style="background:#f8fafc; padding:10px; border-radius:6px; border:1px solid #e2e8f0; margin-bottom:8px;">
            <strong style="font-size:12px; color:#0f172a; display:block;">${esc(t[0])}</strong>
            <span style="font-size:11px; color:#64748b;">${esc(t[1])}</span>
        </div>`).join('');
}
