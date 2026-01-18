
import React, { useState, useEffect, useMemo } from 'react';
import { ExpenseRecord, FilterType } from './types';
import { RecordCard } from './components/RecordCard';

const App: React.FC = () => {
  const [records, setRecords] = useState<ExpenseRecord[]>([]);
  const [filter, setFilter] = useState<FilterType>('to_request');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    transactionDate: new Date().toISOString().split('T')[0],
    item: '',
    amount: '',
    hasRequested: false,
    requestDate: new Date().toISOString().split('T')[0],
  });
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('moneyhoney_records_v2');
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse records", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('moneyhoney_records_v2', JSON.stringify(records));
  }, [records]);

  const stats = useMemo(() => {
    const toRequest = records.filter(r => !r.requestDate);
    const pendingPayout = records.filter(r => r.requestDate && !r.payoutDate);
    return {
      toRequestTotal: toRequest.reduce((sum, r) => sum + r.amount, 0),
      pendingPayoutTotal: pendingPayout.reduce((sum, r) => sum + r.amount, 0),
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (filter === 'all') return records;
    if (filter === 'to_request') return records.filter(r => !r.requestDate);
    if (filter === 'pending') return records.filter(r => r.requestDate && !r.payoutDate);
    if (filter === 'paid') return records.filter(r => !!r.payoutDate);
    return records;
  }, [records, filter]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        setAttachment({ name: file.name, data: base64Data });

        // Call Backend API to parse receipt
        setIsAnalyzing(true);
        try {
          const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Data })
          });

          if (response.ok) {
            const result = await response.json();
            if (result.item || result.amount || result.transactionDate) {
              setFormData(prev => ({
                ...prev,
                item: result.item || prev.item,
                amount: result.amount?.toString() || prev.amount,
                transactionDate: result.transactionDate || prev.transactionDate
              }));
            }
          }
        } catch (error) {
          console.error("Analysis failed", error);
        } finally {
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.item || !formData.amount) return;

    const newRecord: ExpenseRecord = {
      id: Date.now().toString(),
      transactionDate: formData.transactionDate,
      item: formData.item,
      amount: parseFloat(formData.amount),
      requestDate: formData.hasRequested ? formData.requestDate : null,
      payoutDate: null,
      status: formData.hasRequested ? 'pending' : 'to_request',
      attachmentName: attachment?.name,
      attachmentData: attachment?.data
    };

    setRecords([newRecord, ...records]);
    setFormData({
      transactionDate: new Date().toISOString().split('T')[0],
      item: '',
      amount: '',
      hasRequested: false,
      requestDate: new Date().toISOString().split('T')[0],
    });
    setAttachment(null);
    setIsModalOpen(false);
  };

  const updateStatus = (id: string, type: 'request' | 'payout', date: string) => {
    setRecords(records.map(r => {
      if (r.id !== id) return r;
      if (type === 'request') return { ...r, requestDate: date, status: 'pending' };
      return { ...r, payoutDate: date, status: 'paid' };
    }));
  };

  const deleteRecord = (id: string) => {
    if (window.confirm('確定要刪除這筆紀錄嗎？')) {
      setRecords(records.filter(r => r.id !== id));
    }
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Piggy Header */}
      <header className="bg-white px-6 pt-10 pb-6 rounded-b-[50px] shadow-lg border-b-4 border-yellow-400 sticky top-0 z-10">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-400 w-14 h-14 rounded-full flex items-center justify-center text-3xl shadow-inner border-2 border-yellow-500 coin-animation">
              🐷
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-800 tracking-tight leading-none">
                發財豬 <span className="text-yellow-600">MoneyPiggy</span>
              </h1>
              <p className="text-orange-400 text-[10px] font-black mt-1 uppercase tracking-widest">恭喜發財．報帳順利</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-yellow-500 font-black text-xs">福氣滿滿</div>
            <div className="flex gap-1 justify-end mt-1">
              {[1, 2, 3].map(i => <i key={i} className="fas fa-coins text-yellow-400 text-[10px]"></i>)}
            </div>
          </div>
        </div>

        {/* Wealth Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-orange-400 to-red-500 rounded-3xl p-4 text-white shadow-md relative overflow-hidden group">
            <i className="fas fa-receipt absolute -right-2 -bottom-2 text-4xl opacity-20 group-hover:scale-125 transition-transform"></i>
            <p className="text-[10px] font-bold opacity-80 mb-1">準備請款 (帳單中)</p>
            <p className="text-xl font-black">${stats.toRequestTotal.toLocaleString()}</p>
          </div>
          <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-3xl p-4 text-white shadow-md relative overflow-hidden group">
            <i className="fas fa-hand-holding-usd absolute -right-2 -bottom-2 text-4xl opacity-20 group-hover:scale-125 transition-transform"></i>
            <p className="text-[10px] font-bold opacity-80 mb-1">審核中 (回口袋中)</p>
            <p className="text-xl font-black">${stats.pendingPayoutTotal.toLocaleString()}</p>
          </div>
        </div>
      </header>

      <main className="px-6 mt-8">
        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
          {[
            { id: 'to_request', label: '待請款 📑', activeClass: 'bg-red-500 text-white border-red-500' },
            { id: 'pending', label: '等發財 ⏳', activeClass: 'bg-orange-500 text-white border-orange-500' },
            { id: 'paid', label: '已入袋 💰', activeClass: 'bg-yellow-500 text-white border-yellow-500' },
            { id: 'all', label: '全家財', activeClass: 'bg-gray-800 text-white border-gray-800' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as FilterType)}
              className={`px-5 py-2.5 rounded-full text-xs font-black whitespace-nowrap transition-all border-2 shadow-sm ${filter === f.id
                  ? f.activeClass
                  : 'bg-white border-yellow-100 text-gray-400 hover:border-yellow-300'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Records List */}
        <div className="space-y-4">
          {filteredRecords.length > 0 ? (
            filteredRecords.map(record => (
              <RecordCard
                key={record.id}
                record={record}
                onUpdateStatus={updateStatus}
                onDelete={deleteRecord}
              />
            ))
          ) : (
            <div className="py-20 text-center">
              <div className="text-7xl mb-4 grayscale opacity-20">🪙</div>
              <p className="text-gray-400 font-black">錢包空空，趕快記一筆！</p>
            </div>
          )}
        </div>
      </main>

      {/* Floating Add Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-8 right-6 w-18 h-18 bg-red-500 rounded-full text-white text-3xl shadow-xl shadow-red-200 hover:scale-110 active:scale-95 transition-all flex items-center justify-center z-20 border-6 border-white"
      >
        <div className="relative">
          <i className="fas fa-plus"></i>
          <span className="absolute -top-6 -left-1 text-xs">🉐</span>
        </div>
      </button>

      {/* Modal - Piggy Bank Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-red-900/40 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-[50px] sm:rounded-[50px] p-8 animate-slide-up max-h-[90vh] overflow-y-auto border-t-8 border-yellow-400">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-black text-gray-800">招財進寶 📝</h2>
                <p className="text-xs text-orange-400 font-bold">記錄每一筆財富的流向</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center text-gray-400">
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="relative">
                  <label className="text-[10px] font-black text-yellow-600 absolute -top-2 left-4 bg-white px-2 z-10">交易名稱</label>
                  <input
                    type="text"
                    required
                    placeholder="這筆錢花在哪裡？"
                    value={formData.item}
                    onChange={e => setFormData({ ...formData, item: e.target.value })}
                    className="w-full bg-yellow-50/50 border-2 border-yellow-100 rounded-2xl px-5 py-4 text-sm font-medium input-cute"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <label className="text-[10px] font-black text-yellow-600 absolute -top-2 left-4 bg-white px-2 z-10">金幣金額</label>
                    <input
                      type="number"
                      required
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={e => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full bg-yellow-50/50 border-2 border-yellow-100 rounded-2xl px-5 py-4 text-sm font-black text-red-500 input-cute"
                    />
                  </div>
                  <div className="relative">
                    <label className="text-[10px] font-black text-yellow-600 absolute -top-2 left-4 bg-white px-2 z-10">交易日期</label>
                    <input
                      type="date"
                      required
                      value={formData.transactionDate}
                      onChange={e => setFormData({ ...formData, transactionDate: e.target.value })}
                      className="w-full bg-yellow-50/50 border-2 border-yellow-100 rounded-2xl px-5 py-4 text-xs input-cute"
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-3xl border-2 border-orange-100">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.hasRequested}
                    onChange={e => setFormData({ ...formData, hasRequested: e.target.checked })}
                    className="w-6 h-6 rounded-full accent-red-500 cursor-pointer"
                  />
                  <span className="text-sm font-black text-orange-800">已向大主管請款（報帳）</span>
                </label>

                {formData.hasRequested && (
                  <div className="mt-4 pt-4 border-t border-orange-200 animate-slide-up">
                    <label className="block text-[10px] font-black text-orange-400 mb-2 uppercase">請款完成日期</label>
                    <input
                      type="date"
                      value={formData.requestDate}
                      onChange={e => setFormData({ ...formData, requestDate: e.target.value })}
                      className="w-full bg-white border-2 border-orange-100 rounded-xl px-4 py-3 text-sm focus:border-red-400 outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-yellow-600 ml-4 uppercase">證明憑據 (重要附件)</label>
                <div className="relative border-4 border-dashed border-yellow-200 rounded-3xl p-6 bg-yellow-50/30 text-center hover:bg-yellow-50 transition-colors cursor-pointer overflow-hidden group">
                  <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" disabled={isAnalyzing} />
                  <div className="text-yellow-600">
                    <i className={`fas ${isAnalyzing ? 'fa-spinner fa-spin' : (attachment ? 'fa-check-circle text-green-500' : 'fa-coins')} text-3xl mb-2 group-hover:scale-125 transition-transform`}></i>
                    <p className="text-xs font-black">
                      {isAnalyzing ? '發財豬正在幫您看帳單...' : (attachment ? attachment.name : '點擊上傳發票或收據')}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-red-500 to-orange-600 text-white py-5 rounded-3xl font-black text-xl transition-all shadow-xl shadow-red-200 active:scale-95 hover:brightness-110"
              >
                存入金豬 🐷✨
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes slide-up { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-up { animation: slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        .no-scrollbar::-webkit-scrollbar { display: none; }
      `}} />
    </div>
  );
};

export default App;
