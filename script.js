const toggle = document.querySelector('#theme');

// Chrome opens local PDFs in its viewer when the page runs from disk.
if (location.protocol === 'file:') {
  for (const resume of document.querySelectorAll('[download]')) {
    resume.removeAttribute('download');
    resume.lastChild.textContent = 'Open Resume';
  }
}

function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  toggle.setAttribute('aria-pressed', String(light));
}

// Local files and private windows may block storage.
try {
  setTheme(localStorage.getItem('theme') === 'light');
} catch {}

toggle.addEventListener('click', () => {
  document.documentElement.classList.add('switching');
  setTimeout(() => document.documentElement.classList.remove('switching'), 320);
  const light = !document.documentElement.classList.contains('light');
  setTheme(light);
  try {
    localStorage.setItem('theme', light ? 'light' : 'dark');
  } catch {}
});

const cards = [...document.querySelectorAll('#work article')];
const filters = [...document.querySelectorAll('.filters button')];
const more = document.querySelector('#more');
const work = document.querySelector('#work');
const dialog = document.querySelector('dialog');

const featured = work.querySelector(".cards");
const additional = document.querySelector("#additional-projects");
const extraGrid = additional.querySelector(".cards");
const otherCards = [...extraGrid.children];

function filterProjects(active, expanded = false) {
  for (const button of filters) {
    button.setAttribute('aria-pressed', button === active);
  }
  const all = active === filters[0];
  const matches = cards.filter(card => all || card.dataset.category === active.textContent);
  // Category searches include every case, even when More Projects is collapsed.
  const target = all ? extraGrid : featured;
  if (otherCards[0].parentElement !== target) target.append(...otherCards);
  featured.classList.toggle('featured', all);
  additional.hidden = !expanded;
  work.querySelector('h2').textContent = all ? 'Featured Projects' : active.textContent + ' Projects';
  cards.forEach(card => card.hidden = !matches.includes(card));
  const count = all && !expanded ? featured.children.length : matches.length;
  work.querySelector('[role=status]').textContent = count + ' of ' + matches.length + ' projects';
  more.hidden = !all;
  more.textContent = expanded ? 'Show Less' : 'More Projects (' + otherCards.length + ')';
  more.setAttribute('aria-expanded', expanded);
  highlight();
}

filters.forEach(button => button.onclick = () => filterProjects(button));
more.onclick = () => {
  const expand = more.getAttribute('aria-expanded') !== 'true';
  filterProjects(filters[0], expand);
  if (expand) otherCards[0].querySelector('button').focus();
  else {
    filters[0].focus({preventScroll:true});
    work.scrollIntoView();
  }
};

// Native dialogs handle Escape, focus containment and focus restoration.
let opener;
function openProject(card, trigger) {
    const title = document.createElement('h2');
    title.id = 'project-title';
    title.textContent = card.querySelector('h3').textContent;
    const copy = selector => card.querySelector(selector).cloneNode(true);
    dialog.querySelector('div').replaceChildren(copy('small'), title,
      card.querySelector('template').content.cloneNode(true), copy('.tags'));
    const stack = dialog.querySelector('[data-stack]');
    if (stack) stack.after(dialog.querySelector('.tags'));
    title.tabIndex = -1;
    opener = trigger;
    dialog.showModal();
    title.focus({preventScroll:true});
    dialog.scrollTop = 0;
}
for (const card of cards) {
  const button = card.querySelector('button');
  button.onclick = () => openProject(card,button);
}
document.querySelectorAll('[data-project]').forEach(link => {
  link.onclick = () => openProject(work.querySelector('[data-id="' + link.dataset.project + '"]'),link);
});
function closeProject() {
  dialog.close();
  opener.focus({preventScroll:true});
}
dialog.querySelector('button').onclick = closeProject;
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeProject();
});

