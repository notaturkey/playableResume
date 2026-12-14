import { EDUCATION, JOBS, SKILL_GROUPS, jobById, skillById } from './resume.js';

/*
  Level maps are built from ASCII chunks. Each chunk is bottom-aligned to
  ROWS rows and right-padded, then chunks are joined left-to-right.

  #  solid ground          =  one-way platform     >  <  conveyor (solid)
  ^  spikes                P  player start          C  checkpoint
  b  bug (crawler)         f  glitch (flyer)        t  flaky-test turret
  s  skill pickup*         T  terminal*             N  NPC*
  i  sign*                 h  heart (restore HP)    M  moving platform
  O  OhSillyScope panel    R  rocket (decor)        E  exit
  B  boss arena starts at this column

  * assigned in order of appearance from the stage's lists below.
*/

export const TILE = 32;
export const ROWS = 17;

function chunk(str) {
  const lines = str.replace(/^\n+|\n+$/g, '').split('\n');
  while (lines.length < ROWS) lines.unshift('');
  const w = Math.max(...lines.map((l) => l.length));
  return lines.map((l) => l.padEnd(w, ' '));
}
function join(...chunks) {
  return Array.from({ length: ROWS }, (_, r) => chunks.map((c) => c[r]).join(''));
}

const G3 = (w) => '#'.repeat(w);

// ─────────────────────────────── Stage 1 · UCCS ───────────────────────────────
const S1 = join(
  chunk(`
                    s
              s   =====
  P   i
${G3(26)}
${G3(26)}
${G3(26)}`),
  chunk(`
            s

    i                  b
########   ######   ##########
########   ######   ##########
########   ######   ##########`),
  chunk(`
                        s
                      #####
                 ###  #####
  N   T   i s    ###  #####   b
${G3(34)}
${G3(34)}
${G3(34)}`),
  chunk(`
       f               f

          s    s
   O                   h   C
${G3(32)}
${G3(32)}
${G3(32)}`),
  chunk(`
                s

             ======

           s                  s
  i      ======            ======
                     b
${G3(36)}
${G3(36)}
${G3(36)}`),
  chunk(`
                 s
           s          s

    b          b           h     E
##########   ########   #############
##########   ########   #############
##########   ########   #############`),
);

// ─────────────────────────────── Stage 2 · Samtec ─────────────────────────────
const S2 = join(
  chunk(`
                        s
                 s
  P i      N   T        b
##########>>>>>>>>>###########
##############################
##############################`),
  chunk(`
               s

             M
                          t   b
########              ############
########              ############
########              ############`),
  chunk(`
                    s
                 =======

        s                    f
      ======
   T              h        b    C
####<<<<<<<<<<######################
####################################
####################################`),
  chunk(`
                         s
                       #####
           s           #####      s
         ####          #####
   t     ####    b     #####   t    T
########################################
########################################
########################################`),
  chunk(`
                    s


             M     ###      M

    b                                  h  E
#########                       ############
#########                       ############
#########                       ############`),
);

// ─────────────────────────────── Stage 3 · NASA intern ────────────────────────
const S3 = join(
  chunk(`
                    s
  P i      N   T              b
################################
################################
################################`),
  chunk(`
                  s
               =======


         ======          f


    f                          T
####################################
####################################
####################################`),
  chunk(`
            s

                          M
  C     t        b                 h
##############    #####      #########
##############    #####      #########
##############    #####      #########`),
  chunk(`
                s
              =====
      f                   f

   T       b         s          R    E
########################################
########################################
########################################`),
);

// ─────────────────────────────── Stage 4 · Jacobs @ KSC ───────────────────────
const S4 = join(
  chunk(`
                  s
  P i      N  T            t
##################################
##################################
##################################`),
  chunk(`
                     s
                    ===
          s                       s
        #####      #####       #####
        #####      #####       #####
        #####  ^^^ #####  ^^^  #####  b
########################################
########################################
########################################`),
  chunk(`
     f         s            f

          M          M

 T                          C   h
#####                    ###########
#####                    ###########
#####                    ###########`),
  chunk(`
                    s
                  =====

   t        b        T     s  h
##################################
##################################
##################################`),
  chunk(`
B    =====          =====


              E
${G3(30)}
${G3(30)}
${G3(30)}`),
);

// ─────────────────────────────── Stage 5 · Gluwa ──────────────────────────────
const S5 = join(
  chunk(`
                    s       s
  P i      N  T                   b
####################################
####################################
####################################`),
  chunk(`
                  s
               =======
        s                       s
      #####              M    #####
      #####                   #####


####                                 ###
####                                 ###
####                                 ###`),
  chunk(`
                       s
                     =====

  C   T      t    s           b   s  h
######################################
######################################
######################################`),
  chunk(`
                    s
                 =======

                          s
          ======      ======

     f                         f
    s   =====


                                 s
                                     b
########################################
########################################
########################################`),
  chunk(`
             s

       M            M

                              T   h
###                      ###########
###                      ###########
###                      ###########`),
  chunk(`
                    s
               =====
  C    T    b            t     s
##################################
##################################
##################################`),
  chunk(`
B   ======          ======


              E
${G3(30)}
${G3(30)}
${G3(30)}`),
);

