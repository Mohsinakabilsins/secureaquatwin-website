/**
 * Every text, number and link of the website lives in this file.
 * `null` means "we do not have this yet": the site then says so, or leaves the item out.
 */
export const links = {
  twinEmbed: "https://playcanv.as/e/p/wuFsic8v/",
  twinDirect: "https://playcanv.as/p/wuFsic8v/",
  resultsCsv: "/downloads/secureaquatwin-results.csv",
  datasetExample: "/downloads/secureaquatwin_dataset_example.csv",
  colab: "https://colab.research.google.com/github/Mohsinakabilsins/secureaquatwin-website/blob/main/training/train_on_colab.ipynb",
  trainingFolder: "https://github.com/Mohsinakabilsins/secureaquatwin-website/tree/main/training",
  paper: null as string | null, // [PAPER_PDF] e.g. "/downloads/paper.pdf"
  github: "https://github.com/Mohsinakabilsins/secureaquatwin-website" as string | null,
  demoVideo: null as string | null, // [DEMO_VIDEO] a YouTube or file link
  contactEmail: "mo208292@gmail.com" as string | null,
};

export const site = {
  name: "SecureAquaTwin",
  title: "SecureAquaTwin: a digital twin that shows where to look first",
  description:
    "A digital twin of the Hayatabad Phase-I E-block water network in Peshawar. It shows how contaminated water spreads and ranks the junctions it most likely came from.",
};

export const nav = [
  { href: "/twin", label: "Live twin" },
  { href: "/data", label: "Data and model" },
  { href: "/research", label: "Research" },
  { href: "/pitch", label: "Pitch" },
];

export const cta = { twin: "Open the live twin", contact: "Contact the team", start: "Start the 3D twin", newTab: "Open in new tab", login: "PDA login" };

export const hero = {
  title: "Know where to look first.",
  text: "SecureAquaTwin is a digital twin of a real water network in Peshawar. When contaminated water enters the pipes, it ranks the junctions it most likely came from.",
};

export const problem = {
  title: "The water is contaminated. Which pipe did it come from?",
  text: "A complaint or a bad reading tells the utility that something is wrong. It does not say which pipe or junction the contamination entered. Crews search street by street while the water keeps moving.",
  caption: "Red blocks receive the contaminated water.",
};

export const twin = {
  title: "Release a contaminant. Watch it travel. Find the source.",
  text: "This is the whole E-block network in 3D, with EPANET 2.2 running live in your browser. Every release you make is a new EPANET run.",
  smallScreen: "The 3D twin opens in its own page on smaller screens.",
  steps: ["Run the demo incident", "Continue the day", "See the likely sources", "Isolate the top 3 junctions", "Open Sensors"],
  stepHelp: [
    "The clock pauses at the first alarm.",
    "Follow the contamination through the pipes.",
    "The ranked list sharpens as readings arrive.",
    "Compare the plots reached with and without it.",
    "Check all 12, or load your own dataset and model.",
  ],
};

export const facts = [
  { value: "448", label: "junctions" },
  { value: "508", label: "pipes" },
  { value: "17.1 km", label: "of pipe" },
  { value: "1,136", label: "plots" },
  { value: "5", label: "tube wells" },
  { value: "1", label: "overhead tank" },
];

export const how = {
  title: "Look under the street",
  intro: "Five steps take us from the utility's pipeline map to a short list of places to check.",
  steps: [
    { title: "Map the network", text: "We traced the utility's pipeline map into GIS: 448 junctions, 508 pipes, 5 tube wells and an overhead tank." },
    { title: "Model the water", text: "EPANET, the standard hydraulic engine, calculates pressure and flow in every pipe through a 24-hour day." },
    { title: "Simulate contamination", text: "A contaminant is released at one junction. EPANET carries it through the pipes and on to the plots they serve." },
    { title: "Read the sensors", text: "12 sensors stand at chosen junctions in the twin and record what passes them. The first reading above the limit raises the alarm." },
    { title: "Rank the sources", text: "The readings are compared with what a release at each junction would have produced. The closest matches go to the top of the list." },
  ],
  note: "One event from our 500-release test. The true source came third on the list. The results below show how often that happens.",
};

