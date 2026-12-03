/**
 * NexusArena - Campus Esports & Tech Events Platform
 * Simulated Local JavaScript Database (No backend required)
 */

// Predefined Sample Accounts for Credential Simulation & Evaluation
const DEFAULT_SAMPLE_ACCOUNTS = [
  {
    fullName: "Gattouz Dela Cruz",
    username: "gattouz_esports",
    email: "gattouz@campus.edu",
    password: "Password123!",
    role: "Campus Student Member",
    studentId: "CS-2024-8821",
    isAdmin: false
  },
  {
    fullName: "Marcus Vance",
    username: "admin_officer",
    email: "admin@campus.edu",
    password: "Officer2026!",
    role: "Organization Officer & Admin",
    studentId: "OFF-2026-001",
    isAdmin: true
  },
  {
    fullName: "Sarah Chen",
    username: "sarah_tech",
    email: "sarah@univ.edu",
    password: "TechLead2026",
    role: "ACM Chapter President (Officer)",
    studentId: "IT-2023-4109",
    isAdmin: true
  },
  {
    fullName: "Demo Guest",
    username: "guest_user",
    email: "guest@campus.edu",
    password: "GuestPassword",
    role: "Campus Student Member",
    studentId: "ENG-2025-1044",
    isAdmin: false
  }
];

const BUILTIN_ADMIN_EMAILS = ['admin@campus.edu', 'sarah@univ.edu'];

// In-memory session and user store fallback for environments where localStorage is restricted
let inMemoryUsers = DEFAULT_SAMPLE_ACCOUNTS.map(u => ({ ...u }));
let inMemoryCurrentUser = null;

// Safe Local Storage Accessor
function isLocalStorageAvailable() {
  try {
    const test = '__nexus_storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
}

let inMemoryThemeMode = 'light';

// Theme Mode Persistence (Light Blue & White vs. Dark Navy)
function getThemeMode() {
  if (isLocalStorageAvailable()) {
    try {
      const saved = localStorage.getItem('nexus_theme_mode');
      if (saved === 'dark' || saved === 'light') {
        inMemoryThemeMode = saved;
        return saved;
      }
    } catch (e) {}
  }
  return inMemoryThemeMode;
}

function applyThemeMode(mode) {
  const isDark = mode === 'dark';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }
  return isDark ? 'dark' : 'light';
}

function setThemeMode(mode) {
  const normalized = mode === 'dark' ? 'dark' : 'light';
  inMemoryThemeMode = normalized;
  if (isLocalStorageAvailable()) {
    try {
      localStorage.setItem('nexus_theme_mode', normalized);
    } catch (e) {}
  }
  return applyThemeMode(normalized);
}

applyThemeMode(getThemeMode());

function isAdminUser(user) {
  if (!user) return false;
  if (user.isAdmin === true || user.accountType === 'admin') return true;
  const email = String(user.email || '').toLowerCase();
  return BUILTIN_ADMIN_EMAILS.includes(email);
}

// Initialize Local User Accounts Storage
function getRegisteredUsers() {
  if (isLocalStorageAvailable()) {
    try {
      const stored = localStorage.getItem('nexus_registered_users');
      if (stored === null) {
        const seeded = DEFAULT_SAMPLE_ACCOUNTS.map(u => ({ ...u }));
        localStorage.setItem('nexus_registered_users', JSON.stringify(seeded));
        localStorage.setItem('nexus_accounts_v2_seeded', '1');
        return seeded;
      }
      let parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) parsed = [];

      // Ensure officer admin accounts and updated Gattouz Dela Cruz sample user are synced once
      if (localStorage.getItem('nexus_accounts_v2_seeded') !== '1') {
        DEFAULT_SAMPLE_ACCOUNTS.forEach(defAcc => {
          const existingIdx = parsed.findIndex(
            u => (u.email || '').toLowerCase() === defAcc.email.toLowerCase()
          );
          if (existingIdx === -1) {
            parsed.push({ ...defAcc });
          } else if (defAcc.isAdmin && parsed[existingIdx].isAdmin !== true) {
            parsed[existingIdx] = { ...parsed[existingIdx], isAdmin: true };
          }
        });
        localStorage.setItem('nexus_registered_users', JSON.stringify(parsed));
        localStorage.setItem('nexus_accounts_v2_seeded', '1');
      }

      if (localStorage.getItem('nexus_accounts_v3_gattouz') !== '1') {
        const gattouzAcc = DEFAULT_SAMPLE_ACCOUNTS[0];
        const legacyIdx = parsed.findIndex(
          u => (u.email || '').toLowerCase() === 'alex@campus.edu' || (u.username || '').toLowerCase() === 'alex_esports'
        );
        const alreadyHasGattouz = parsed.some(
          u => (u.email || '').toLowerCase() === gattouzAcc.email.toLowerCase()
        );
        if (legacyIdx !== -1 && !alreadyHasGattouz) {
          parsed[legacyIdx] = { ...parsed[legacyIdx], ...gattouzAcc };
        } else if (!alreadyHasGattouz) {
          parsed.unshift({ ...gattouzAcc });
        }
        localStorage.setItem('nexus_registered_users', JSON.stringify(parsed));

        try {
          const rawSession = localStorage.getItem('nexus_current_user');
          if (rawSession) {
            const sessionObj = JSON.parse(rawSession);
            if (sessionObj && ((sessionObj.email || '').toLowerCase() === 'alex@campus.edu' || (sessionObj.username || '').toLowerCase() === 'alex_esports')) {
              localStorage.setItem('nexus_current_user', JSON.stringify({ ...sessionObj, ...gattouzAcc }));
            }
          }
        } catch (err) {}

        localStorage.setItem('nexus_accounts_v3_gattouz', '1');
      }

      return parsed;
    } catch (e) {
      console.warn("Storage parse error, using default accounts:", e);
      return DEFAULT_SAMPLE_ACCOUNTS.map(u => ({ ...u }));
    }
  }
  return inMemoryUsers;
}

