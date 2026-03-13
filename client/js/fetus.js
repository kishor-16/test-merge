/** 
 * Fetus Development System Logic
 * Handles Dashboard Integration and the Interactive Timeline
 */

let currentSelectedWeek = null;

// 1. Dashboard Integration
function initFetusDashboard(pregnancyWeek) {
    const data = fetusData[pregnancyWeek] || fetusData[40]; // Fallback to 40 if over
    
    const weekEl = document.getElementById('fetusDashboardWeek');
    const sizeEl = document.getElementById('fetusDashboardSize');
    const weightEl = document.getElementById('fetusDashboardWeight');
    const descEl = document.getElementById('fetusDashboardDesc');
    const imgEl = document.getElementById('fetusDashboardImg');
    const milestoneEl = document.getElementById('milestoneBanner');

    if (weekEl) weekEl.innerText = `Week ${pregnancyWeek}`;
    if (sizeEl) sizeEl.innerText = `Size: ${data.size}`;
    if (weightEl) weightEl.innerText = `Weight: ${data.weight}`;
    if (descEl) descEl.innerText = data.development;
    if (imgEl) imgEl.src = `/fetus_images/week${pregnancyWeek}.png`;

    // Milestone logic
    if (milestoneEl) {
        if ([14, 28, 39].includes(pregnancyWeek)) {
            milestoneEl.style.display = 'block';
            milestoneEl.innerHTML = `✨ New Pregnancy Stage Reached<br><small>${pregnancyWeek === 14 ? 'Second Trimester' : (pregnancyWeek === 28 ? 'Third Trimester' : 'Full Term')}</small>`;
        } else {
            milestoneEl.style.display = 'none';
        }
    }
}

// 2. Interactive Timeline & Main Panel
function initFetusTimeline(currentWeek) {
    const timeline = document.getElementById('fetusTimeline');
    if (!timeline) return;

    timeline.innerHTML = '';
    currentSelectedWeek = currentWeek;

    // Create week nodes (Week 2 to 41)
    for (let w = 2; w <= 41; w++) {
        const node = document.createElement('div');
        node.className = `timeline-node ${w === currentWeek ? 'current' : ''} ${w < currentWeek ? 'past' : 'future'}`;
        node.id = `week-node-${w}`;
        node.innerHTML = `
            <div class="node-card">
                <img src="/fetus_images/week${w}.png" alt="Week ${w}" loading="lazy">
                <span>Week ${w}</span>
            </div>
        `;
        node.onclick = () => selectWeek(w);
        timeline.appendChild(node);
    }

    updateMainPanel(currentWeek);
    
    // Auto-center current week after a short delay for rendering
    // Using requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
        setTimeout(() => centerWeekInTimeline(currentWeek, true), 300);
    });
}

function selectWeek(week) {
    if (currentSelectedWeek === week) return;
    
    const prevNode = document.querySelector('.timeline-node.selected');
    if (prevNode) prevNode.classList.remove('selected');
    
    const newNode = document.getElementById(`week-node-${week}`);
    if (newNode) newNode.classList.add('selected');

    currentSelectedWeek = week;
    updateMainPanel(week);
    centerWeekInTimeline(week);
}

function updateMainPanel(week) {
    const data = fetusData[week] || fetusData[40];
    const imgEl = document.getElementById('fetusLargeImg');
    const weekEl = document.getElementById('fetusMainWeek');
    const sizeEl = document.getElementById('fetusMainSize');
    const weightEl = document.getElementById('fetusMainWeight');
    const descEl = document.getElementById('fetusMainDesc');
    const milestoneLabel = document.getElementById('fetusMilestoneLabel');

    // Smooth fade effect
    if (imgEl) {
        imgEl.style.opacity = '0';
        setTimeout(() => {
            imgEl.src = `/fetus_images/week${week}.png`;
            imgEl.onload = () => imgEl.style.opacity = '1';
        }, 300);
    }

    if (weekEl) weekEl.innerText = `Week ${week}`;
    if (sizeEl) sizeEl.innerText = data.size;
    if (weightEl) weightEl.innerText = data.weight;
    if (descEl) descEl.innerText = data.development;

    // Milestone logic for main panel
    if (milestoneLabel) {
        const isMilestone = [14, 28, 39].includes(week);
        milestoneLabel.style.display = isMilestone ? 'block' : 'none';
        if (isMilestone) {
            milestoneLabel.innerHTML = `<div>New Pregnancy Stage Reached</div><small>${week === 14 ? '2nd Trimester' : (week === 28 ? '3rd Trimester' : 'Full Term')}</small>`;
        }
    }
}

function centerWeekInTimeline(week, immediate = false) {
    const timeline = document.getElementById('fetusTimeline');
    const node = document.getElementById(`week-node-${week}`);
    if (!timeline || !node) return;

    const container = timeline.parentElement;
    const containerWidth = container.offsetWidth;
    const nodeOffset = node.offsetLeft;
    const nodeWidth = node.offsetWidth;

    // Displacement = Center - NodePosition
    // The timeline starts at node[0].offsetLeft.
    // To center node w: -(node.offsetLeft + node.offsetWidth/2) + containerWidth/2
    const displacement = -(nodeOffset + nodeWidth / 2) + (containerWidth / 2);
    
    timeline.style.transition = immediate ? 'none' : 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
    timeline.style.transform = `translateX(${displacement}px)`;
}

// Utility for preloading (optional performance boost)
function preloadAdjacentImages(week) {
    const images = [week - 1, week, week + 1].filter(w => w >= 2 && w <= 41);
    images.forEach(w => {
        const img = new Image();
        img.src = `/fetus_images/week${w}.png`;
    });
}
