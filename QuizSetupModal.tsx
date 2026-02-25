
import React, { useState } from 'react';
import { SavedSheet } from '../types';

interface QuizSetupModalProps {
  savedSheets: SavedSheet[];
  onClose: () => void;
  onStart: (selectedIds: string[], quizType: 'general' | 'vocabulary') => void;
  onDelete: (id: string) => void;
}

const QuizSetupModal: React.FC<QuizSetupModalProps> = ({ savedSheets, onClose, onStart, onDelete }) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quizType, setQuizType] = useState<'general' | 'vocabulary'>('general');

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === savedSheets.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(savedSheets.map(s => s.id));
    }
  };

  const handleStart = () => {
    if (selectedIds.length === 0) return;
    onStart(selectedIds, quizType);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="bg-amber-600 p-6 text-white rounded-t-2xl flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">🎯 הגדרת מבחן מסכם</h2>
            <p className="opacity-90 text-sm">הגדירו את סוג המבחן והחומר הכלול</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl">✕</button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* Quiz Type Selector */}
          <div className="mb-8">
            <h3 className="font-bold text-slate-800 mb-3">סוג המבחן:</h3>
            <div className="grid grid-cols-2 gap-4">
                <button 
                    onClick={() => setQuizType('general')}
                    className={`p-4 rounded-xl border-2 transition-all text-center flex flex-col items-center gap-2 ${
                        quizType === 'general' 
                        ? 'border-amber-500 bg-amber-50 text-amber-900' 
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                >
                    <span className="text-3xl">🏆</span>
                    <span className="font-bold">מבחן מסכם כללי</span>
                    <span className="text-xs opacity-70">שאלות ידע, הבנה, מושגים ומילים</span>
                </button>

                <button 
                    onClick={() => setQuizType('vocabulary')}
                    className={`p-4 rounded-xl border-2 transition-all text-center flex flex-col items-center gap-2 ${
                        quizType === 'vocabulary' 
                        ? 'border-blue-500 bg-blue-50 text-blue-900' 
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                >
                    <span className="text-3xl">🔤</span>
                    <span className="font-bold">בוחן מילים בארמית</span>
                    <span className="text-xs opacity-70">מתמקד אך ורק בתרגום מילים</span>
                </button>
            </div>
          </div>

          {/* List Header */}
          <div className="flex justify-between items-center mb-4 border-b pb-2">
             <span className="font-bold text-slate-700">חומר הלימוד למבחן:</span>
             <button 
                onClick={toggleAll}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
             >
                {selectedIds.length === savedSheets.length ? 'בטל בחירה' : 'בחר הכל'}
             </button>
          </div>

          {/* List */}
          {savedSheets.length === 0 ? (
             <p className="text-center text-slate-400 py-10">הספרייה ריקה. צרו ושמרו דפי עבודה תחילה.</p>
          ) : (
            <div className="space-y-3">
              {savedSheets.map((sheet, index) => {
                const isSelected = selectedIds.includes(sheet.id);
                return (
                  <div 
                    key={sheet.id}
                    onClick={() => toggleSelection(sheet.id)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-4 ${
                      isSelected 
                        ? 'bg-amber-50 border-amber-500' 
                        : 'bg-white border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <span className="font-bold text-slate-400 text-lg min-w-[1.5rem] text-center">{index + 1}.</span>
                    <div className={`w-6 h-6 rounded flex items-center justify-center border ${isSelected ? 'bg-amber-500 border-amber-500 text-white' : 'border-slate-300 bg-white'}`}>
                        {isSelected && '✓'}
                    </div>
                    <div>
                        <h3 className={`font-bold text-lg ${isSelected ? 'text-amber-900' : 'text-slate-700'}`}>
                            {sheet.mainTitle}
                        </h3>
                        <p className="text-xs text-slate-400">{sheet.date} • {sheet.sheets.length} יחידות</p>
                    </div>

                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(sheet.id);
                        }}
                        className="mr-auto text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors z-10"
                        title="מחק מהספרייה"
                    >
                        🗑️
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-slate-50 rounded-b-2xl flex justify-between items-center">
            <div className="text-sm text-slate-500">
                נבחרו: <b>{selectedIds.length}</b> פריטים
            </div>
            <button 
                onClick={handleStart}
                disabled={selectedIds.length === 0}
                className={`px-8 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2 ${
                    selectedIds.length > 0 
                    ? 'bg-amber-600 hover:bg-amber-700 text-white transform hover:scale-105' 
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                }`}
            >
               <span>צור {quizType === 'vocabulary' ? 'בוחן מילים' : 'מבחן'}</span>
               <span>←</span>
            </button>
        </div>

      </div>
    </div>
  );
};

export default QuizSetupModal;
