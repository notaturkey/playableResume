// Single source of truth for resume content. The game, the skill tree and the
// plain "recruiter view" all render from this file — edit here, not elsewhere.

export const PROFILE = {
  name: 'Thomas McDonald',
  title: 'Lead DevOps Engineer',
  links: [
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/thomas-mcdonald-ii-779303138/' },
    { id: 'github', label: 'GitHub', url: 'https://github.com/notaturkey' },
    { id: 'email', label: 'Email', url: 'mailto:mcdonald.thomas1284@gmail.com', text: 'mcdonald.thomas1284@gmail.com' },
  ],
};

export const EDUCATION = {
  school: 'University of Colorado – Colorado Springs',
  date: 'May 2020',
  degree: 'Bachelor of Science in Computer Science',
  minor: 'Minor in Statistics',
  gpa: '3.4',
  courses: [
    'Data Structures and Algorithms',
    'Assembly Language with MIPS',
    'Concepts of Programming Languages',
    'Design and Analysis of Algorithms',
    'Automata',
    'Privacy and Security',
    'Software Engineering',
    'Artificial Intelligence',
    'Electronic Projects',
    'Compiler Design',
    'Computer Architecture',
    'Operating Systems',
    'Database Systems',
  ],
};

export const PROJECTS = [
  {
    id: 'ohsillyscope',
    name: 'OhSillyScope',
    text: 'A C project running on a Raspberry Pi that reads audio signals from an audio interface and writes the sampled audio to an LED panel. Our band uses it as live visuals — it’s a sight to behold. Someone thought it was cool enough to put in a magazine!',
    link: { label: 'Read it in The MagPi #131 (page 13)', url: 'https://magpi.raspberrypi.com/issues/131' },
  },
];

export const SKILL_GROUPS = [
  {
    id: 'sre',
    name: 'Site Reliability, Observability & Incident Response',
    items: [
      { id: 'grafana', name: 'Grafana · Prometheus · PromQL', desc: 'Dashboards and alerting for cluster health, node performance, and application metrics across production Kubernetes.' },
      { id: 'azmon', name: 'Azure Monitor · Log Analytics (KQL)', desc: 'Metric and log alerts routed to on-call channels, plus audit and connection logging on databases and Key Vaults.' },
      { id: 'ir', name: 'Incident Response', desc: 'Investigating external scans and exposures: tracing attacker activity, scoping impact, and driving firewall and ingress remediation across all environments.' },
      { id: 'nodes', name: 'Blockchain Node Infrastructure', desc: 'Operating validator and RPC fleets across multi-region AKS clusters, including snapshot restores and rolling upgrades.' },
    ],
  },
  {
    id: 'ai',
    name: 'AI Agent Orchestration & Guardrails',
    items: [
      { id: 'crew', name: 'Multi-agent CI/CD', desc: 'Crew files that simulate a full team testing builds, analyzing performance, and summarizing results.' },
      { id: 'guardrails', name: 'Agent Guardrails', desc: 'Scoped agent access to infrastructure, repos, and tooling to surface issues and security concerns without unwanted actions.' },
      { id: 'prompting', name: 'Prompt Engineering', desc: 'DevOps-specific system prompts and token optimization with Caveman to cut costs without losing quality, plus Gemini API access through Google AI Studio.' },
    ],
  },
  {
    id: 'cloud',
    name: 'Cloud Platforms',
    items: [
      { id: 'azure', name: 'Azure', desc: 'App Services, Functions, Container Apps, and ACI for web apps, APIs, and containers. Key Vault, Entra ID, and Managed Identities with RBAC, workload identity federation, and resource locks.' },
      { id: 'gcp', name: 'GCP', desc: 'Least-privilege IAM, GKE, Cloud Run, and Cloud Functions. VPC, firewall rules, load balancing, Cloud NAT, and Cloud DNS. Billing budgets, cost alerts, and Google-hosted blockchain RPC.' },
      { id: 'cloudflare', name: 'Cloudflare', desc: 'DNS, proxying, page rules, Workers, and WAF.' },
    ],
  },
  {
    id: 'iac',
    name: 'Containers, IaC & CI/CD',
    items: [
      { id: 'k8s', name: 'Kubernetes · Docker · Helm · Dapr · Orleans · Service Fabric', desc: 'Production AKS and GKE clusters with governance and version upgrades.' },
      { id: 'terraform', name: 'Terraform · Bicep', desc: 'Repeatable, reviewable provisioning across Azure and GCP.' },
      { id: 'pipelines', name: 'Azure DevOps · GitHub Actions · Jenkins · Octopus Deploy', desc: 'End-to-end build, test, and deploy pipelines with multi-tenant release orchestration.' },
      { id: 'mobile', name: 'Mobile Release Automation', desc: 'Automated iOS and Android builds, code signing, and App Store / Google Play releases.' },
    ],
  },
  {
    id: 'db',
    name: 'Databases',
    items: [
      { id: 'databases', name: 'PostgreSQL · Azure SQL · Cosmos DB · MySQL · MongoDB', desc: 'Schema design, provisioning, access control, tuning, and monitoring.' },
    ],
  },
];

