/* ============================================================
   DermaScan — frontend logic
   Steps: upload -> symptoms -> review -> loading -> results
   ============================================================ */
const API_URL = "http://127.0.0.1:5000/api/predict";
const state = {
  file: null,
  previewDataUrl: null,
  symptoms: {},
};
// ---------- element refs ----------
const modal          = document.getElementById('scanModal');
const openBtns        = [document.getElementById('openScanBtnNav'), document.getElementById('openScanBtnHero')];
const closeBtn        = document.getElementById('modalCloseBtn');
const steps = {
  upload:   document.getElementById('step-upload'),
  symptoms: document.getElementById('step-symptoms'),
  review:   document.getElementById('step-review'),
  loading:  document.getElementById('step-loading'),
  results:  document.getElementById('step-results'),
};
const progressSteps = document.querySelectorAll('.progress-step');
const dropzone    = document.getElementById('dropzone');
const dzText       = document.getElementById('dzText');
const previewImg   = document.getElementById('previewImg');
const fileInput    = document.getElementById('fileInput');
const cameraInput  = document.getElementById('cameraInput');
const galleryBtn   = document.getElementById('galleryBtn');
const cameraBtn    = document.getElementById('cameraBtn');
const toSymptomsBtn = document.getElementById('toSymptomsBtn');
const symptomForm    = document.getElementById('symptomForm');
const backToUploadBtn = document.getElementById('backToUploadBtn');
const toReviewBtn     = document.getElementById('toReviewBtn');
const reviewImg      = document.getElementById('reviewImg');
const reviewSummary  = document.getElementById('reviewSummary');
const backToSymptomsBtn = document.getElementById('backToSymptomsBtn');
const submitScanBtn  = document.getElementById('submitScanBtn');
const newScanBtn     = document.getElementById('newScanBtn');
const closeResultsBtn = document.getElementById('closeResultsBtn');
let classChart = null;
let overviewChart = null;
// ---------- modal open/close ----------
openBtns.forEach(btn => btn && btn.addEventListener('click', () => {
  resetFlow();
  modal.classList.remove('hidden');
}));
closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
function resetFlow(){
  state.file = null;
  state.previewDataUrl = null;
  state.symptoms = {};
  previewImg.classList.add('hidden');
  previewImg.src = '';
  dzText.textContent = 'Drag a photo here, or choose an option below';
  toSymptomsBtn.disabled = true;
  symptomForm.reset();
  showStep('upload');
}
function showStep(name){
  Object.values(steps).forEach(s => s.classList.add('hidden'));
  steps[name].classList.remove('hidden');
  progressSteps.forEach(el => {
    el.classList.remove('active','done');
    const order = ['upload','symptoms','review','results'];
    const elIdx = order.indexOf(el.dataset.step);
    const curIdx = order.indexOf(name === 'loading' ? 'results' : name);
    if (elIdx < curIdx) el.classList.add('done');
    else if (elIdx === curIdx) el.classList.add('active');
  });
}
// ---------- STEP 1: upload ----------
galleryBtn.addEventListener('click', () => fileInput.click());
cameraBtn.addEventListener('click', () => cameraInput.click());
fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
cameraInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
['dragenter','dragover'].forEach(evt =>
  dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); })
);
['dragleave','drop'].forEach(evt =>
  dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.remove('drag-over'); })
);
dropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});
function handleFile(file){
  if (!file || !file.type.startsWith('image/')) return;
  state.file = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    state.previewDataUrl = e.target.result;
    previewImg.src = e.target.result;
    previewImg.classList.remove('hidden');
    dzText.textContent = file.name;
    toSymptomsBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}
