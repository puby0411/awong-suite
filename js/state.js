/* CWRVC Hub — © AJWONG. All rights reserved. */
// Form and filter state for all screens
/* ============================ 6) UI STATE ============================ */
const newDR = ()=>({date:today(),refNo:'',supplier:'',invoiceNo:'',prId:'',remarks:'',lines:[{itemId:'',qty:'',unitCost:''}]});
const newMRIS = ()=>({date:today(),dept:'',requestedBy:'',purpose:'',lines:[{itemId:'',qty:''}]});
const UI = {f:{
  dr:newDR(), mris:newMRIS(),
  count:{date:today(),category:'',reason:'Physical count',counts:{}},
  tx:{type:'',ym:'',showVoid:false},
  rep:{ym:today().slice(0,7),category:'',hideZero:false,daily:false},
  items:{category:'',show:'active'},
  pr:{qty:{},pick:{}},
  fa:{branch:'',cat:'',status:'',cond:''}, fav:{branch:'',loc:'',date:today(),rows:{}}, far:{asOf:today(),group:'branch',inclDisposed:false}, fah:{type:''}
}};
