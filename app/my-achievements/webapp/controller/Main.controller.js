sap.ui.define(['sap/ui/core/mvc/Controller','sap/ui/model/json/JSONModel','sap/m/MessageToast','sap/m/MessageBox'], function(Controller, JSONModel, MessageToast, MessageBox) {
'use strict';
const BASE = '/odata/ingestion';
return Controller.extend('achievementassistant.myachievements.controller.Main', {
  onInit(){ this.getView().setModel(new JSONModel({draft:{Category:'DELIVERY',AchievedOn:new Date().toISOString().slice(0,10)}, achievements:[], kpis:{total:0,submitted:0,drafts:0}, file:null})); this.onRefresh(); },
  async csrf(){ const r=await fetch(`${BASE}/`,{headers:{'x-csrf-token':'fetch'}}); return r.headers.get('x-csrf-token'); },
  async onRefresh(){ await Promise.all([this.loadAchievements(), this.loadKpis()]); },
  async loadAchievements(){ const r=await fetch(`${BASE}/MyAchievements?$orderby=modifiedAt desc`); const j=await r.json(); this.getView().getModel().setProperty('/achievements', j.value || []); },
  async loadKpis(){ try{ const r=await fetch(`${BASE}/getKpis()`); const j=await r.json(); this.getView().getModel().setProperty('/kpis', j); }catch(e){ console.warn(e); } },
  onFileChange(e){ this.getView().getModel().setProperty('/file', e.getParameter('files')?.[0] || null); },
  onClear(){ this.getView().getModel().setProperty('/draft', {Category:'DELIVERY',AchievedOn:new Date().toISOString().slice(0,10)}); this.getView().getModel().setProperty('/file', null); },
  async createAchievement(status){
    const m=this.getView().getModel(); const d={...m.getProperty('/draft'), Status: status};
    if(!d.Title || !d.Text || !d.AchievedOn) return MessageBox.error('Title, date, and achievement text are required.');
    const token=await this.csrf();
    const r=await fetch(`${BASE}/MyAchievements`,{method:'POST',headers:{'content-type':'application/json','x-csrf-token':token},body:JSON.stringify(d)});
    if(!r.ok) throw new Error(await r.text());
    const created=await r.json();
    const file=m.getProperty('/file');
    if(file) await this.uploadAttachment(created.ID, file, token);
    if(status==='SUBMITTED') await fetch(`${BASE}/MyAchievements(${created.ID})/submit`,{method:'POST',headers:{'content-type':'application/json','x-csrf-token':token},body:'{}'});
    MessageToast.show(status==='SUBMITTED'?'Achievement submitted and embedded.':'Draft saved.');
    this.onClear(); await this.onRefresh();
  },
  async uploadAttachment(achievementId, file, token){
    const arr=Array.from(new Uint8Array(await file.arrayBuffer()));
    const base64=btoa(String.fromCharCode.apply(null, arr));
    const payload={ Achievement_ID: achievementId, FileName:file.name, MediaType:file.type || 'application/octet-stream', Size:file.size, Content:base64 };
    const r=await fetch(`${BASE}/Attachments`,{method:'POST',headers:{'content-type':'application/json','x-csrf-token':token},body:JSON.stringify(payload)});
    if(!r.ok) throw new Error(await r.text());
  },
  onSaveDraft(){ this.createAchievement('DRAFT').catch(e=>MessageBox.error(e.message)); },
  onSubmit(){ this.createAchievement('SUBMITTED').catch(e=>MessageBox.error(e.message)); },
  onEdit(){ MessageToast.show('Edit can be enabled via bound OData update.'); },
  async onDelete(e){ const ctx=e.getSource().getBindingContext(); if(!ctx) return; MessageToast.show('Delete placeholder: add DELETE call if business process allows deletion.'); }
});});