export const features = {
  title: "What you can do in the twin",
  list: [
    { name: "Follow a full day", text: "Move through 24 hours of pressure and flow, with the supply sessions marked.", image: "/images/screen-day.webp", alt: "The twin at 18:00, pipes coloured by flow speed" },
    { name: "See contamination spread", text: "Release a contaminant at any junction and see which pipes and plots it reaches.", image: "/images/screen-spread.webp", alt: "Contaminated blocks and pipes in red across E-1 and E-2" },
    { name: "Watch 12 sensors", text: "Open any sensor to see its tracer and pressure through the day. Switch one off to see how the ranking copes without it.", image: "/images/screen-sensor.webp", alt: "Sensor MP-05 in alarm on its street, with its readings through the day" },
    { name: "Rank the likely sources", text: "A list of candidate junctions with a probability for each, never a single certain answer.", image: "/images/screen-rank.webp", alt: "Beams mark the most likely source junctions, next to the ranked list" },
    { name: "Test an isolation", text: "Close pipes as a what-if and compare how many plots are reached.", image: "/images/screen-isolate.webp", alt: "Plots reached with and without closing pipes" },
    { name: "Check the event log", text: "Each entry is linked to the one before it by a hash, so a changed entry shows up.", image: "/images/screen-log.webp", alt: "The event log with the hash of each entry" },
    { name: "Load your own dataset", text: "Drop in a CSV from real sensors. The twin replays the day, ranks the source and compares measured pressure with EPANET.", image: "/images/screen-dataset.webp", alt: "A loaded dataset with the pressure difference at each sensor" },
    { name: "Load your trained model", text: "Add the .onnx file from the training kit. It runs in the browser and replaces the baseline ranking.", image: "/images/screen-model.webp", alt: "The Sensors panel with a trained model ranking the sources" },
    { name: "Run experiments", text: "Repeat batches of releases with chosen model errors and export every run as CSV.", image: "/images/screen-research.webp", alt: "The research panel with its robustness table" },
  ],
};

export const results = {
  title: "Our baseline beats searching near the first alarm",
  pick: "Choose a test condition",
  dots: "of every 100 releases have the true source in the top 5",
  ring: "How far the first candidate typically is from the true source, drawn on the network",
  text: "We released a contaminant 500 times in each of 7 test conditions. One hour after the first alarm, we checked how high the true source stood on the list.",
  colA: "True source in the top 5",
  colB: "Median distance from first candidate to true source",
  rows: [
    { name: "Same model", top5: 25.8, distance: 165, kind: "baseline" },
    { name: "Demand error 20%", top5: 24.2, distance: 180, kind: "baseline" },
    { name: "4 monitors off", top5: 17.6, distance: 179, kind: "baseline" },
    { name: "All errors together", top5: 21.1, distance: 194, kind: "baseline" },
    { name: "Simple rule: junctions nearest the first alarm", top5: 9.3, distance: 225, kind: "rule" },
  ],
  note: "Baseline method, tested on EPANET releases. The ST-GNN is in development and will be compared with this baseline.",
};

export const audience = {
  title: "Who it is for",
  list: [
    { name: "Water utilities", text: "Plan where crews should check first, and see what closing a pipe would do before anyone touches it.", image: "/images/screen-rank.webp", focus: "72% 40%" },
    { name: "Housing societies", text: "Understand which streets share the same water, and where sensors would help most.", image: "/images/screen-alarm.webp", focus: "62% 70%" },
    { name: "Researchers", text: "A real network, a repeatable test and a baseline to beat, with every run open to export.", image: "/images/screen-research.webp", focus: "100% 45%" },
  ],
};

export const roadmap = {
  title: "Where we are",
  stages: [
    { name: "Done", items: ["GIS network", "EPANET model", "3D twin with 12 sensors", "Baseline ranking", "Dataset and model loading"] },
    { name: "Next", items: ["ST-GNN model", "Field calibration"] },
    { name: "Later, if funded", items: ["Real sensors", "Live data"] },
  ],
};

export const team = {
  title: "The team",
  members: [
    { name: "Muhammad Mohsin", id: "23PWBCS0973", role: "Digital twin, GIS, EPANET modelling, web dashboard", photo: null as string | null },
    { name: "Salim Aziz", id: "23PWBCS1047", role: "3D visualization, security and event log, integration", photo: null as string | null },
    { name: "Mahnoor Zakir", id: "23PWDSC0104", role: "ST-GNN, baseline comparison, evaluation", photo: null as string | null },
  ],
  supervisor: { label: "Supervisor", name: "Dr. Wajeeha Khalil" },
  department: "Department of CS & IT",
  university: "University of Engineering and Technology (UET) Peshawar",
};