export const JOBS = [
  {
    id: 'gluwa',
    company: 'Gluwa Inc.',
    role: 'Lead DevOps Engineer',
    dates: 'November 2021 – Present',
    bullets: [
      { lead: 'Led the DevOps team', text: 'by assigning tasks, overseeing project integration with DevOps functions, and advising senior leadership on infrastructure strategy and technical direction to align with company objectives.' },
      { lead: 'Enabled seamless deployment across all stages of development', text: 'by designing and managing cloud environments using Infrastructure as Code (IaC), establishing robust CI/CD pipelines, and mentoring developers through their initial cloud deployments.' },
      { lead: 'Owned and managed the company’s cloud presence', text: 'by administering domains, configuring page rules and proxies, and maintaining end-to-end delivery of web content through Cloudflare.' },
      { lead: 'Established operational excellence', text: 'through monitoring, alerting, and escalation tooling — architecting systems with agent-ready observability so AI workflows have the structured signal needed to detect, triage, and escalate incidents autonomously.' },
    ],
  },
  {
    id: 'jacobs',
    company: 'Jacobs Engineering contractor — NASA’s Kennedy Space Center',
    role: 'DevOps Engineer',
    dates: 'November 2020 – November 2021',
    bullets: [
      { lead: 'Modernized NASA’s Launch Control System CI/CD', text: 'pipeline by spearheading the transition from legacy builds to a containerized architecture. Led efforts to identify critical dependencies, troubleshoot complex build issues, adapt legacy Makefiles and source code, and implement comprehensive unit testing — resulting in production-grade container images capable of building and testing gigabytes of mission-critical software for rocket launch support systems.' },
      { lead: 'Cut build times by over 70%,', text: 'reducing a 14-hour process to just 4 hours through custom scripting and optimization on legacy hardware — dramatically improving development velocity and system reliability within highly constrained environments.' },
      { lead: 'Engineered a dynamic container orchestration system', text: 'to optimize NASA’s build and release agents. Designed functionality to instantiate and manage containers on-demand, automatically scale system resources based on usage, and continuously monitor host machine health — enhancing performance and resilience of critical ground systems infrastructure.' },
    ],
  },
  {
    id: 'nasa',
    company: 'NASA — Kennedy Space Center',
    role: 'Software Engineering Intern',
    dates: 'May 2020 – August 2020',
    bullets: [
      { lead: 'Collaborated with the lead software architect', text: 'to evaluate and research the transition of NASA’s custom-built container system to an industry-standard containerization platform, enhancing future maintainability and alignment with modern DevOps practices.' },
      { lead: 'Maintained and supported CI/CD pipelines for Artemis I and II,', text: 'ensuring reliable and consistent build, test, and deployment processes critical to mission software development and testing cycles.' },
      { lead: 'Enhanced internal tooling', text: 'for test reporting by improving the systems that aggregate and visualize build and release pipeline results — boosting visibility into test outcomes and streamlining issue diagnosis across development teams.' },
    ],
  },
  {
    id: 'samtec',
    company: 'Samtec Microelectronics — Colorado Springs, Colorado',
    role: 'Software Engineer Co-op',
    dates: 'August 2019 – May 2020',
    bullets: [
      { lead: 'Built and deployed a data collection application', text: 'using Node.js and the Electron framework, integrating it directly with Samtec’s manufacturing instruments to capture real-time testing and production data.' },
      { lead: 'Migrated critical manufacturing data pipelines', text: 'using C# and the .NET framework to feed into Power BI dashboards — empowering management with actionable insights into product yield and performance trends.' },
      { lead: 'Managed cloud-based software deployment on AWS,', text: 'utilizing services such as EC2, ECS, Elastic Beanstalk, and Elasticsearch to ensure scalable, reliable infrastructure for data-driven operations.' },
    ],
  },
];

export const jobById = (id) => JOBS.find((j) => j.id === id);
export const skillById = (id) => SKILL_GROUPS.flatMap((g) => g.items).find((s) => s.id === id);
