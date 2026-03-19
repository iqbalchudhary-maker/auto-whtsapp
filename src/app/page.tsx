"use client"
import { useState, useEffect } from 'react';
import { Globe, MapPin, Database, Zap, Send, Mail, Edit3, Trash2, Save, CheckCircle, Clock, Loader2, PlayCircle, XCircle } from 'lucide-react';
import { huntLeadsAction } from './actions/huntLeads'; 

export default function NexusBolt() {
  const [category, setCategory] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [standardMessage, setStandardMessage] = useState('');
  const [leads, setLeads] = useState<any[]>([]);
  const [isHunting, setIsHunting] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'sent'>('pending');
  const [selectedLeads, setSelectedLeads] = useState<number[]>([]);

  const fetchData = async () => {
    try {
      const leadsRes = await fetch('/api/leads');
      const leadsData = await leadsRes.json();
      setLeads(leadsData);

      const msgRes = await fetch('/api/template');
      const msgData = await msgRes.json();
      if (msgData.content) setStandardMessage(msgData.content);
    } catch (err) {
      console.error("Fetch error:", err);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const toggleSelect = (id: number) => {
    setSelectedLeads(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    const pendingIds = leads.filter(l => l.status !== 'sent').map(l => l.id);
    setSelectedLeads(pendingIds.slice(0, 50));
  };

  const saveTemplate = async () => {
    try {
      const res = await fetch('/api/template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: standardMessage }),
      });
      if (res.ok) alert("✅ Template Saved!");
    } catch (err) {
      alert("❌ Error saving template");
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchData();
  };

  const handleWhatsApp = (lead: any) => {
    let targetPhone = lead.phone;
    if (!targetPhone || targetPhone === "N/A") return;
    const cleanPhone = targetPhone.replace(/\D/g, '');
    const msg = standardMessage.replace('[Name]', lead.companyName);
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    updateStatus(lead.id, 'sent');
  };

  const handleEmail = async (lead: any) => {
    if (!lead.email) return;
    const msg = standardMessage.replace('[Name]', lead.companyName);
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: lead.email, subject: `Proposal for ${lead.companyName}`, text: msg })
    });
    if (res.ok) updateStatus(lead.id, 'sent');
  };

  const startAutomation = async () => {
    if (selectedLeads.length === 0) return alert("Pehle leads select karein!");
    alert("Automation Queued! Har 2 minute baad message send hoga.");
    await fetch('/api/automation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedLeads })
    });
  };

  const handleHunt = async () => {
    if (!category || !country) return alert("Category and Country are required!");
    setIsHunting(true);
    try {
      await huntLeadsAction(category, country, city);
      await fetchData();
    } finally {
      setIsHunting(false);
    }
  };

  const deleteLead = async (id: number) => {
    if (!confirm("Are you sure?")) return;
    const res = await fetch(`/api/leads/${id}`, { method: 'DELETE' });
    if (res.ok) fetchData();
  };

  const filteredLeads = leads.filter(l => activeTab === 'sent' ? l.status === 'sent' : l.status !== 'sent');

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 p-4 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <h1 className="text-5xl font-black italic tracking-tighter bg-linear-to-r from-cyan-400 to-blue-600 bg-clip-text text-transparent leading-none">NEXUS BOLT</h1>
            <div className="flex gap-3">
                {selectedLeads.length > 0 && (
                    <button onClick={() => setSelectedLeads([])} className="px-4 py-3 bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl text-[10px] font-black tracking-widest transition-all border border-red-500/20">
                        DESELECT ({selectedLeads.length})
                    </button>
                )}
                <button onClick={selectAllVisible} className="px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-[10px] font-black tracking-widest transition-all">
                    SELECT TOP 50
                </button>
                <button onClick={startAutomation} className="flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-500 rounded-2xl text-[10px] font-black tracking-widest transition-all shadow-lg shadow-orange-900/20">
                    <PlayCircle size={14}/> START 2-MIN AUTOMATION ({selectedLeads.length})
                </button>
            </div>
        </div>

        {/* Template & Search */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-slate-900/50 border border-slate-800 p-6 rounded-[2.5rem] flex flex-col gap-3">
            <div className="flex justify-between items-center px-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Message Template</label>
                <button onClick={saveTemplate} className="flex items-center gap-1 text-[10px] font-black bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-3 py-1 rounded-lg hover:bg-cyan-500 hover:text-white transition-all">
                    <Save size={12}/> SAVE
                </button>
            </div>
            <textarea value={standardMessage} onChange={(e) => setStandardMessage(e.target.value)} className="w-full h-32 bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm outline-none focus:border-cyan-500 transition-all resize-none" placeholder="Message Template..."/>
          </div>

          <div className="lg:col-span-2 bg-slate-900/50 border border-slate-800 p-8 rounded-[2.5rem] flex flex-col justify-center">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input type="text" placeholder="Category" className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm outline-none" value={category} onChange={(e) => setCategory(e.target.value)} />
              <input type="text" placeholder="Country" className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm outline-none" value={country} onChange={(e) => setCountry(e.target.value)} />
              <button onClick={handleHunt} disabled={isHunting} className={`flex items-center justify-center gap-2 rounded-2xl font-black text-xs tracking-widest transition-all ${isHunting ? 'bg-slate-800 text-slate-500' : 'bg-linear-to-r from-cyan-600 to-blue-700'}`}>
                {isHunting ? <><Loader2 size={16} className="animate-spin" /> HUNTING...</> : "HUNT NEW COMPANIES"}
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
          <div className="flex bg-slate-950/50 border-b border-slate-800">
            <button onClick={() => setActiveTab('pending')} className={`flex-1 p-5 flex items-center justify-center gap-2 font-bold transition-all ${activeTab === 'pending' ? 'text-cyan-400 bg-slate-800/40' : 'text-slate-500'}`}>
                <Clock size={18}/> PENDING ({leads.filter(l => l.status !== 'sent').length})
            </button>
            <button onClick={() => setActiveTab('sent')} className={`flex-1 p-5 flex items-center justify-center gap-2 font-bold transition-all ${activeTab === 'sent' ? 'text-emerald-400 bg-slate-800/40' : 'text-slate-500'}`}>
                <CheckCircle size={18}/> SENT HISTORY ({leads.filter(l => l.status === 'sent').length})
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-950 text-slate-500 text-[10px] uppercase tracking-[0.2em]">
                <tr>
                  <th className="p-5 w-10">Select</th>
                  <th className="p-5">Company</th>
                  <th className="p-5">Contact</th>
                  <th className="p-5 text-center">Direct</th>
                  <th className="p-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className={`hover:bg-slate-800/20 transition-all border-b border-slate-800 ${selectedLeads.includes(lead.id) ? 'bg-cyan-500/5' : ''}`}>
                    <td className="p-5 text-center">
                       <input 
                         type="checkbox" 
                         checked={selectedLeads.includes(lead.id)} 
                         onChange={() => toggleSelect(lead.id)}
                         className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
                       />
                    </td>
                    <td className="p-5">
                      <div className="font-bold text-slate-200">{lead.companyName}</div>
                      <div className="text-[10px] text-cyan-500 flex items-center gap-1 mt-1 italic"><Globe size={10}/> {lead.website || 'N/A'}</div>
                    </td>
                    <td className="p-5">
                      <div className="text-[11px] text-emerald-500 font-mono font-bold leading-none">{lead.phone}</div>
                      <div className="text-[10px] text-slate-500 mt-1 truncate max-w-37.5">{lead.email || 'N/A'}</div>
                    </td>
                    <td className="p-5">
                       <div className="flex justify-center gap-2">
                          <button onClick={() => handleWhatsApp(lead)} className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg hover:bg-emerald-500 hover:text-white transition-all"><Send size={14}/></button>
                          <button onClick={() => handleEmail(lead)} className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500 hover:text-white transition-all"><Mail size={14}/></button>
                       </div>
                    </td>
                    <td className="p-5 text-right">
                       <button onClick={() => deleteLead(lead.id)} className="text-slate-600 hover:text-red-500 transition-colors p-1"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}