function saveRegisteredUser(newUser) {
  const normalizedUser = {
    ...newUser,
    isAdmin: Boolean(newUser && newUser.isAdmin)
  };
  if (isLocalStorageAvailable()) {
    try {
      const users = getRegisteredUsers();
      users.push(normalizedUser);
      localStorage.setItem('nexus_registered_users', JSON.stringify(users));
      return true;
    } catch (e) {
      console.warn("Failed to write to localStorage:", e);
    }
  }
  inMemoryUsers.push(normalizedUser);
  return true;
}

// Session State Management (Simulated Session)
function getCurrentUser() {
  let user = inMemoryCurrentUser;
  if (isLocalStorageAvailable()) {
    try {
      const session = localStorage.getItem('nexus_current_user');
      if (session) user = JSON.parse(session);
    } catch (e) {}
  }
  if (user && typeof user.isAdmin === 'undefined') {
    user = { ...user, isAdmin: isAdminUser(user) };
  }
  return user;
}

function setCurrentUser(user) {
  const normalized = user ? { ...user, isAdmin: isAdminUser(user) } : null;
  inMemoryCurrentUser = normalized;
  if (isLocalStorageAvailable()) {
    try {
      if (!normalized) {
        localStorage.removeItem('nexus_current_user');
      } else {
        localStorage.setItem('nexus_current_user', JSON.stringify(normalized));
      }
    } catch (e) {
      console.warn("Could not save session to localStorage:", e);
    }
  }
}

function logoutUser(options) {
  inMemoryCurrentUser = null;
  if (isLocalStorageAvailable()) {
    try {
      localStorage.removeItem('nexus_current_user');
    } catch (e) {}
  }
  if (options && options.noReload) {
    return true;
  }
  window.location.reload();
  return true;
}

function deleteCurrentAccount() {
  const current = getCurrentUser();
  if (!current) {
    return { ok: false, reason: 'No signed-in account found.' };
  }

  const targetEmail = (current.email || '').toLowerCase();
  const targetUsername = (current.username || '').toLowerCase();

  inMemoryUsers = inMemoryUsers.filter(u => {
    const emailMatch = targetEmail && (u.email || '').toLowerCase() === targetEmail;
    const userMatch = targetUsername && (u.username || '').toLowerCase() === targetUsername;
    return !emailMatch && !userMatch;
  });

  if (isLocalStorageAvailable()) {
    try {
      const users = getRegisteredUsers();
      const updated = users.filter(u => {
        const emailMatch = targetEmail && (u.email || '').toLowerCase() === targetEmail;
        const userMatch = targetUsername && (u.username || '').toLowerCase() === targetUsername;
        return !emailMatch && !userMatch;
      });
      localStorage.setItem('nexus_registered_users', JSON.stringify(updated));
      localStorage.removeItem('nexus_current_user');
    } catch (e) {
      console.warn("Could not update localStorage during account deletion:", e);
    }
  }

  inMemoryCurrentUser = null;
  if (typeof clearTicketHistoryForUser === 'function') {
    clearTicketHistoryForUser(current);
  }
  return { ok: true, deletedUser: current };
}

