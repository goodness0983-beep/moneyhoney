
import React from 'react';
import { ExpenseRecord } from '../types';

interface RecordCardProps {
  record: ExpenseRecord;
  onUpdateStatus: (id: string, type: 'request' | 'payout', date: string) => void;
  onDelete: (id: string) => void;
}

export const RecordCard: React.FC<RecordCardProps> = ({ record, onUpdateStatus, onDelete }) => {
  const isToRequest = !record.requestDate;
  const isPending = record.requestDate && !record.payoutDate;
  const isPaid = !!record.payoutDate;

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!record.attachmentData || !record.attachmentName) return;
    const link = document.createElement('a');
    link.href = record.attachmentData;
    link.download = record.attachmentName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`bg-white rounded-[32px] p-6 border-b-8 border-r-4 ${
      isToRequest ? 'border-red-400' : isPending ? 'border-orange-400' : 'border-yellow-400'
    } shadow-lg transition-all active:scale-[0.98] mb-6 relative overflow-hidden group`}>
      
      {/* Decorative coin icon for paid items */}
      {isPaid && <div className="absolute -top-2 -right-2 text-4xl opacity-10 rotate-12">💰</div>}

      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-3 py-1 rounded-full text-[10px] font-black border-2 ${
              isToRequest ? 'bg-red-50 text-red-600 border-red-200' : 
              isPending ? 'bg-orange-50 text-orange-600 border-orange-200' : 
              'bg-yellow-50 text-yellow-700 border-yellow-300'
            }`}>
              {isToRequest ? '🉐 帳單未到' : isPending ? '⏳ 錢在路上' : '✨ 財富歸位'}
            </span>
          </div>
          <h3 className="text-xl font-black text-gray-800 truncate pr-2">{record.item}</h3>
        </div>
        <div className="text-right">
          <p className="text-3xl font-black text-red-600 tracking-tighter">
            <span className="text-sm font-black mr-1">$</span>
            {record.amount.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-bold text-gray-500 mb-6 bg-yellow-50/50 p-3 rounded-2xl border border-yellow-100">
        <div className="flex items-center gap-2">
          <i className="fas fa-calendar-day text-orange-300"></i>
          <span>交易: {record.transactionDate}</span>
        </div>
        <div className="flex items-center gap-2">
          <i className="fas fa-paper-plane text-orange-300"></i>
          <span>請款: {record.requestDate || '等帳單...'}</span>
        </div>
        {record.payoutDate && (
          <div className="flex items-center gap-2 col-span-2 text-green-600">
            <i className="fas fa-hand-holding-usd"></i>
            <span>撥款入袋: {record.payoutDate}</span>
          </div>
        )}
      </div>

      {record.attachmentName && record.attachmentData && (
        <button 
          onClick={handleDownload}
          className="w-full mb-6 p-3 bg-white hover:bg-yellow-50 rounded-2xl flex items-center justify-between group/dl transition-all border-2 border-yellow-100 active:scale-95"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 bg-yellow-100 rounded-xl flex items-center justify-center text-yellow-600 group-hover/dl:bg-yellow-200 transition-colors">
              <i className="fas fa-paperclip text-sm"></i>
            </div>
            <span className="text-[10px] text-gray-600 truncate font-black uppercase tracking-tight">{record.attachmentName}</span>
          </div>
          <i className="fas fa-cloud-download-alt text-yellow-400 group-hover/dl:text-yellow-600"></i>
        </button>
      )}

      <div className="flex gap-3">
        {isToRequest && (
          <button
            onClick={() => onUpdateStatus(record.id, 'request', new Date().toISOString().split('T')[0])}
            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-2xl text-xs font-black shadow-lg shadow-red-100 transition-all active:translate-y-1"
          >
            報帳去！🚀
          </button>
        )}
        {isPending && (
          <button
            onClick={() => onUpdateStatus(record.id, 'payout', new Date().toISOString().split('T')[0])}
            className="flex-1 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white py-3 rounded-2xl text-xs font-black shadow-lg shadow-yellow-100 transition-all active:translate-y-1"
          >
            領錢囉！🏦
          </button>
        )}
        {isPaid && (
          <div className="flex-1 bg-yellow-50 text-yellow-600 py-3 rounded-2xl text-xs font-black text-center border-2 border-yellow-200">
            恭喜入庫 ㊗️
          </div>
        )}
        <button
          onClick={() => onDelete(record.id)}
          className="w-12 h-12 flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors rounded-2xl hover:bg-red-50"
        >
          <i className="far fa-trash-alt"></i>
        </button>
      </div>
    </div>
  );
};