toSymptomsBtn.addEventListener('click', () => showStep('symptoms'));
backToUploadBtn.addEventListener('click', () => showStep('upload'));
// ---------- STEP 2: symptoms ----------
toReviewBtn.addEventListener('click', () => {
  state.symptoms = collectSymptoms();
  populateReview();
  showStep('review');
});
backToSymptomsBtn.addEventListener('click', () => showStep('symptoms'));
function collectSymptoms(){
  const data = new FormData(symptomForm);
  const out = {};
  // checkboxes
  ['asymmetry','border_irregular','color_variation','diameter_large','evolving',
   'bleeding','itching','age_over_50','fair_skin','high_sun_exposure','family_history']
   .forEach(name => { out[name] = symptomForm.elements[name].checked; });
  // numeric / select
  out.duration_months = Number(data.get('duration_months')) || 0;
  out.body_location = data.get('body_location');
  out.age = Number(data.get('age')) || null;
  out.processed_food = data.get('processed_food');
  out.processed_food_high = data.get('processed_food') === 'high';
  return out;
}
function populateReview(){
  reviewImg.src = state.previewDataUrl;
  const s = state.symptoms;
  const flags = [
    ['Asymmetry', s.asymmetry], ['Irregular border', s.border_irregular],
    ['Color variation', s.color_variation], ['>6mm diameter', s.diameter_large],
    ['Recently evolving', s.evolving], ['Bleeding/crusting', s.bleeding],
    ['Itching/pain', s.itching], ['Age 50+', s.age_over_50],
    ['Fair skin', s.fair_skin], ['High sun exposure', s.high_sun_exposure],
    ['Family history', s.family_history],
  ].filter(([,v]) => v).map(([label]) => label).join(', ') || 'None reported';
  reviewSummary.innerHTML = `
    <dl>
      <dt>Location</dt><dd>${labelize(s.body_location)}</dd>
      <dt>Duration</dt><dd>${s.duration_months} month(s)</dd>
      <dt>Age</dt><dd>${s.age ?? '—'}</dd>
      <dt>Diet</dt><dd>${labelize(s.processed_food)} processed food</dd>
      <dt>Flags</dt><dd>${flags}</dd>
    </dl>`;
  // submit stays visually "off" until confirmed on this step, then fades in active
  submitScanBtn.classList.remove('active');
  submitScanBtn.disabled = true;
  requestAnimationFrame(() => {
    setTimeout(() => {
      submitScanBtn.disabled = false;
      submitScanBtn.classList.add('active');
    }, 400);
  });
}
function labelize(v){
  if (!v) return '—';
  return v.charAt(0).toUpperCase() + v.slice(1);
}
// ---------- STEP 3 -> submit ----------
submitScanBtn.addEventListener('click', runAnalysis);
async function runAnalysis(){
  showStep('loading');
  const formData = new FormData();
  formData.append('image', state.file);
  formData.append('symptoms', JSON.stringify(state.symptoms));
  try{
    const res = await fetch(API_URL, { method: 'POST', body: formData });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    const data = await res.json();
    renderResults(data);
    showStep('results');
  } catch(err){
    console.error(err);
    alert(
      "Couldn't reach the analysis server. Make sure the Flask backend " +
      "(backend/app.py) is running on http://127.0.0.1:5000, then try again.\n\n" +
      "Details: " + err.message
    );
    showStep('review');
  }
}
// ---------- STEP 5: results ----------
function renderResults(data){
  document.getElementById('resultOriginal').src = state.previewDataUrl;
  document.getElementById('resultHeatmap').src = `data:image/png;base64,${data.gradcam_overlay}`;
  document.getElementById('resultClass').textContent = data.predicted_label;
  document.getElementById('resultConfidence').textContent =
    `Model confidence: ${(data.confidence * 100).toFixed(1)}%`;
  document.getElementById('resultExplanation').textContent = data.explanation;
  setBadge('badgeMalignant', `${(data.malignant_probability * 100).toFixed(1)}%`);
  setBadge('badgeStage', data.stage_estimate);
  setBadge('badgeTest', data.test_recommendation);
  document.getElementById('resultDisclaimer').textContent = data.disclaimer;
  renderClassChart(data.class_probabilities);
  renderOverviewChart(data);
}
function setBadge(id, value){
  document.getElementById(id).querySelector('strong').textContent = value;
}
function renderClassChart(classProbs){
  const labels = Object.keys(classProbs).map(prettifyClassName);
  const values = Object.values(classProbs).map(v => +(v * 100).toFixed(1));
  if (classChart) classChart.destroy();
  classChart = new Chart(document.getElementById('chartClasses'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Probability (%)',
        data: values,
        backgroundColor: '#23554C',
        borderRadius: 6,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { x: { min:0, max:100, ticks:{ callback: v => v + '%' } } }
    }
  });
}
function renderOverviewChart(data){
  const labels = ['Malignancy likelihood', 'Recovery/outlook likelihood', 'Model confidence'];
  const values = [
    +(data.malignant_probability * 100).toFixed(1),
    data.recovery_likelihood_pct,
    +(data.confidence * 100).toFixed(1),
  ];
  const colors = ['#C4573C', '#6E8F72', '#B98A34'];
  if (overviewChart) overviewChart.destroy();
  overviewChart = new Chart(document.getElementById('chartOverview'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: '%',
        data: values,
        backgroundColor: colors,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { min:0, max:100, ticks:{ callback: v => v + '%' } } }
    }
  });
}
function prettifyClassName(c){
  return c.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
}
// ---------- restart / close ----------
newScanBtn.addEventListener('click', resetFlow);
closeResultsBtn.addEventListener('click', () => modal.classList.add('hidden'));