// Master Default Events Catalog
const DEFAULT_CAMPUS_EVENTS = [
  {
    id: "valorant-collegiate-championship",
    title: "Valorant Collegiate Championship 2026",
    category: "esports",
    categoryLabel: "Esports Tournament",
    date: "November 14, 2026",
    time: "10:00 AM - 8:00 PM EST",
    venue: "Main Campus Arena & Esports Complex",
    organizer: "University Esports Federation & Gaming Guild",
    feePerPerson: 15,
    teamSizeMin: 5,
    teamSizeMax: 6,
    slotsTotal: 16,
    slotsBooked: 11,
    image: "/assets/images/event_valorant.jpg",
    shortDesc: "The premier 5v5 collegiate tactical shooter tournament. 16 departmental squads battle for campus supremacy, trophies, and hardware sponsorships.",
    fullDesc: "The annual Valorant Collegiate Championship brings together top university squads in a double-elimination, LAN-hosted tactical tournament. Featuring high-refresh 240Hz battle stations, live shoutcasting in the arena, and streamed to thousands of campus fans. Matches are played under official VCT collegiate competitive rulesets.",
    schedule: [
      { time: "09:30 AM", title: "Team Check-in & Gear Calibration", desc: "Peripheral inspection and warm-up server access." },
      { time: "10:30 AM", title: "Group Stage Round-Robin (Best of 1)", desc: "Four groups battling concurrently on stage and practice bays." },
      { time: "02:00 PM", title: "Quarter-Finals & Semi-Finals (Best of 3)", desc: "Bracket elimination matches streamed to the main theater screen." },
      { time: "06:00 PM", title: "Grand Finals & Championship Ceremony", desc: "Best of 5 showdown followed by medal and trophy awards." }
    ],
    rules: [
      "All team members must be actively enrolled university students with valid student IDs.",
      "Teams must consist of 5 active starters and up to 1 registered substitute.",
      "Strict zero-tolerance policy against toxic conduct, cheating software, and macro exploits.",
      "All players must check in at the Tournament Desk 30 minutes prior to their designated match."
    ],
    prizes: "₱2,500 Prize Pool + Custom Departmental Trophy + High-End Gaming Peripherals"
  },
  {
    id: "campus-hackathon-2026",
    title: "Campus CodeSprint Hackathon 2026",
    category: "tech",
    categoryLabel: "Tech Hackathon",
    date: "November 21-22, 2026",
    time: "36-Hour Overnight Sprint (Starts Sat 9:00 AM)",
    venue: "Engineering & Computer Science Innovation Hall",
    organizer: "Department of Computer Science & ACM Student Chapter",
    feePerPerson: 0,
    teamSizeMin: 1,
    teamSizeMax: 4,
    slotsTotal: 60,
    slotsBooked: 48,
    image: "/assets/images/event_hackathon.jpg",
    shortDesc: "36 hours of non-stop building, pizza, mentorship, and tech demos. Build web applications, AI models, or robotics prototypes.",
    fullDesc: "Campus CodeSprint is the flagship university hackathon uniting software developers, hardware tinkerers, UI/UX designers, and domain enthusiasts. Participants receive free hardware dev kits, mentorship from industry tech leads, and 36 hours of catering to turn visionary concepts into working software.",
    schedule: [
      { time: "Sat 09:00 AM", title: "Opening Ceremony & Problem Tracks", desc: "Announcement of campus problem statements and sponsor tracks." },
      { time: "Sat 12:00 PM", title: "Hacking Begins & Mentor Office Hours", desc: "Architecture consultations with software engineers and faculty." },
      { time: "Sun 10:00 AM", title: "Code Freeze & Expo Hall Setup", desc: "Final commits to GitHub and project display preparation." },
      { time: "Sun 02:00 PM", title: "Live Pitches & Judges Showcase", desc: "Top 8 finalists pitch live on the main stage to venture judges." }
    ],
    rules: [
      "All code and prototypes must be authored during the 36-hour sprint window.",
      "Open-source libraries, frameworks, and public APIs are enthusiastically allowed.",
      "Teams can comprise 1 to 4 students across any academic year or degree program.",
      "Each team must submit a GitHub repo link and a 2-minute demonstration video."
    ],
    prizes: "₱3,000 Grand Prize + Incubation Grants + Industry Internship Interviews"
  },
  {
    id: "cyber-defense-summit",
    title: "Cyber Defense & AI Architecture Summit",
    category: "seminars",
    categoryLabel: "Tech Seminar",
    date: "November 28, 2026",
    time: "1:00 PM - 5:30 PM EST",
    venue: "Auditorium Hall B & Virtual Live Stream",
    organizer: "Cybersecurity Club & Information Systems Society",
    feePerPerson: 5,
    teamSizeMin: 1,
    teamSizeMax: 1,
    slotsTotal: 120,
    slotsBooked: 89,
    image: "/assets/images/event_cyber.jpg",
    shortDesc: "Keynote lectures and hands-on defense demonstrations exploring defensive AI, zero-trust campus networks, and cloud security.",
    fullDesc: "Learn from veteran threat researchers, ethical hackers, and enterprise system architects. Topics span real-time penetration testing, safeguarding distributed microservices, neural network attack vectors, and career pathways in modern infosec.",
    schedule: [
      { time: "01:00 PM", title: "Keynote: The Zero-Trust University", desc: "Architecting campus identities in an era of automated credential attacks." },
      { time: "02:15 PM", title: "Deep Dive: Defensive AI & Threat Hunting", desc: "Using local machine learning models for anomaly detection in telemetry logs." },
      { time: "03:45 PM", title: "Live Interactive CTF Demonstration", desc: "Step-by-step exploit analysis and live patching on vulnerable test containers." },
      { time: "04:45 PM", title: "Industry Career Panel & Open Q&A", desc: "Direct networking with security engineers and hiring managers." }
    ],
    rules: [
      "Attendees will receive an official verifiable Certificate of Attendance upon completion.",
      "Laptops are recommended for the hands-on packet inspection breakout session.",
      "Respect all speakers and adhere strictly to professional ethical research standards."
    ],
    prizes: "Official Certification of Completion + 1-Year TryHackMe Premium Vouchers"
  },
  {
    id: "league-of-legends-cup",
    title: "Inter-College League of Legends Derby",
    category: "esports",
    categoryLabel: "Esports Tournament",
    date: "December 05, 2026",
    time: "11:00 AM - 7:00 PM EST",
    venue: "Student Union Gaming Lounge",
    organizer: "MOBA Society & Campus Esports",
    feePerPerson: 10,
    teamSizeMin: 5,
    teamSizeMax: 6,
    slotsTotal: 12,
    slotsBooked: 9,
    image: "/assets/images/hero_navy_esports_arena_1796009975609.jpg",
    shortDesc: "5v5 Summoner's Rift showdown across computer science, engineering, business, and arts faculties.",
    fullDesc: "Witness intense collegiate MOBA gameplay as cross-departmental squads fight for inter-college glory. Full tournament draft, stage projection, tournament admins, and post-game interview desk.",
    schedule: [
      { time: "11:00 AM", title: "Bracket Seeding & Captains Meeting", desc: "Draft rules, coin toss for side selection, and referee checks." },
      { time: "12:00 PM", title: "Group Elimination Rounds", desc: "Simultaneous matches across dual PC suites." },
      { time: "04:30 PM", title: "Third-Place Match & Final Clash", desc: "Best of 3 finals with live commentator booth." }
    ],
    rules: [
      "Tournament draft format on current Riot tournament realm patch.",
      "Players must use their own personal peripherals (mouse, keyboard, headset).",
      "Standard pause regulations: max 10 minutes total technical pause per squad."
    ],
    prizes: "₱1,200 Cash Pool + Custom Engraved Medals + RP Vouchers"
  },
  {
    id: "game-jam-social-night",
    title: "Indie Game Jam & LAN Social Night",
    category: "social",
    categoryLabel: "Social Gathering",
    date: "December 12, 2026",
    time: "5:00 PM - 11:00 PM EST",
    venue: "Student Activity Center & Terrace",
    organizer: "Game Development Guild & Digital Arts Guild",
    feePerPerson: 0,
    teamSizeMin: 1,
    teamSizeMax: 4,
    slotsTotal: 80,
    slotsBooked: 62,
    image: "/assets/images/event_hackathon.jpg",
    shortDesc: "Play student-made games, trade game dev assets, enjoy free snacks, and test out retro console stations.",
    fullDesc: "An open social evening celebrating creative game development, pixel art, sound design, and local multiplayer fun. Showcase your work-in-progress game or join casual tournament brackets in Smash Bros, Mario Kart, and Tekken.",
    schedule: [
      { time: "05:00 PM", title: "Showcase Floor Open & Free Play", desc: "Try out 20+ playable game dev booths created by students." },
      { time: "07:00 PM", title: "Lightning Demos: 3-Minute Show & Tell", desc: "Students present their mechanics, shaders, and dev struggles." },
      { time: "08:30 PM", title: "Casual Party Game Tournaments & Pizza", desc: "Community bracket competitions on retro projection screens." }
    ],
    rules: [
      "Open to all enrolled students regardless of experience or major.",
      "Free snacks and non-alcoholic drinks provided with valid ticket RSVP.",
      "Community voting for 'Best Student Game' concludes at 09:30 PM."
    ],
    prizes: "Steam Gift Cards + Hardware Gamepads + 3D Printed Trophy"
  },
  {
    id: "cloud-devops-masterclass",
    title: "Cloud Infrastructure & Docker Masterclass",
    category: "seminars",
    categoryLabel: "Tech Seminar",
    date: "December 16, 2026",
    time: "2:00 PM - 5:00 PM EST",
    venue: "Computer Lab 402 & Google Meet",
    organizer: "Cloud Computing Student Circle",
    feePerPerson: 0,
    teamSizeMin: 1,
    teamSizeMax: 1,
    slotsTotal: 50,
    slotsBooked: 41,
    image: "/assets/images/event_cyber.jpg",
    shortDesc: "Hands-on containerization workshop: build Dockerfiles, set up CI/CD pipelines, and deploy web applications to cloud servers.",
    fullDesc: "Master container orchestration from the ground up. This hands-on seminar covers container basics, multi-stage Docker builds, Kubernetes pods, and automated GitHub Actions deployments.",
    schedule: [
      { time: "02:00 PM", title: "Containerization Fundamentals", desc: "Why containers matter, architecture, and Docker engine internals." },
      { time: "03:15 PM", title: "Live Lab: Deploying a Multi-Tier App", desc: "Building frontend and API containers with automated health checks." },
      { time: "04:30 PM", title: "CI/CD Pipeline Automation", desc: "Setting up continuous testing and delivery on cloud instances." }
    ],
    rules: [
      "Participants should have Git and Docker Desktop pre-installed on their laptops.",
      "Free student cloud credits will be distributed at check-in."
    ],
    prizes: "Official Training Certificate + ₱100 Cloud Platform Credits"
  },
  {
    id: "robotics-iot-expo",
    title: "Robotics & Embedded Systems Hardware Expo",
    category: "tech",
    categoryLabel: "Tech Expo",
    date: "January 09, 2027",
    time: "10:00 AM - 4:00 PM EST",
    venue: "Mechatronics Laboratory & Atrium",
    organizer: "Robotics Club & IEEE Student Branch",
    feePerPerson: 8,
    teamSizeMin: 1,
    teamSizeMax: 3,
    slotsTotal: 30,
    slotsBooked: 22,
    image: "/assets/images/event_hackathon.jpg",
    shortDesc: "Autonomous obstacle rovers, drone obstacle courses, sensor arrays, and microcontroller design showcases.",
    fullDesc: "Witness cutting-edge student hardware innovations including line-tracking robots, computer-vision obstacle drones, ESP32 IoT monitoring arrays, and 3D printed mechanical arms.",
    schedule: [
      { time: "10:00 AM", title: "Expo Hall Open & Interactive Demos", desc: "Inspect hardware schematics and talk to student creators." },
      { time: "01:00 PM", title: "Obstacle Navigation Rover Time Trials", desc: "Autonomous rovers navigate a surprise obstacle course." },
      { time: "03:15 PM", title: "Robo-Sumo Tournament", desc: "Heavyweight autonomous bot pushing championship." }
    ],
    rules: [
      "All batteries and lithium polymer packs must meet lab safety standards.",
      "Hardware entries must be built by current student members."
    ],
    prizes: "Oscilloscopes + Soldering Stations + Robotics Component Kits"
  },
  {
    id: "rocket-league-derby",
    title: "Rocket League 3v3 Campus Showdown",
    category: "esports",
    categoryLabel: "Esports Tournament",
    date: "January 16, 2027",
    time: "1:00 PM - 6:00 PM EST",
    venue: "Campus Esports Arena",
    organizer: "University Esports Federation",
    feePerPerson: 10,
    teamSizeMin: 3,
    teamSizeMax: 3,
    slotsTotal: 16,
    slotsBooked: 13,
    image: "/assets/images/event_valorant.jpg",
    shortDesc: "High-flying 3v3 vehicular soccer action with aerial goals, double-elimination brackets, and campus rivalries.",
    fullDesc: "Fast-paced, high-flying car soccer tournament featuring 16 collegiate trios. Dual casting streams, replay analysis, and spectator seating with stadium sound.",
    schedule: [
      { time: "01:00 PM", title: "Warm-up & Bracket Announcement", desc: "Controller checks and custom lobby configuration." },
      { time: "01:45 PM", title: "Upper & Lower Bracket Matches", desc: "Rapid-fire best of 5 match series." },
      { time: "05:00 PM", title: "Grand Final Match", desc: "Bracket reset showdown for championship rings." }
    ],
    rules: [
      "Standard 3v3 Soccar game mode on standard regulation arena maps.",
      "Controllers, keyboard, and cross-platform accounts are all eligible."
    ],
    prizes: "₱900 Prize Pool + Custom Esports Banners + Controller Bundles"
  },
  {
    id: "tech-career-networking",
    title: "Tech Career & Alumni Networking Mixer",
    category: "social",
    categoryLabel: "Social & Career",
    date: "January 23, 2027",
    time: "4:00 PM - 8:00 PM EST",
    venue: "Alumni Memorial Ballroom",
    organizer: "Career Services & Engineering Council",
    feePerPerson: 0,
    teamSizeMin: 1,
    teamSizeMax: 1,
    slotsTotal: 150,
    slotsBooked: 114,
    image: "/assets/images/event_cyber.jpg",
    shortDesc: "Connect with campus alumni working at top tech firms, participate in mock coding reviews, and build professional ties.",
    fullDesc: "Bring your resume, portfolio links, and curiosity. This evening connects current undergraduate and graduate students with graduates who are now senior engineers, engineering directors, and startup founders.",
    schedule: [
      { time: "04:00 PM", title: "Check-in & Resume Table Open", desc: "Get rapid 5-minute resume feedback from tech hiring leads." },
      { time: "05:15 PM", title: "Panel Discussion: Transitioning from Campus to Tech", desc: "Tips for passing coding assessments and finding your first role." },
      { time: "06:30 PM", title: "Catered Mixer & Informal Coffee Networking", desc: "Open conversations across discipline-specific stations." }
    ],
    rules: [
      "Business casual dress code encouraged.",
      "Digital resume QR codes or printed copies permitted."
    ],
    prizes: "Complimentary Professional LinkedIn Headshot Station"
  },
  {
    id: "super-smash-ultimate-cup",
    title: "Super Smash Bros. Ultimate Open",
    category: "esports",
    categoryLabel: "Esports Tournament",
    date: "January 30, 2027",
    time: "12:00 PM - 7:00 PM EST",
    venue: "Student Activity Center Room 101",
    organizer: "FGC & Smash Campus Community",
    feePerPerson: 5,
    teamSizeMin: 1,
    teamSizeMax: 1,
    slotsTotal: 64,
    slotsBooked: 52,
    image: "/assets/images/hero_navy_esports_arena_1796009975609.jpg",
    shortDesc: "1v1 double-elimination Smash Ultimate open tournament with 64-player bracket, CRT/low-lag monitors, and open friendlies.",
    fullDesc: "The biggest fighting game gathering on campus. 64 fighters enter, one champion leaves with the golden controller trophy. Casual setup stations available for non-tournament players all afternoon.",
    schedule: [
      { time: "12:00 PM", title: "Friendlies & Bracket Check-in", desc: "Warm-up stations and wave-1 pool assignments." },
      { time: "01:00 PM", title: "Wave 1 & Wave 2 Bracket Pools", desc: "Best of 3 double-elimination pools to top 16." },
      { time: "04:30 PM", title: "Top 8 Finals (Best of 5)", desc: "Main stage competition with live commentary." }
    ],
    rules: [
      "Standard competitive 3-stock, 7-minute ruleset with hazard toggle off.",
      "Legal stage list: Battlefield, Final Destination, Smashville, Town & City, Small Battlefield."
    ],
    prizes: "₱500 Cash Prize + Golden Gamecube Controller + Campus Bragging Rights"
  }
];