// ─────────────────────────────── Content lists ────────────────────────────────
const courses = EDUCATION.courses.map((c, i) => ({ id: `course-${i}`, name: c, desc: 'Coursework · B.S. Computer Science, UCCS' }));
const bulletTerminals = (jobId, host) =>
  jobById(jobId).bullets.map((b, i) => ({ id: `${jobId}-${i}`, title: `${host}:~$ cat impact_0${i + 1}.log`, lead: b.lead, text: b.text }));

const samtecSkills = [
  { id: 'nodejs', name: 'Node.js', desc: 'Built a data collection app integrated directly with manufacturing instruments.' },
  { id: 'electron', name: 'Electron', desc: 'Desktop app capturing real-time testing and production data.' },
  { id: 'csharp', name: 'C#', desc: 'Migrated critical manufacturing data pipelines.' },
  { id: 'dotnet', name: '.NET', desc: 'Pipelines feeding Power BI dashboards.' },
  { id: 'powerbi', name: 'Power BI', desc: 'Actionable insights into product yield and performance trends.' },
  { id: 'ec2', name: 'AWS EC2', desc: 'Scalable, reliable infrastructure for data-driven operations.' },
  { id: 'ecs', name: 'AWS ECS', desc: 'Containerized deployment on AWS.' },
  { id: 'beanstalk', name: 'Elastic Beanstalk', desc: 'Managed cloud-based software deployment on AWS.' },
  { id: 'elasticsearch', name: 'Elasticsearch', desc: 'Search and analytics for manufacturing data.' },
];
const nasaSkills = [
  { id: 'container-research', name: 'Container Platform Research', desc: 'Evaluated moving NASA’s custom-built container system to an industry-standard platform.' },
  { id: 'artemis1', name: 'Artemis I CI/CD', desc: 'Maintained and supported build, test, and deploy pipelines.' },
  { id: 'artemis2', name: 'Artemis II CI/CD', desc: 'Reliable, consistent pipelines for mission software.' },
  { id: 'test-reporting', name: 'Test Reporting Tools', desc: 'Improved systems that aggregate build and release results.' },
  { id: 'pipeline-viz', name: 'Pipeline Visualization', desc: 'Better visibility into test outcomes and faster issue diagnosis.' },
];
const jacobsSkills = [
  { id: 'containerized-builds', name: 'Containerized Builds', desc: 'Legacy builds → production-grade container images for the Launch Control System.' },
  { id: 'makefiles', name: 'Legacy Makefile Surgery', desc: 'Adapted legacy Makefiles and source code for containers.' },
  { id: 'unit-testing', name: 'Unit Testing', desc: 'Comprehensive tests for gigabytes of mission-critical software.' },
  { id: 'custom-scripting', name: 'Build Optimization Scripting', desc: 'Custom scripting and tuning on legacy hardware.' },
  { id: 'on-demand', name: 'On-Demand Containers', desc: 'Build and release agents instantiated and managed on demand.' },
  { id: 'autoscale', name: 'Auto-Scaling', desc: 'System resources scale automatically with usage.' },
  { id: 'host-health', name: 'Host Health Monitoring', desc: 'Continuous monitoring of host machine health.' },
];
const gluwaSkills = SKILL_GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g.name })));

