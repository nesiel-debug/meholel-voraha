
import React, { useState, useEffect } from 'react';
import { StudySheetData, MCQ } from '../types';
import { generateMasterQuiz, generateVocabularyQuiz } from '../geminiService';
import GoogleFormExporter from './GoogleFormExporter';

interface MasterQuizProps {
  sheets: StudySheetData[];
  onClose: () => void;
  mode?: 'general' | 'vocabulary';
}

const MasterQuiz: React.FC<MasterQuizProps> = ({ sheets, onClose, mode = 'general' }) => {
  const [questions, setQuestions] = useState<MCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<number[]>([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showFormExport, setShowFormExport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initQuiz = async () => {
      try {
        setLoading(true);
        let newQuestions: MCQ[] = [];
        
        if (mode === 'vocabulary') {
            newQuestions = await generateVocabularyQuiz(sheets);
        } else {
            newQuestions = await generateMasterQuiz(sheets);
        }

        setQuestions(newQuestions);
        setAnswers(new Array(newQuestions.length).fill(-1));
      } catch (e: any) {
        setError(e.message || "שגיאה ביצירת המבחן");
      } finally {
        setLoading(false);
      }
    };

    initQuiz();
  }, [sheets, mode]);

  const handleSelect = (qIdx: number, optionIdx: number) => {
    if (isSubmitted) return;
    const newAnswers = [...answers];
    newAnswers[qIdx] = optionIdx;
    setAnswers(newAnswers);
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswerIndex) {
        correct++;
      }
    });
    if (questions.length === 0) return 0;
    return Math.round((correct / questions.length) * 100);
  };

  if (showFormExport && questions.length > 0) {
      const quizTitle = mode === 'vocabulary' 
        ? `בוחן מילים: ${sheets[0]?.masechet || ''}` 
        : `מבחן מסכם: ${sheets[0]?.masechet || ''}`;

      return (
          <GoogleFormExporter 
            customQuiz={{ title: quizTitle, questions: questions }}
            onClose={() => setShowFormExport(false)}
          />
      );
  }

  const score = calculateScore();

  return (
    <div className="fixed inset-0 bg-stone-100 z-50 overflow-y-auto" dir="rtl">
      {/* Header */}
      <div className={`bg-slate-800 text-white p-4 sticky top-0 z-50 shadow-md flex justify-between items-center ${mode === 'vocabulary' ? 'border-b-4 border-blue-500' : 'border-b-4 border-amber-500'}`}>
        <h1 className="text-xl font-bold flex items-center gap-2">
            {mode === 'vocabulary' ? '🔤 בוחן מילים (AI)' : '🏆 בוחן מסכם (AI)'}
            {!loading && <span className="text-xs bg-slate-600 px-2 py-1 rounded-full font-normal">{questions.length} שאלות</span>}
        </h1>
        <div className="flex gap-2">
            {!loading && !error && (
                <button 
                    onClick={() => setShowFormExport(true)}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                >
                    ייצוא ל-Forms
                </button>
            )}
            <button 
            onClick={onClose}
            className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-sm transition-colors"
            >
            סגור
            </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8 pb-24">
        
        {loading && (
             <div className="flex flex-col items-center justify-center mt-20 gap-6">
                <div className={`animate-spin rounded-full h-16 w-16 border-t-4 ${mode === 'vocabulary' ? 'border-blue-500' : 'border-amber-500'}`}></div>
                <div className="text-center">
                    <h2 className="text-xl font-bold text-slate-800 mb-2">
                        {mode === 'vocabulary' ? 'מחלץ מילים ובונה בוחן...' : 'מייצר מבחן מסכם ייחודי...'}
                    </h2>
                    <p className="text-slate-500">ה-AI סורק את דפי העבודה ובונה שאלות חדשות.</p>
                </div>
            </div>
        )}

        {error && (
            <div className="bg-red-50 border border-red-200 p-8 rounded-2xl text-center">
                <div className="text-4xl mb-4">😢</div>
                <h3 className="text-xl font-bold text-red-800 mb-2">אירעה תקלה</h3>
                <p className="text-red-600 mb-4">{error}</p>
                <button onClick={onClose} className="text-slate-600 underline">חזור</button>
            </div>
        )}

        {!loading && !error && (
            <>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center">
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">
                        {mode === 'vocabulary' ? 'בוחן מילולי' : 'מבחן ידע משולב'}
                    </h2>
                    <p className="text-slate-600">
                        {mode === 'vocabulary' 
                            ? 'השאלות מתמקדות בתרגום מילים מארמית לעברית מתוך הסוגיות שנבחרו.' 
                            : `המבחן כולל שאלות על אוצר מילים, מושגים והבנת הסוגיות מתוך ${sheets.length} יחידות הלימוד.`
                        }
                    </p>
                </div>

                <div className="space-y-6">
                    {questions.map((q, qIdx) => {
                    const selected = answers[qIdx];
                    const showFeedback = isSubmitted;

                    return (
                        <div key={qIdx} className="bg-white p-6 rounded-xl shadow-md border border-slate-100">
                        <div className="flex gap-3 mb-4">
                            <span className="bg-slate-100 text-slate-600 font-bold w-8 h-8 flex items-center justify-center rounded-full text-sm">
                                {qIdx + 1}
                            </span>
                            <h3 className="font-bold text-lg text-slate-800 leading-relaxed">
                                {q.question}
                            </h3>
                        </div>

                        <div className="grid gap-3 pr-11">
                            {q.options.map((opt, optIdx) => {
                            let style = "p-3 rounded-lg border-2 flex items-center gap-3 cursor-pointer transition-all ";
                            
                            if (showFeedback) {
                                if (optIdx === q.correctAnswerIndex) {
                                style += "bg-green-100 border-green-500 text-green-900 font-bold";
                                } else if (selected === optIdx && optIdx !== q.correctAnswerIndex) {
                                style += "bg-red-50 border-red-300 text-red-800 opacity-70";
                                } else {
                                style += "bg-slate-50 border-slate-100 text-slate-400 grayscale opacity-50";
                                }
                            } else {
                                style += selected === optIdx 
                                ? "bg-blue-50 border-blue-500 text-blue-900 font-bold shadow-sm"
                                : "hover:bg-slate-50 border-transparent hover:border-slate-200 text-slate-700";
                            }

                            return (
                                <div 
                                key={optIdx} 
                                onClick={() => handleSelect(qIdx, optIdx)}
                                className={style}
                                >
                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${selected === optIdx || (showFeedback && optIdx === q.correctAnswerIndex) ? 'bg-white border-current' : 'border-slate-300 bg-slate-100'}`}>
                                    {optIdx + 1}
                                </div>
                                <span>{opt}</span>
                                {showFeedback && optIdx === q.correctAnswerIndex && <span>✅</span>}
                                </div>
                            );
                            })}
                        </div>
                        </div>
                    );
                    })}
                </div>
            </>
        )}
      </div>

      {/* Footer / Submit Bar */}
      {!loading && !error && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 flex justify-center items-center shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            {!isSubmitted ? (
            <button
                onClick={() => {
                    const answered = answers.filter(a => a !== -1).length;
                    if (answered < questions.length) {
                        if (!window.confirm(`ענית רק על ${answered} מתוך ${questions.length} שאלות. האם להגיש בכל זאת?`)) return;
                    }
                    setIsSubmitted(true);
                }}
                className={`text-white font-bold py-3 px-12 rounded-xl text-xl shadow-lg transition-transform hover:scale-105 ${mode === 'vocabulary' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-amber-600 hover:bg-amber-700'}`}
            >
                הגש מבחן 🏁
            </button>
            ) : (
            <div className="flex items-center gap-6 animate-in slide-in-from-bottom-5">
                <div className="text-right">
                    <div className="text-sm text-slate-500">ציון סופי</div>
                    <div className={`text-4xl font-black ${score > 80 ? 'text-green-600' : 'text-amber-600'}`}>
                        {score}
                    </div>
                </div>
                <button 
                    onClick={onClose}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold py-3 px-8 rounded-xl"
                >
                    סיים וחזור
                </button>
            </div>
            )}
        </div>
      )}
    </div>
  );
};

export default MasterQuiz;