const NEXUS_EVENTS_STORAGE_KEY = 'nexus_campus_events';

const NEXUS_CATEGORY_DEFAULTS = {
  esports: 'Esports Tournament',
  tech: 'Tech Hackathon',
  seminars: 'Tech Seminar',
  social: 'Social Gathering'
};

const NEXUS_EVENT_IMAGE_PRESETS = [
  { label: 'Esports Arena Stage', url: '/assets/images/event_valorant.jpg' },
  { label: 'Navy Collegiate Arena', url: '/assets/images/hero_navy_esports_arena_1796009975609.jpg' },
  { label: 'Tech Hackathon Lab', url: '/assets/images/event_hackathon.jpg' },
  { label: 'Cyber Defense Auditorium', url: '/assets/images/event_cyber.jpg' },
  { label: 'Championship Main Hall', url: '/assets/images/hero_arena.jpg' }
];

function cloneEventsList(list) {
  return JSON.parse(JSON.stringify(list));
}

let inMemoryEvents = cloneEventsList(DEFAULT_CAMPUS_EVENTS);
let CAMPUS_EVENTS = [];
CAMPUS_EVENTS = getEvents();

function getEvents() {
  if (isLocalStorageAvailable()) {
    try {
      const stored = localStorage.getItem(NEXUS_EVENTS_STORAGE_KEY);
      if (stored === null) {
        const seeded = cloneEventsList(DEFAULT_CAMPUS_EVENTS);
        localStorage.setItem(NEXUS_EVENTS_STORAGE_KEY, JSON.stringify(seeded));
        inMemoryEvents = cloneEventsList(seeded);
        CAMPUS_EVENTS = inMemoryEvents;
        return cloneEventsList(seeded);
      }
      let parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        if (localStorage.getItem('nexus_events_peso_v1') !== '1') {
          let updated = false;
          parsed = parsed.map((ev) => {
            if (ev && typeof ev.prizes === 'string' && /\$\d/.test(ev.prizes)) {
              updated = true;
              return { ...ev, prizes: ev.prizes.replace(/\$(\d)/g, '₱$1') };
            }
            return ev;
          });
          if (updated) {
            localStorage.setItem(NEXUS_EVENTS_STORAGE_KEY, JSON.stringify(parsed));
          }
          localStorage.setItem('nexus_events_peso_v1', '1');
        }
        inMemoryEvents = cloneEventsList(parsed);
        CAMPUS_EVENTS = inMemoryEvents;
        return parsed;
      }
    } catch (e) {
      console.warn('Events localStorage read error, using memory store:', e);
    }
  }
  return cloneEventsList(inMemoryEvents);
}

