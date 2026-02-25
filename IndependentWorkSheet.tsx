import React, { useState } from "react";
import { StudySheetData } from "../types";
import MermaidRenderer from "./MermaidRenderer";

interface IndependentWorkSheetProps {
  data: StudySheetData;
}

const IndependentWorkSheet: React.FC<IndependentWorkSheetProps> = ({
  data,
}) => {
  const [activeAnswerIndex, setActiveAnswerIndex] = useState<number | null>(
    null,
  );

  if (!data.independentWork) return null;
  const { independentWork } = data;

  return (
    <div className="bg-white p-8 md:p-12 border border-stone-200 max-w-5xl mx-auto rounded-lg mb-20 relative print:shadow-none print:border-none print:mb-0">
      {/* Header */}
      <header className="text-center mb-10 border-b-2 border-slate-300 pb-6">
        <div className="flex justify-between items-center mb-4 no-print">
          <span className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-full text-xs">
            דף עבודה עצמית - גרסה לתלמיד
          </span>
          <span className="text-slate-400 text-xs">
            שם התלמיד: __________________
          </span>
        </div>
        <div className="hidden print:flex justify-between items-center mb-4">
          <span className="text-lg font-bold">
            דף עבודה עצמית: {data.title}
          </span>
          <span className="text-sm">שם התלמיד: __________________</span>
        </div>
        <h1 className="text-3xl font-bold gemara-font text-slate-900">
          {data.title}
        </h1>
        <p className="text-lg text-slate-500">
          {data.masechet} • {data.daf ? `דף ${data.daf}` : `פרק ${data.perek}`}
        </p>
      </header>

      {/* Optional Illustration */}
      {data.imageUrl && (
        <section className="mb-10 flex justify-center no-print">
          <div className="max-w-md w-full bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
            <img
              src={data.imageUrl}
              alt="Illustration"
              className="w-full h-auto rounded"
            />
          </div>
        </section>
      )}

      {data.visualElement?.type === "slogan" && data.visualElement.content && (
        <section className="mb-10 flex justify-center no-print">
          <div className="max-w-md w-full bg-gradient-to-r from-amber-500 to-orange-500 p-4 rounded-xl shadow-md text-center">
            <h3 className="text-2xl font-black text-white drop-shadow-sm">
              "{data.visualElement.content}"
            </h3>
          </div>
        </section>
      )}

      {data.visualElement?.type === "timeline" &&
        data.visualElement.content && (
          <section className="mb-10 no-print">
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
              <MermaidRenderer chart={data.visualElement.content} />
            </div>
          </section>
        )}

      {/* Task 1: Open Questions */}
      <section className="mb-10 break-inside-avoid">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-r-4 border-amber-500 pr-3">
          א. שאלות פתוחות
        </h2>
        <div className="space-y-6">
          {independentWork.openQuestions.map((q, i) => {
            const isObject = typeof q === "object" && q !== null;
            const questionText = isObject ? (q as any).question : q;
            const answerText = isObject ? (q as any).answer : null;
            const showAnswer = activeAnswerIndex === i;

            return (
              <div key={i} className="space-y-2 relative">
                <p
                  className={`font-medium text-slate-800 ${answerText ? "cursor-pointer hover:text-amber-600 transition-colors" : ""}`}
                  onClick={() =>
                    answerText && setActiveAnswerIndex(showAnswer ? null : i)
                  }
                  title={answerText ? "לחץ להצגת התשובה" : ""}
                >
                  {i + 1}. {questionText}
                </p>

                {showAnswer && answerText && (
                  <>
                    {/* Overlay to catch clicks outside */}
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setActiveAnswerIndex(null)}
                    ></div>
                    <div className="absolute top-full right-0 mt-2 w-full md:w-3/4 bg-amber-50 p-4 rounded-xl shadow-lg border border-amber-200 z-50 text-slate-800">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-amber-800 text-sm">
                          תשובה:
                        </span>
                        <button
                          onClick={() => setActiveAnswerIndex(null)}
                          className="text-slate-400 hover:text-slate-600 text-sm"
                        >
                          ✕
                        </button>
                      </div>
                      <p className="text-sm leading-relaxed">{answerText}</p>
                    </div>
                  </>
                )}

                <div className="border-b border-dotted border-slate-400 h-8"></div>
                <div className="border-b border-dotted border-slate-400 h-8"></div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Task 2: Matching Task */}
      <section className="mb-10 break-inside-avoid">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-r-4 border-blue-500 pr-3">
          ב. מתיחת קו
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          מתחו קו בין המילים או המושגים בעמודה הימנית להסבר המתאים בעמודה
          השמאלית:
        </p>
        <div className="grid grid-cols-2 gap-20 px-10 relative">
          <div className="space-y-4">
            {independentWork.matchingTask.sideA.map((item, i) => (
              <div
                key={i}
                className="border-2 border-slate-100 p-2 rounded-lg flex items-center justify-between"
              >
                <span className="font-bold">{item}</span>
                <span className="w-3 h-3 rounded-full bg-slate-300"></span>
              </div>
            ))}
          </div>
          <div className="space-y-4">
            {independentWork.matchingTask.sideB.map((item, i) => (
              <div
                key={i}
                className="border-2 border-slate-100 p-2 rounded-lg flex items-center justify-start gap-3"
              >
                <span className="w-3 h-3 rounded-full bg-slate-300"></span>
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Task 3: Cloze (Completion) */}
      <section className="mb-10 break-inside-avoid">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-r-4 border-green-500 pr-3">
          ג. השלמת קטע סיכום
        </h2>
        <div className="bg-green-50/50 p-4 rounded-lg border border-green-100 mb-4">
          <p className="text-xs font-bold text-green-800 mb-2">בנק מילים:</p>
          <div className="flex flex-wrap gap-2">
            {independentWork.clozeTask.wordBank.map((word, i) => (
              <span
                key={i}
                className="bg-white border border-green-200 px-3 py-1 rounded text-sm"
              >
                {word}
              </span>
            ))}
          </div>
        </div>
        <div className="text-lg leading-loose text-slate-800 bg-stone-50 p-6 rounded-lg border border-slate-200 whitespace-pre-wrap">
          {independentWork.clozeTask.text}
        </div>
      </section>

      {/* Task 4: Table Completion */}
      <section className="mb-10 break-inside-avoid">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-r-4 border-purple-500 pr-3">
          ד. השלמת טבלה
        </h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-100">
                {independentWork.tableTask.headers.map((h, i) => (
                  <th
                    key={i}
                    className="p-3 border-l last:border-l-0 border-slate-200"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {independentWork.tableTask.rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-200">
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      className="p-3 border-l last:border-l-0 border-slate-200"
                    >
                      {cell.includes("____") ? (
                        <span className="text-transparent">__________</span>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="mt-12 pt-6 border-t border-slate-200 text-center text-slate-400 text-xs">
        המחולל הפדגוגי לגמרא • דף עבודה עצמית לתלמיד
      </footer>
    </div>
  );
};

export default IndependentWorkSheet;
