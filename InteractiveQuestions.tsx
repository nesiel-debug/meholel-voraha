
import React, { useState, useEffect } from 'react';
import { StudySheetData, MCQ } from '../types';

interface QuestionsProps {
  questions: StudySheetData['questions'];
  isStudentMode?: boolean; // Just affects styling/header
  readOnly?: boolean;      // If true, user cannot change answers
  initialAnswers?: {       // For loading a completed quiz
    review: number[];
    table: number | null;
  };
  onSubmit?: (score: number, answers: { review: number[], table: number | null }) => void;
}

const QuestionItem: React.FC<{ 
  title: string, 
  data: MCQ, 
  index: number, 
  onSelect: (idx: number) => void, 
  selected: number | null,
  readOnly: boolean,
  showFeedback: boolean
}> = ({ title, data, index, onSelect, selected, readOnly, showFeedback }) => {
  if (!data || !data.options || !Array.isArray(data.options)) {
    return null;
  }

  return (
    <section className="question-box bg-white p-6 rounded-xl border border-slate-200 shadow-sm mb-6 break-inside-avoid">
      <h3 className="text-xl font-bold text-slate-800 border-r-4 border-amber-500 pr-3 mb-4">{title}</h3>
      <p className="text-lg mb-6 font-medium leading-relaxed">{data.question}</p>
      <div className="grid gap-3">
        {data.options.map((opt, i) => {
          const isSelected = selected === i;
          const isCorrect = i === data.correctAnswerIndex;
          
          let style = "p-4 border-2 rounded-xl flex items-center justify-between transition-all ";
          
          if (showFeedback) {
              // Review Mode Logic (After submission)
              if (isSelected && isCorrect) {
                  style += "bg-green-100 border-green-500 text-green-900 shadow-md"; // Correctly selected
              } else if (isSelected && !isCorrect) {
                  style += "bg-red-50 border-red-400 text-red-900 shadow-md opacity-80"; // Wrongly selected
              } else if (!isSelected && isCorrect) {
                  style += "bg-green-50 border-green-300 text-green-800 border-dashed"; // The correct answer (missed)
              } else {
                  style += "opacity-40 border-slate-100 grayscale"; // Irrelevant option
              }
          } else {
              // Active Quiz Logic
              style += "cursor-pointer ";
              style += isSelected 
                ? "bg-amber-100 border-amber-500 text-amber-900 shadow-md font-bold" 
                : "hover:bg-slate-50 border-slate-100 text-slate-700";
          }

          return (
            <div key={i} className={style} onClick={() => !readOnly && onSelect(i)}>
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${isSelected || (showFeedback && isCorrect) ? 'bg-white shadow-sm' : 'bg-slate-100 text-slate-500'}`}>
                  {i + 1}
                </span>
                <span className="text-lg">{opt}</span>
              </div>
              {showFeedback && isCorrect && <span className="text-2xl">✅</span>}
              {showFeedback && isSelected && !isCorrect && <span className="text-2xl">❌</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
};

const InteractiveQuestions: React.FC<QuestionsProps> = ({ 
  questions, 
  isStudentMode = false, 
  readOnly = false,
  initialAnswers,
  onSubmit
}) => {
  const [reviewAnswers, setReviewAnswers] = useState<number[]>(
    initialAnswers?.review || new Array(questions.review.length).fill(-1)
  );
  const [tableAnswer, setTableAnswer] = useState<number | null>(
    initialAnswers?.table ?? null
  );

  const [isSubmitted, setIsSubmitted] = useState(readOnly);

  // Sync state if initialAnswers change (e.g. switching students)
  useEffect(() => {
    if (initialAnswers) {
        setReviewAnswers(initialAnswers.review);
        setTableAnswer(initialAnswers.table);
        setIsSubmitted(true);
    } else if (!readOnly) {
        // Reset if starting fresh
        setReviewAnswers(new Array(questions.review.length).fill(-1));
        setTableAnswer(null);
        setIsSubmitted(false);
    }
  }, [initialAnswers, readOnly, questions]);

  const handleReviewSelect = (qIndex: number, optionIndex: number) => {
    if (readOnly || isSubmitted) return;
    const newAnswers = [...reviewAnswers];
    newAnswers[qIndex] = optionIndex;
    setReviewAnswers(newAnswers);
  };

  const calculateScore = () => {
    let correct = 0;
    let totalQuestions = 0;

    questions.review.forEach((q, idx) => {
      totalQuestions++;
      if (reviewAnswers[idx] === q.correctAnswerIndex) correct++;
    });

    if (questions.comparison?.question) {
      totalQuestions++;
      if (tableAnswer === questions.comparison.question.correctAnswerIndex) correct++;
    }

    if (totalQuestions === 0) return 0;
    return Math.round((correct / totalQuestions) * 100);
  };

  const handleFinish = () => {
    // Validation
    const allReviewAnswered = reviewAnswers.every(a => a !== -1);
    const tableAnswered = !questions.comparison?.question || tableAnswer !== null;
    
    if (!allReviewAnswered || !tableAnswered) {
      alert("נא לענות על כל השאלות לפני ההגשה.");
      return;
    }

    setIsSubmitted(true);
    
    if (onSubmit) {
        onSubmit(calculateScore(), { review: reviewAnswers, table: tableAnswer });
    }
  };

  // In ReadOnly mode (after submission), we show feedback.
  // In Active mode, we hide feedback until submitted.
  const showFeedback = isSubmitted || readOnly;

  return (
    <div className="space-y-8 mt-4 text-right">
      
      {/* 1. Comparison Table Section */}
      {questions.comparison?.table && (
        <div className="space-y-6">
           <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-hidden print:overflow-visible">
            <h3 className="text-xl font-bold text-slate-800 border-r-4 border-amber-500 pr-3 mb-4">א. טבלה להשוואה וסיכום</h3>
            <div className="overflow-x-auto print:overflow-visible rounded-lg border border-slate-200 mb-6">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-slate-800 text-white print:bg-slate-200 print:text-black">
                    {questions.comparison.table.headers.map((h, i) => (
                      <th key={i} className="p-4 font-bold border-l border-slate-700 print:border-slate-400 last:border-l-0">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {questions.comparison.table.rows?.map((row, i) => (
                    <tr key={i} className="border-b border-slate-100 print:border-slate-300">
                      {row.map((cell, j) => (
                        <td key={j} className="p-4 border-l border-slate-100 print:border-slate-300 last:border-l-0 text-slate-700">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <QuestionItem 
              title="שאלה על הטבלה" 
              data={questions.comparison.question} 
              index={999} 
              onSelect={(i) => setTableAnswer(i)} 
              selected={tableAnswer}
              readOnly={isSubmitted || readOnly}
              showFeedback={showFeedback}
            />
          </section>
        </div>
      )}

      {/* 2. Review Questions Section */}
      <div className="pt-6">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-2xl bg-amber-100 p-2 rounded-lg print:border print:border-slate-300">📝</span>
          <h2 className="text-2xl font-bold text-slate-800">ב. בחן את עצמך - שאלות חזרה</h2>
        </div>
        
        {questions.review.map((q, idx) => (
          <QuestionItem 
            key={idx}
            title={`שאלה ${idx + 1}`} 
            data={q} 
            index={idx} 
            onSelect={(optIdx) => handleReviewSelect(idx, optIdx)} 
            selected={reviewAnswers[idx] === -1 ? null : reviewAnswers[idx]}
            readOnly={isSubmitted || readOnly}
            showFeedback={showFeedback}
          />
        ))}
      </div>

      {!readOnly && !isSubmitted && (
        <div className="flex justify-center pt-8 no-print">
          <button
            onClick={handleFinish}
            className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold py-4 px-12 rounded-2xl shadow-xl transition-all transform hover:scale-105 flex items-center gap-3 text-xl"
          >
            <span>🚀</span> הגש מבחן
          </button>
        </div>
      )}

      {(readOnly || isSubmitted) && (
        <div className="mt-8 p-6 bg-slate-50 border-t-2 border-slate-200 text-center">
             <h3 className="text-xl font-bold text-slate-700 mb-2">
                 {readOnly ? 'המבחן הוגש.' : 'המבחן הוגש בהצלחה!'}
             </h3>
             <div className="text-4xl font-black text-amber-600">{calculateScore()} / 100</div>
             <p className="text-sm text-slate-500 mt-2">תוכלו לראות למעלה את התשובות הנכונות (מסומנות בירוק).</p>
        </div>
      )}
    </div>
  );
};

export default InteractiveQuestions;
