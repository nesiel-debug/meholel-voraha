
import React, { useState } from 'react';
import { StudySheetData, MCQ } from '../types';

interface GoogleFormExporterProps {
  data?: StudySheetData | StudySheetData[]; // Existing support
  customQuiz?: { title: string, questions: MCQ[] }; // New support for AI generated quiz
  onClose: () => void;
}

const GoogleFormExporter: React.FC<GoogleFormExporterProps> = ({ data, customQuiz, onClose }) => {
  const [copied, setCopied] = useState(false);
  const s = (val: any) => JSON.stringify(val);

  const generateScript = () => {
    let mainTitle = '';
    let description = '';
    let scriptContent = '';

    if (customQuiz) {
        // --- CUSTOM QUIZ LOGIC ---
        mainTitle = customQuiz.title;
        description = "מבחן מסכם שנוצר על ידי המחולל הפדגוגי.";
        
        scriptContent = `
        var questions = ${s(customQuiz.questions)};
        
        // יצירת שאלות רציפות
        for (var i = 0; i < questions.length; i++) {
             addQuestion(questions[i], 'שאלה ' + (i + 1));
        }
        `;
    } else {
        // --- EXISTING SHEET LOGIC ---
        const sheets = Array.isArray(data) ? data : [data!];
        const isMulti = sheets.length > 1;
        mainTitle = isMulti ? `מבחן מסכם: ${sheets[0].masechet} פרק ${sheets[0].perek}` : sheets[0].title;
        description = isMulti 
            ? `מבחן מסכם הכולל ${sheets.length} יחידות לימוד.` 
            : `מבחן אמריקאי לסיכום הסוגיה: ${sheets[0].perek}`;
        
        scriptContent = `
        var sheetsData = ${s(sheets)};
        // לולאה על כל דפי העבודה
        for (var k = 0; k < sheetsData.length; k++) {
            var sheet = sheetsData[k];
            var sectionTitle = (k + 1) + '. ' + sheet.title;
            var pageBreak = form.addPageBreakItem().setTitle(sectionTitle);
            
            var sourceSection = form.addSectionHeaderItem();
            sourceSection.setTitle('📖 מקור: ' + sheet.title);
            sourceSection.setHelpText(sheet.sourceText);

            if (sheet.questions && sheet.questions.review && Array.isArray(sheet.questions.review)) {
               for (var i = 0; i < sheet.questions.review.length; i++) {
                 addQuestion(sheet.questions.review[i], 'שאלה ' + (i + 1));
               }
            }
        }
        `;
    }

    let script = `function createGemaraForm() {
  try {
    var form = FormApp.create(${s(mainTitle)});
    form.setTitle(${s(mainTitle)});
    form.setDescription(${s(description)});
    form.setIsQuiz(true); 
    form.setCollectEmail(true); 
    form.setAllowResponseEdits(false);
    form.setLimitOneResponsePerUser(true);

    form.addTextItem().setTitle('שם מלא של התלמיד').setRequired(true);
    
    // פונקציית עזר להוספת שאלה
    function addQuestion(data, titlePrefix) {
      if (!data) return;
      
      if (typeof data === 'object' && data.options && Array.isArray(data.options)) {
        var item = form.addMultipleChoiceItem();
        item.setTitle(titlePrefix + ': ' + data.question)
            .setRequired(true)
            .setPoints(Math.floor(100 / ${customQuiz ? customQuiz.questions.length : 5})); // חישוב ניקוד דינמי
        
        var choices = [];
        for (var i = 0; i < data.options.length; i++) {
          choices.push(item.createChoice(data.options[i], i === data.correctAnswerIndex));
        }
        item.setChoices(choices);
      } 
    }

    ${scriptContent}

    var pubUrl = form.getPublishedUrl();
    Logger.log('--- המבחן נוצר בהצלחה! ---');
    Logger.log('כתובת להפצה לתלמידים: ' + pubUrl);
    
  } catch (e) {
    Logger.log('Error: ' + e.toString());
  }
}`;
    return script;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generateScript());
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-purple-700 p-6 text-white flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">
                ייצוא ל-Google Forms
            </h2>
            <p className="opacity-80 text-sm">יצירת סקריפט אוטומטי לבניית המבחן</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl">✕</button>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-6 text-right" dir="rtl">
          <div className="space-y-3">
            <h3 className="font-bold text-slate-800">הוראות יצירה:</h3>
            <ol className="list-decimal list-inside space-y-2 text-slate-600 text-sm">
              <li>העתיקו את הקוד למטה.</li>
              <li>פתחו את <a href="https://script.google.com/" target="_blank" className="text-purple-700 underline font-bold">Google Apps Script</a>.</li>
              <li>הדביקו ב-<b>"New Project"</b> ולחצו על <b>Run</b>.</li>
              <li>אשרו הרשאות (בפעם הראשונה) וקבלו את הקישור ב-Log.</li>
            </ol>
          </div>

          <pre className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left text-[10px] font-mono text-slate-500 max-h-40 overflow-y-auto ltr">
            {generateScript()}
          </pre>

          <button 
            onClick={copyToClipboard}
            className={`w-full py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 ${copied ? 'bg-green-500 text-white' : 'bg-purple-700 hover:bg-purple-800 text-white shadow-lg'}`}
          >
            {copied ? '✅ הועתק!' : '📋 העתק סקריפט'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GoogleFormExporter;