const header = document.querySelector('header');
const links = [...document.querySelectorAll('header nav a')];
function highlight() {
  document.querySelector('#progress').style.transform = 'scaleX(' + (scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight)) + ')';
  const edge = header.offsetHeight + Math.min(140, innerHeight * .18);
  let active = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top <= edge);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    active = links.at(-1);
  }
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
filterProjects(filters[0]);
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--header', header.offsetHeight + 'px');
  highlight();
}).observe(document.body);
addEventListener('scroll', highlight, {passive:true});
addEventListener('resize', highlight);

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    if (!motion.matches) continue;
    entry.target.classList.add('entered');
    for (const counter of entry.target.querySelectorAll('.metrics b')) {
      const label = counter.textContent;
      const value = parseFloat(label.replaceAll(',', ''));
      const start = performance.now();
      const format = new Intl.NumberFormat('en-US', {maximumFractionDigits:Number(!Number.isInteger(value))});
      function count(now) {
        const progress = Math.min(1, Math.max(0, (now - start) / 350));
        const current = value * (1 - (1 - progress) ** 3);
        counter.textContent = progress === 1 ? label : label.replace(/[\d,.]+/, format.format(current));
        if (progress < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }
});
document.querySelectorAll('section').forEach(section => observer.observe(section));

const menu = document.querySelector('#menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    const target = document.querySelector(anchor.hash);
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('#menu, #main-nav')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

document.querySelector('time').textContent = new Date().getFullYear();
const email = document.querySelector('.email a');
const statusText = document.querySelector('#contact [role=status]');
document.querySelector('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(email.textContent);
    statusText.textContent = 'Email copied';
    easeIn(statusText);
  } catch {
    const selection = getSelection();
    selection.selectAllChildren(email);
    statusText.textContent = 'Email selected. Use your device’s Copy command.';
  }
};

