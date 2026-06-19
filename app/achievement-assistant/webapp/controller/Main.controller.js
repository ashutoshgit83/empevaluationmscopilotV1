sap.ui.define(['sap/ui/core/mvc/Controller','sap/ui/model/json/JSONModel','sap/m/MessageBox'], function(Controller, JSONModel, MessageBox) {
'use strict';
const BASE='/odata/ai';
return Controller.extend('achievementassistant.lead.controller.Main', {
  onInit(){ this.getView().setModel(new JSONModel({query:'Who has demonstrated strong leadership and mentoring?', employeeId:'', employees:[{ID:'',Name:'All employees'}], answerHtml:'Ask a question to search submitted achievements.', results:[], mode:'Ready'})); this.loadEmployees(); },
  async csrf(){ const r=await fetch(`${BASE}/`,{headers:{'x-csrf-token':'fetch'}}); return r.headers.get('x-csrf-token'); },
  async loadEmployees(){ try{ const r=await fetch(`${BASE}/Employees?$filter=IsActive eq true&$orderby=Name`); const j=await r.json(); this.getView().getModel().setProperty('/employees', [{ID:'',Name:'All employees'},...(j.value||[])]); }catch(e){ console.warn(e); } },
  async onAsk(){
    try{
      const m=this.getView().getModel(); const token=await this.csrf();
      const payload={query:m.getProperty('/query'), employeeId:m.getProperty('/employeeId'), department:'', limit:5};
      const r=await fetch(`${BASE}/search`,{method:'POST',headers:{'content-type':'application/json','x-csrf-token':token},body:JSON.stringify(payload)});
      if(!r.ok) throw new Error(await r.text());
      const data=await r.json();
      m.setProperty('/answerHtml', String(data.answer || '').replace(/\n/g,'<br/>'));
      m.setProperty('/results', data.results || []);
      m.setProperty('/mode', data.localOnly ? 'Local fallback' : 'SAP AI Core');
    }catch(e){ MessageBox.error(e.message); }
  }
});});
