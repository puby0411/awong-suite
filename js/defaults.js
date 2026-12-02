/* CWRVC Suite — © AJWONG. All rights reserved. */
// Default settings (company, lists, signatories, asset branches & categories)
/* ===================== DEFAULTS ===================== */
const DEFAULT_SETTINGS = {
  hubName:'CWRVC Suite',
  companyName:'Centennial Water Resource Venture Corporation',
  branchName:'Head Office',
  costCenter:'Administration Dept.',
  categories:['Office Supplies','Cleaning Materials','IT Consumables'],
  departments:['Administration','Accounting','Finance','HR','IT','Operations','Engineering','Billing & Collection','Customer Service'],
  suppliers:[],
  units:['pc','box','ream','pack','roll','pad','bottle','gal','set','can'],
  coverMonths:2,
  prPrefix:'ADM',
  sign:{
    prepared:{name:'Eric Cruz',title:'IT Assistant'},
    reviewed:{name:'Antonio A. Wong Jr.',title:'Administrative Manager'},
    checked:{name:'Solomon B. Padiz',title:'Asst. General Manager'},
    approved:{name:'Antonio Cesar S. Fernando',title:'General Manager'}
  },
  branches:[{code:'HO',name:'Head Office',active:true},{code:'BIN',name:'Biñan',active:true},{code:'CLA',name:'Calauan',active:true},{code:'CAL',name:'Calamba',active:true},{code:'MOR',name:'Morong',active:true},{code:'ANT',name:'Antipolo',active:true},{code:'BAT',name:'Batia',active:true},{code:'CAY',name:'Caysio',active:true}],
  fa:{ // Asset Inventory Management — branch codes and categories from the CWRVC asset register
    tagPrefix:'CWRVC-FA',
    branches:[['HO','Head Office'],['BIN','Biñan'],['CLA','Calauan'],['CAL','Calamba'],['MOR','Morong'],['ANT','Antipolo'],['BAT','Batia'],['CAY','Caysio']],
    categories:[{name:'Production Well Rehab / Pumping Plant',code:'PUMP',life:5},{name:'Pumps & Motors / Pumping Plant',code:'PUMP',life:5},{name:'Water Treatment',code:'WT',life:3},{name:'Reservoir',code:'RES',life:15},{name:'Water Meter',code:'WM',life:5},{name:'Building / Improvement',code:'BLDG',life:15},{name:'Transportation Equipment',code:'MV',life:5},{name:'Office Equipment',code:'IT',life:5},{name:'Office Furniture & Fixtures',code:'FUR',life:5},{name:'Tools & Equipment',code:'TOOL',life:5},{name:'Communication Equipment',code:'COMM',life:5},{name:'Software / Systems',code:'SW',life:5}]
  }
};
const TYPES = {
  OPEN:{label:'Beginning Inventory',short:'BEG',cls:'b-brand'},
  DR:{label:'Delivery Receipt',short:'DR',cls:'b-ok'},
  MRIS:{label:'MRIS / Withdrawal',short:'MRIS',cls:'b-warn'},
  ADJ:{label:'Adjustment',short:'ADJ',cls:''}
};
const TYPE_ORDER = {OPEN:0,DR:1,ADJ:2,MRIS:3};