function appendText(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

// Workflow stages are buttons, so touch, keyboard and pointer users get the same detail.
const stages = [
  ['book', 'I turn user stories into testable rules and clarify gaps.', 'Jira · ClickUp'],
  ['map', 'I map expected paths, boundary values and negative cases.', 'Test cases · Test data'],
  ['code', 'I build repeatable browser tests and run them in parallel.', 'Java · Selenium · TestNG · Maven'],
  ['api', 'I check requests, responses and business rules.', 'REST Assured · SoapUI · Bruno'],
  ['db', 'I trace results back to stored records and effective dates.', 'Oracle SQL · MySQL'],
  ['chart', 'I document failures, verify fixes and share evidence.', 'TestNG Reports · Jira · ClickUp']
];
const workflow = document.querySelector('.workflow');
const contours = document.querySelector('#contours');
for (let angle = 0; angle < 180; angle += 18) {
  const ellipse = document.createElementNS('http://www.w3.org/2000/svg','ellipse');
  ellipse.setAttribute('rx', '155');
  ellipse.setAttribute('ry', '134');
  ellipse.setAttribute('transform', 'rotate(' + angle + ')');
  contours.append(ellipse);
}

// Draw a static bundle of fine curves once. Only the background light moves.
const strands = document.querySelector('#strands');
for (let i = 0; i < 35; i++) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M0 ${510+i*2} C310 ${580-i*8}, 388 ${218+i*11}, 650 ${330+i*2} S880 ${90+i*9}, 1050 ${120-i*5}`);
  strands.append(path);
}

function easeIn(element) {
  if (motion.matches) element.animate([{opacity:.58}, {opacity:1}], {duration:220});
}

function select(buttons, current) {
  buttons.forEach((item, index) => item.setAttribute('aria-pressed', index === current));
}
const nodes = workflow.querySelectorAll('button');
function stage(index) {
  if (workflow.dataset.active === String(index)) return;
  workflow.dataset.active = index;
  document.querySelector('#pointer').style.transform = 'rotate(' + index * 60 + 'deg)';
  easeIn(workflow.querySelector('.stage'));
  const [icon, text, tools] = stages[index];
  select(nodes, index);
  workflow.querySelector('use').setAttribute('href', '#i-' + icon);
  workflow.querySelector('p').textContent = text;
  workflow.querySelector('small').textContent = tools;
}
let chosen = 0;
nodes.forEach((button, index) => {
  button.onclick = () => stage(chosen = index);
  button.onpointerenter = event => { if (event.pointerType === 'mouse') stage(index); };
  button.onfocus = () => stage(index);
});
workflow.onpointerleave = () => stage(chosen);
workflow.onfocusout = event => { if (!workflow.contains(event.relatedTarget)) stage(chosen); };
stage(0);

const comparisons = document.querySelectorAll('.comparison button');
comparisons.forEach((button, index) => button.onclick = () => {
  select(comparisons, index);
  document.querySelectorAll('.bar').forEach((bar, i) => bar.classList.toggle('muted', index < 2 && i !== index));
  document.querySelector('.comparison p').textContent = [
    'Running the suite manually took 24 hours across three browsers.',
    'Parallel execution brought the same suite down to 9 hours.',
    'The same test coverage took 62.5% less time.'
  ][index];
});

const useCases = document.querySelectorAll('#ai button');
useCases.forEach((button, index) => button.onclick = () => {
  select(useCases, index);
  easeIn(document.querySelector("#ai-example"));
  document.querySelector('#ai-example').textContent = [
    'I use prompts to analyze user stories, draft test cases and generate test data for negative scenarios and boundary values.',
    'I use AI to draft Groovy scripts for API automation, work through SQL queries and write shell scripts.',
    'I use AI to explore debugging options, optimize queries, review test coverage and draft defect reports.'
  ][index];
});
useCases[0].click();

// Each row contains a skill, its application and a related case ID.
// Related reading does not imply every tool was used on that project.
const library = {
  'Programming': [
    ['Java','I built a hybrid Selenium framework with reusable page objects and data-driven tests.',1],
    ['Groovy','I generated dynamic transaction IDs and automated API assertions in SoapUI.',0],
    ['Python (Basic)','My Python knowledge is introductory. I used Java for my professional browser framework.',1]
  ],
  'UI Automation': [
    ['Selenium WebDriver','I automated regression across Chrome, Firefox and Edge using a data-driven Java framework.',1],
    ['TestNG','I used DataProvider for Excel rows, ran tests in parallel and captured results in reports.',1],
    ['Maven','I managed dependencies for the Java test framework.',1],
    ['Page Object Model','I separated page interactions from the test scenarios that use them.',1],
    ['Page Factory','I use this Selenium pattern to organize page elements within a page object.',1],
    ['Apache POI','I read Excel rows and supplied them to TestNG as test inputs.',1],
    ['Data-Driven Testing','I ran the same test logic against different sets of inputs.',1]
  ],
  'API Testing': [
    ['REST Assured','I automated six REST APIs at Swayaan and checked results against MySQL.',1],
    ['Postman','I tested 15 REST APIs at Swayaan and checked response data.',1],
    ['SoapUI','I automated seven API scenarios with assertions and dynamic IDs.',0],
    ['Bruno','I tested REST requests and verified task order mappings.',7],
    ['REST','I exercised endpoints and verified returned values against backend data.',7],
    ['SOAP','I checked SOAP services with SoapUI during telecom testing.',0],
    ['JSON','I inspect structured request and response fields when testing APIs.',1],
    ['XML','I checked XML payloads for task orders and XML-to-PDF conversion in technical manuals.',3]
  ],
  'Database Testing': [
    ['Oracle SQL','I identified test data and verified backend transactions, effective dates and database updates.',9],
    ['MySQL','I compared stored records with API responses and values on screen.',1],
    ['SQL*Plus','I used SQL*Plus for Oracle backend checks in the telecom environment.',8],
    ['Joins','I compare related records when validating relationships across data sets.',7],
    ['Subqueries','I narrow test data to records that meet another query’s conditions.',6],
    ['Backend Validation','I checked that expected billing changes reached the database.',8]
  ],
  'Performance Testing': [
    ['Apache JMeter','I ran load and stress tests at Swayaan using Apache JMeter.',1],
    ['Load Testing','I exercised applications under load with JMeter at Swayaan.',1],
    ['Stress Testing','I used JMeter to examine behavior under increased demand.',1]
  ],
  'Linux and Backend': [
    ['Linux','I checked batch processing and file archival in telecom billing systems.',4],
    ['Shell Scripting','I used shell scripts for backend validation and batch processing.',9],
    ['Cron Jobs','I checked scheduled processing during inventory migration.',9],
    ['PuTTY','I worked with Linux environments to check bulk order processing.',4],
    ['SFTP','I use secure file transfer when working with backend files.',4],
    ['Log Analysis','I trace processing failures by reviewing logs alongside data checks.',8]
  ],
  'Tools and DevOps': [
    ['GitLab','I compare code versions when reviewing changes for QA sign-off.',2],
    ['Jenkins (Basic)','I have basic exposure to continuous integration for automated checks.',1],
    ['Jira','I tracked telecom defects and recorded supporting evidence.',2],
    ['ClickUp','I reported and triaged defects across three client projects at Swayaan.',1],
    ['iTrack','I tracked issues during inventory and package validation.',2],
    ['VS Code','I use the editor to work with scripts and application code.',1],
    ['Spring Tool Suite','My Java development tools include Spring Tool Suite.',1]
  ],
  'Testing Methodologies': [
    ['Functional','I tested connected-device functionality through a web application.',5],
    ['Regression','I reran existing workflows after changes and automated repeated checks.',1],
    ['Smoke','I check core functionality before deeper testing.',5],
    ['Sanity','I focus on affected features after a targeted fix.',8],
    ['Integration','I check interactions between service responses and backend records.',0],
    ['System','I check complete application behavior against requirements.',5],
    ['End-to-End','I trace workflows from input files to resulting inventory.',4],
    ['Pair-wise Testing','I use combinations of input pairs to design test coverage.',7],
    ['UAT','I supported user acceptance testing and release checks at Swayaan.',1],
    ['Agile Scrum','I participated in Agile ceremonies and coordinated defect follow-up.',1],
    ['STLC','I work from requirements and test design through execution, evidence and QA sign-off.',2]
  ],
  'AI-Assisted Testing': [
    ['ChatGPT','I draft test scenarios from user stories and explore negative cases.',0],
    ['GitHub Copilot','I use coding assistance to draft scripts for test automation.',0],
    ['Claude','I use AI assistance for test design, investigation and coverage review.',0],
    ['Prompt engineering','I explored prompts and language models including BLOOM during early learning platform development.',10]
  ]
};
const categories = document.querySelector('.categories');
const toolList = document.querySelector('.tools');
function chooseCategory(index) {
  select([...categories.children], index);
  toolList.replaceChildren();
  const rows = Object.values(library)[index];
  rows.forEach(([name, description, id], i) => {
    const button = appendText(toolList, 'button', name);
    button.onclick = () => {
      select([...toolList.children], i);
      const panel = document.querySelector('#application');
      panel.replaceChildren();
      easeIn(panel);
      appendText(panel, 'h3', name);
      appendText(panel, 'p', description);
      const card = work.querySelector('[data-id="' + id + '"]');
      const related = [...card.querySelectorAll('.tags span')].map(el => el.textContent).filter(t => t !== name);
      appendText(panel, 'small', 'Related stack · ' + related.slice(0,4).join(' / '));
      const link = document.querySelector('#related');
      link.textContent = 'Related case · ' + card.querySelector('h3').textContent + ' ↗';
      link.onclick = () => openProject(card, link);
    };
  });
  toolList.firstChild.click();
}
Object.keys(library).forEach((label, index) => {
  appendText(categories, 'button', label).onclick = () => chooseCategory(index);
});
chooseCategory(1);