export const contact = {
  title: "Talk to us",
  text: "Work at a utility, review research or run an incubator? Tell us what you would want this to do.",
  button: "Open the email",
  opens: "This opens a ready-to-send message in your email app.",
  noEmail: "Contact email: to be added. Your message will open without an address for now.",
};

export const research = {
  title: "Method and results",
  intro: "How the twin works out a likely source, how we tested it, and what comes next.",
  method: [
    { name: "Network", text: "The E-block pipelines were digitised from the utility's map in GIS and checked for connections: 448 junctions, 508 pipes and 17.1 km of pipe serving 1,136 plots." },
    { name: "Hydraulics", text: "EPANET 2.2 solves pressure, flow and contaminant transport for a 24-hour day with intermittent supply. The same engine runs live inside the 3D twin." },
    { name: "Readings", text: "12 sensors in the twin record the concentration from EPANET, with random sensor error added." },
    { name: "Baseline ranking", text: "For every junction we know what each sensor would record after a release there. The ranking finds the release that fits the readings best at each junction and turns the fit into a probability." },
    { name: "ST-GNN", text: "A spatio-temporal graph neural network is in development. It will learn from EPANET releases and be tested on the same events as the baseline." },
  ],
  test: "Each of the 7 test conditions uses 500 EPANET releases at random junctions and times. In most conditions the network that produces the readings differs from the one the ranking knows, as it would in the field. The table shows the main conditions. The CSV has all 7.",
  limitsTitle: "What comes next",
  limits: [
    "Field pressure readings will be used to calibrate the model.",
    "The 12 sensor points are proposed. Until sensors are installed, their readings come from EPANET.",
    "The ranking narrows the search. It does not name one certain source.",
    "Valve positions will be added, so an isolation closes real valves instead of whole pipes.",
  ],
  downloads: { csv: "Download the results (CSV)", paper: "Download the paper (PDF)", paperMissing: "Paper: in preparation" },
};

export const pitch = {
  ask: "What we are asking for",
  asks: ["Field pressure readings to calibrate the model", "A utility partner to review the ranking with us", "Funding for the first real sensors"],
};

export const data = {
  title: "Bring your data and your model",
  intro: "The twin is ready for real readings and a trained model. Three steps, no changes to the code.",
  steps: [
    { name: "Record", title: "Record your sensors in one CSV", text: "One row per reading. Any interval up to 30 minutes works, and an empty cell means no reading. Open the twin, choose Sensors, then Load dataset: it replays the day, raises the alarm, ranks the source and shows how far measured pressure is from EPANET." },
    { name: "Train", title: "Train the model on Google Colab", text: "The notebook has everything: training events, the ST-GNN, the test and the export. Add your dataset and it also learns how your real sensors drift, jump and drop out." },
    { name: "Load", title: "Load the trained model", text: "In the twin, choose Sensors, then Load a trained model, and pick stgnn.onnx. It runs in the browser. Under Research you can test it against the baseline on the same releases." },
  ],
  columns: [
    { name: "timestamp", need: "Required", text: "Local time, for example 2027-01-15 05:10" },
    { name: "sensor", need: "Required", text: "MP-01 to MP-12" },
    { name: "tracer_mg_l", need: "One of these two", text: "Reading above the normal background, in mg/L" },
    { name: "tds_mg_l", need: "One of these two", text: "Raw TDS. The twin subtracts that sensor's own median" },
    { name: "pressure_m", need: "Optional", text: "Pressure in metres of water. Used to compare with EPANET" },
  ],
  sample: "timestamp,sensor,tracer_mg_l,pressure_m\n2027-01-15 05:10,MP-05,0.00,41.8\n2027-01-15 05:20,MP-05,0.42,41.6\n2027-01-15 05:10,MP-06,0.01,42.3",
  why: "What real readings can and cannot do",
  whyText: [
    "Real pressure readings calibrate the model. Real tracer or TDS readings teach the model what normal sensor noise looks like.",
    "They cannot teach it where contamination starts, because no real event in this network has a known source. Those events come from EPANET.",
  ],
  live: "Connect live sensors later",
  liveText: "When sensors are installed, add a small script to the PlayCanvas project that fetches each reading from your server and passes it on with this call. The alarm and the ranking update by themselves.",
  liveCode: "SecureAquaTwin.pushReadings([{\n  timestamp: '2027-01-15 05:10',\n  sensor: 'MP-05',\n  tracer_mg_l: 0.42,\n  pressure_m: 41.6\n}]);",
  sensorsTitle: "Where the 12 sensors stand",
  sensorsText: "Chosen one by one on 300 EPANET releases, so that together they see as many of them as possible.",
};