export const STAGES = [
  {
    id: 'uccs',
    theme: 'campus',
    name: 'UCCS',
    place: 'University of Colorado – Colorado Springs',
    years: 'Graduated May 2020',
    role: 'B.S. Computer Science · Minor in Statistics · GPA 3.4',
    objective: 'Collect all 13 courses and walk through graduation.',
    color: '#7cc4ff',
    map: S1,
    skills: courses,
    skillLabel: 'Courses',
    terminals: [
      { id: 'transcript', title: 'registrar.uccs.edu:~$ cat transcript.txt', lead: EDUCATION.degree + ' — ' + EDUCATION.minor, text: `${EDUCATION.school} · Graduated ${EDUCATION.date} · GPA ${EDUCATION.gpa}` },
    ],
    npcs: [
      { name: 'Professor', sprite: 'npc2', lines: ['Welcome to UCCS! Thirteen courses stand between you and a Computer Science degree.', 'Grab every one. And squash any bugs on the way — trust me, there will be bugs.'] },
    ],
    signs: ['← → move · SPACE jump\n(hold for higher)', 'BUGS AHEAD\nX or J to swing', 'E to read terminals\nand talk to people', 'press ↓ to drop\nthrough thin platforms'],
    intro: [{ who: '', text: 'Colorado Springs. A young developer with a ball, a chain, and a dangerous amount of caffeine sets out to build a career.' }],
    exitLabel: 'GRADUATION',
    unlock: { name: 'DOUBLE JUMP', text: 'Press jump again in mid-air.' },
  },
  {
    id: 'samtec',
    theme: 'factory',
    name: 'Samtec',
    place: 'Samtec Microelectronics · Colorado Springs',
    years: 'Aug 2019 – May 2020',
    role: 'Software Engineer Co-op',
    objective: 'Wire the factory floor into the cloud. Read the terminals to see what shipped.',
    color: '#ffb347',
    map: S2,
    skills: samtecSkills,
    skillLabel: 'Skills',
    terminals: bulletTerminals('samtec', 'samtec-floor'),
    npcs: [
      { name: 'Floor Supervisor', sprite: 'npc1', lines: ['Welcome to the floor, co-op! Our instruments spit out test data all day long.', 'Nobody is capturing any of it. Think you can wire something up?'] },
    ],
    signs: ['NEW: DOUBLE JUMP\npress jump again mid-air'],
    exitLabel: 'CLOCK OUT',
    unlock: { name: 'CHARGE SWING', text: 'Hold X, then release for a spinning area attack.' },
  },
  {
    id: 'nasa',
    theme: 'kennedy',
    name: 'NASA KSC',
    place: 'NASA — Kennedy Space Center',
    years: 'May 2020 – Aug 2020',
    role: 'Software Engineering Intern',
    objective: 'Keep the Artemis pipelines green and make it to the launch pad.',
    color: '#ff8a5c',
    map: S3,
    skills: nasaSkills,
    skillLabel: 'Skills',
    terminals: bulletTerminals('nasa', 'ksc-intern'),
    npcs: [
      { name: 'Lead Software Architect', sprite: 'npc2', lines: ['Our container system here is custom-built. It works… mostly.', 'Help me research whether an industry-standard platform could replace it. And keep those Artemis pipelines green!'] },
    ],
    signs: ['NEW: CHARGE SWING\nhold X · release to spin'],
    exitLabel: 'LAUNCH CONTROL',
    unlock: { name: 'DASH', text: 'SHIFT or C to dash. You can’t be hurt mid-dash.' },
  },
  {
    id: 'jacobs',
    theme: 'night',
    name: 'Jacobs @ KSC',
    place: 'Jacobs Engineering contractor — NASA’s Kennedy Space Center',
    years: 'Nov 2020 – Nov 2021',
    role: 'DevOps Engineer',
    objective: 'Modernize the Launch Control System build — and face what’s waiting at the end of the hall.',
    color: '#b18cff',
    map: S4,
    skills: jacobsSkills,
    skillLabel: 'Skills',
    terminals: bulletTerminals('jacobs', 'lcs-build'),
    npcs: [
      { name: 'Launch Control Engineer', sprite: 'npc1', lines: ['The Launch Control System build takes FOURTEEN hours on this legacy hardware.', 'Every. Single. Time. Rumor says it has grown a mind of its own down at the end of the hall…'] },
    ],
    signs: ['NEW: DASH\nSHIFT or C · invulnerable'],
    boss: 'build',
    exitLabel: 'SHIP IT',
    unlock: { name: '−70% BUILD TIME', text: 'Your swings are faster now. 14 hours → 4.' },
  },
  {
    id: 'gluwa',
    theme: 'cloud',
    name: 'Gluwa',
    place: 'Gluwa Inc.',
    years: 'Nov 2021 – Present',
    role: 'Lead DevOps Engineer',
    objective: 'Lead the team, own the cloud, and trace whatever is scanning the perimeter.',
    color: '#4dffc3',
    map: S5,
    skills: gluwaSkills,
    skillLabel: 'Skills',
    terminals: bulletTerminals('gluwa', 'gluwa-ops'),
    npcs: [
      { name: 'The Pager', sprite: 'npc2', lines: ['BZZZT. Congratulations — you’re Lead DevOps now.', 'You have a crew of AI agents. Scoped access, guardrails on: they fight bugs, not prod.', 'Also… something is scanning our perimeter. Go find it.'] },
    ],
    signs: ['NEW: AGENT CREW\nyour AI agents fight with you'],
    boss: 'scan',
    exitLabel: 'ALL CLEAR',
  },
];

export const TOTAL_SKILLS = STAGES.reduce((n, s) => n + s.skills.length, 0);

// Abilities available when *starting* stage i (unlocked by finishing earlier stages).
export function abilitiesFor(i) {
  return { doubleJump: i >= 1, charge: i >= 2, dash: i >= 3, fastSwing: i >= 4, drones: i >= 4 };
}

export { JOBS, skillById };