function saveEvents(eventsList) {
  const safeList = Array.isArray(eventsList) ? cloneEventsList(eventsList) : [];
  inMemoryEvents = safeList;
  CAMPUS_EVENTS = safeList;
  if (isLocalStorageAvailable()) {
    try {
      localStorage.setItem(NEXUS_EVENTS_STORAGE_KEY, JSON.stringify(safeList));
    } catch (e) {
      console.warn('Failed to persist campus events to localStorage:', e);
    }
  }
  return cloneEventsList(safeList);
}

function slugifyEventId(title, existingList) {
  const base = String(title || 'campus-event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'campus-event';
  const existing = existingList || getEvents();
  let candidate = base;
  let suffix = 2;
  while (existing.some(ev => ev.id === candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  return candidate;
}

function normalizeEventPayload(payload, existingId) {
  const category = ['esports', 'tech', 'seminars', 'social'].includes(payload.category)
    ? payload.category
    : 'esports';
  const fee = Math.max(0, Number(payload.feePerPerson) || 0);
  const minTeam = Math.max(1, parseInt(payload.teamSizeMin, 10) || 1);
  const maxTeam = Math.max(minTeam, parseInt(payload.teamSizeMax, 10) || minTeam);
  const slotsTotal = Math.max(1, parseInt(payload.slotsTotal, 10) || 16);
  const slotsBooked = Math.min(slotsTotal, Math.max(0, parseInt(payload.slotsBooked, 10) || 0));

  const schedule = Array.isArray(payload.schedule) && payload.schedule.length > 0
    ? payload.schedule.filter(s => s && (s.time || s.title || s.desc)).map(s => ({
        time: String(s.time || 'TBA').trim(),
        title: String(s.title || 'Event Session').trim(),
        desc: String(s.desc || 'Scheduled campus activity.').trim()
      }))
    : [
        { time: 'Check-In', title: 'Participant Check-In & Registration', desc: 'Present valid university student ID at the venue desk.' },
        { time: 'Main Program', title: String(payload.title || 'Main Session').trim(), desc: 'Core tournament or workshop activity.' }
      ];

  const rules = Array.isArray(payload.rules) && payload.rules.length > 0
    ? payload.rules.map(r => String(r).trim()).filter(Boolean)
    : ['All participants must present an active university student ID at check-in.'];

  return {
    id: existingId || slugifyEventId(payload.title),
    title: String(payload.title || '').trim(),
    category,
    categoryLabel: String(payload.categoryLabel || NEXUS_CATEGORY_DEFAULTS[category] || 'Campus Event').trim(),
    date: String(payload.date || '').trim(),
    time: String(payload.time || '').trim(),
    venue: String(payload.venue || '').trim(),
    organizer: String(payload.organizer || '').trim(),
    feePerPerson: Number(fee.toFixed(2)),
    teamSizeMin: minTeam,
    teamSizeMax: maxTeam,
    slotsTotal,
    slotsBooked,
    image: String(payload.image || '/assets/images/event_valorant.jpg').trim() || '/assets/images/event_valorant.jpg',
    shortDesc: String(payload.shortDesc || '').trim(),
    fullDesc: String(payload.fullDesc || payload.shortDesc || '').trim(),
    schedule,
    rules,
    prizes: String(payload.prizes || 'Official Campus Certificate & Organization Recognition').trim(),
    updatedAt: new Date().toISOString(),
    isOrgManaged: true
  };
}

function createOrgEvent(payload) {
  const events = getEvents();
  const id = slugifyEventId(payload.title, events);
  const created = normalizeEventPayload(payload, id);
  events.unshift(created);
  saveEvents(events);
  return created;
}

function updateOrgEvent(id, payload) {
  const events = getEvents();
  const idx = events.findIndex(e => e.id === id);
  if (idx === -1) return null;
  const updated = normalizeEventPayload({ ...events[idx], ...payload }, id);
  events[idx] = updated;
  saveEvents(events);
  return updated;
}

function deleteOrgEvent(id) {
  const events = getEvents();
  const target = events.find(e => e.id === id);
  if (!target) return { ok: false, reason: 'Event not found.' };
  const remaining = events.filter(e => e.id !== id);
  saveEvents(remaining);
  return { ok: true, deleted: target };
}

function resetEventsCatalog() {
  const restored = saveEvents(DEFAULT_CAMPUS_EVENTS);
  return restored;
}

// Helper to find event by ID
function getEventById(id) {
  const events = getEvents();
  if (!events.length) return DEFAULT_CAMPUS_EVENTS[0];
  if (!id) return events[0];
  const found = events.find(e => e.id === id);
  return found || events[0];
}

// ============================================================================
// Per-User Ticket History Store (LocalStorage + In-Memory Fallback)
// ============================================================================
const NEXUS_TICKETS_STORAGE_KEY = 'nexus_ticket_history';
const NEXUS_TICKETS_SEEDED_KEY = 'nexus_tickets_v1_seeded';

const DEFAULT_SAMPLE_TICKETS = [
  {
    ownerKey: 'gattouz@campus.edu',
    ownerName: 'Gattouz Dela Cruz',
    ownerEmail: 'gattouz@campus.edu',
    bookingCode: 'NX-482910',
    eventId: 'valorant-collegiate-championship',
    eventTitle: 'Valorant Collegiate Championship 2026',
    eventDate: 'November 14, 2026',
    eventTime: '10:00 AM - 8:00 PM EST',
    eventVenue: 'Main Campus Arena & Esports Complex',
    category: 'esports',
    categoryLabel: 'Esports Tournament',
    tier: 'standard',
    passesCount: 5,
    jerseyAddon: true,
    certAddon: false,
    studentDiscount: true,
    totalPaid: 138.75,
    status: 'Confirmed',
    source: 'Ticket Calculator',
    reservedAt: '2026-10-18T14:22:00.000Z'
  },
  {
    ownerKey: 'gattouz@campus.edu',
    ownerName: 'Gattouz Dela Cruz',
    ownerEmail: 'gattouz@campus.edu',
    bookingCode: 'REG-319402',
    eventId: 'campus-hackathon-2026',
    eventTitle: 'Campus CodeSprint Hackathon 2026',
    eventDate: 'November 21-22, 2026',
    eventTime: '36-Hour Overnight Sprint (Starts Sat 9:00 AM)',
    eventVenue: 'Engineering & Computer Science Innovation Hall',
    category: 'tech',
    categoryLabel: 'Tech Hackathon',
    tier: 'standard',
    passesCount: 3,
    jerseyAddon: false,
    certAddon: false,
    studentDiscount: false,
    totalPaid: 0,
    status: 'Confirmed',
    source: 'Direct Registration',
    reservedAt: '2026-10-24T09:45:00.000Z'
  },
  {
    ownerKey: 'guest@campus.edu',
    ownerName: 'Demo Guest',
    ownerEmail: 'guest@campus.edu',
    bookingCode: 'NX-771204',
    eventId: 'super-smash-ultimate-cup',
    eventTitle: 'Super Smash Bros. Ultimate Open',
    eventDate: 'January 30, 2027',
    eventTime: '12:00 PM - 7:00 PM EST',
    eventVenue: 'Student Activity Center Room 101',
    category: 'esports',
    categoryLabel: 'Esports Tournament',
    tier: 'vip',
    passesCount: 1,
    jerseyAddon: false,
    certAddon: true,
    studentDiscount: true,
    totalPaid: 11.38,
    status: 'Confirmed',
    source: 'Ticket Calculator',
    reservedAt: '2026-10-29T16:10:00.000Z'
  },
  {
    ownerKey: 'admin@campus.edu',
    ownerName: 'Marcus Vance',
    ownerEmail: 'admin@campus.edu',
    bookingCode: 'NX-901540',
    eventId: 'cyber-defense-summit',
    eventTitle: 'Cyber Defense & AI Architecture Summit',
    eventDate: 'November 28, 2026',
    eventTime: '1:00 PM - 5:30 PM EST',
    eventVenue: 'Auditorium Hall B & Virtual Live Stream',
    category: 'seminars',
    categoryLabel: 'Tech Seminar',
    tier: 'standard',
    passesCount: 1,
    jerseyAddon: false,
    certAddon: true,
    studentDiscount: true,
    totalPaid: 9.25,
    status: 'Confirmed',
    source: 'Ticket Calculator',
    reservedAt: '2026-10-20T11:05:00.000Z'
  },
  {
    ownerKey: 'sarah@univ.edu',
    ownerName: 'Sarah Chen',
    ownerEmail: 'sarah@univ.edu',
    bookingCode: 'REG-514288',
    eventId: 'cloud-devops-masterclass',
    eventTitle: 'Cloud Infrastructure & Docker Masterclass',
    eventDate: 'December 16, 2026',
    eventTime: '2:00 PM - 5:00 PM EST',
    eventVenue: 'Computer Lab 402 & Google Meet',
    category: 'seminars',
    categoryLabel: 'Tech Seminar',
    tier: 'standard',
    passesCount: 2,
    jerseyAddon: false,
    certAddon: false,
    studentDiscount: false,
    totalPaid: 0,
    status: 'Confirmed',
    source: 'Direct Registration',
    reservedAt: '2026-10-26T15:30:00.000Z'
  }
];

function cloneTicketList(list) {
  return JSON.parse(JSON.stringify(Array.isArray(list) ? list : []));
}

let inMemoryTicketHistory = cloneTicketList(DEFAULT_SAMPLE_TICKETS);

function getUserTicketOwnerKey(user) {
  if (!user) return '';
  return String(user.email || user.username || '').trim().toLowerCase();
}

function getAllTicketRecords() {
  if (isLocalStorageAvailable()) {
    try {
      const stored = localStorage.getItem(NEXUS_TICKETS_STORAGE_KEY);
      if (stored === null) {
        const seeded = cloneTicketList(DEFAULT_SAMPLE_TICKETS);
        localStorage.setItem(NEXUS_TICKETS_STORAGE_KEY, JSON.stringify(seeded));
        localStorage.setItem(NEXUS_TICKETS_SEEDED_KEY, '1');
        inMemoryTicketHistory = cloneTicketList(seeded);
        return seeded;
      }
      let parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) parsed = [];

      if (localStorage.getItem(NEXUS_TICKETS_SEEDED_KEY) !== '1') {
        DEFAULT_SAMPLE_TICKETS.forEach((sample) => {
          if (!parsed.some((t) => t.bookingCode === sample.bookingCode)) {
            parsed.push({ ...sample });
          }
        });
        localStorage.setItem(NEXUS_TICKETS_STORAGE_KEY, JSON.stringify(parsed));
        localStorage.setItem(NEXUS_TICKETS_SEEDED_KEY, '1');
      }

      if (localStorage.getItem('nexus_tickets_v2_gattouz') !== '1') {
        let changed = false;
        parsed = parsed.map((t) => {
          if (
            String(t.ownerKey || '').toLowerCase() === 'alex@campus.edu' ||
            String(t.ownerEmail || '').toLowerCase() === 'alex@campus.edu'
          ) {
            changed = true;
            return {
              ...t,
              ownerKey: 'gattouz@campus.edu',
              ownerName: 'Gattouz Dela Cruz',
              ownerEmail: 'gattouz@campus.edu'
            };
          }
          return t;
        });
        if (changed) {
          localStorage.setItem(NEXUS_TICKETS_STORAGE_KEY, JSON.stringify(parsed));
        }
        localStorage.setItem('nexus_tickets_v2_gattouz', '1');
      }

      inMemoryTicketHistory = cloneTicketList(parsed);
      return parsed;
    } catch (e) {
      console.warn('Ticket history read error, using memory store:', e);
    }
  }
  return cloneTicketList(inMemoryTicketHistory);
}

function saveAllTicketRecords(records) {
  const safe = cloneTicketList(records);
  inMemoryTicketHistory = safe;
  if (isLocalStorageAvailable()) {
    try {
      localStorage.setItem(NEXUS_TICKETS_STORAGE_KEY, JSON.stringify(safe));
    } catch (e) {
      console.warn('Failed to persist ticket history:', e);
    }
  }
  return cloneTicketList(safe);
}

function getUserTicketHistory(user) {
  const key = getUserTicketOwnerKey(user);
  if (!key) return [];
  const email = String(user.email || '').trim().toLowerCase();
  const username = String(user.username || '').trim().toLowerCase();
  return getAllTicketRecords()
    .filter((item) => {
      const itemKey = String(item.ownerKey || '').trim().toLowerCase();
      const itemEmail = String(item.ownerEmail || '').trim().toLowerCase();
      return itemKey === key || (email && itemEmail === email) || (username && itemKey === username);
    })
    .sort((a, b) => new Date(b.reservedAt || 0).getTime() - new Date(a.reservedAt || 0).getTime());
}

function addTicketRecord(user, payload) {
  const ownerKey = getUserTicketOwnerKey(user);
  if (!ownerKey || !payload) return null;

  const record = {
    ownerKey,
    ownerName: String(user.fullName || user.username || 'Campus Member').trim(),
    ownerEmail: String(user.email || '').trim(),
    bookingCode: String(payload.bookingCode || ('NX-' + Math.floor(100000 + Math.random() * 900000))).trim(),
    eventId: String(payload.eventId || '').trim(),
    eventTitle: String(payload.eventTitle || 'Campus Event').trim(),
    eventDate: String(payload.eventDate || 'TBA').trim(),
    eventTime: String(payload.eventTime || 'TBA').trim(),
    eventVenue: String(payload.eventVenue || 'Main Campus Venue').trim(),
    category: String(payload.category || 'esports').trim(),
    categoryLabel: String(payload.categoryLabel || 'Campus Event').trim(),
    tier: String(payload.tier || 'standard').trim().toLowerCase(),
    passesCount: Math.max(1, parseInt(payload.passesCount, 10) || 1),
    jerseyAddon: Boolean(payload.jerseyAddon),
    certAddon: Boolean(payload.certAddon),
    studentDiscount: Boolean(payload.studentDiscount),
    totalPaid: Math.max(0, Number(payload.totalPaid) || 0),
    status: payload.status === 'Cancelled' ? 'Cancelled' : 'Confirmed',
    source: String(payload.source || 'Ticket Calculator').trim(),
    reservedAt: payload.reservedAt || new Date().toISOString()
  };

  const all = getAllTicketRecords();
  all.unshift(record);
  saveAllTicketRecords(all);
  return record;
}

function cancelUserTicket(user, bookingCode) {
  const key = getUserTicketOwnerKey(user);
  if (!key || !bookingCode) return { ok: false, reason: 'Invalid ticket reference.' };
  const email = String(user.email || '').trim().toLowerCase();
  const all = getAllTicketRecords();
  const idx = all.findIndex((item) => {
    const itemKey = String(item.ownerKey || '').trim().toLowerCase();
    const itemEmail = String(item.ownerEmail || '').trim().toLowerCase();
    const belongs = itemKey === key || (email && itemEmail === email);
    return belongs && item.bookingCode === bookingCode;
  });
  if (idx === -1) return { ok: false, reason: 'Ticket record not found.' };

  all[idx] = {
    ...all[idx],
    status: 'Cancelled',
    cancelledAt: new Date().toISOString()
  };
  saveAllTicketRecords(all);
  return { ok: true, ticket: all[idx] };
}

function clearTicketHistoryForUser(user) {
  const key = getUserTicketOwnerKey(user);
  if (!key) return;
  const email = String(user.email || '').trim().toLowerCase();
  const all = getAllTicketRecords();
  const remaining = all.filter((item) => {
    const itemKey = String(item.ownerKey || '').trim().toLowerCase();
    const itemEmail = String(item.ownerEmail || '').trim().toLowerCase();
    return itemKey !== key && !(email && itemEmail === email);
  });
  saveAllTicketRecords(remaining);
}
