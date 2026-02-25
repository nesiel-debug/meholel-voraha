
import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

interface MermaidRendererProps {
  chart: string;
}

let mermaidInitialized = false;

const MermaidRenderer: React.FC<MermaidRendererProps> = ({ chart }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (!mermaidInitialized) {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'neutral',
        fontFamily: 'Assistant',
        securityLevel: 'loose',
        flowchart: {
            htmlLabels: true,
            useMaxWidth: true,
        }
      });
      mermaidInitialized = true;
    }

    const renderChart = async () => {
      if (ref.current && chart) {
        try {
          setError(false);
          
          let cleanChart = chart
            .replace(/```mermaid/g, '')
            .replace(/```/g, '')
            .replace(/[\u200B-\u200F\u202A-\u202E]/g, '') // Remove invisible bidi characters
            .trim();

          // Detect diagram type
          const firstLine = cleanChart.split('\n')[0].trim();
          const isTimeline = firstLine.startsWith('timeline');
          const isGraph = firstLine.startsWith('graph') || firstLine.startsWith('flowchart');
          const isOtherDiagram = firstLine.startsWith('sequenceDiagram') || 
                                 firstLine.startsWith('classDiagram') || 
                                 firstLine.startsWith('stateDiagram') || 
                                 firstLine.startsWith('erDiagram') || 
                                 firstLine.startsWith('gantt') || 
                                 firstLine.startsWith('pie') ||
                                 firstLine.startsWith('journey') ||
                                 firstLine.startsWith('gitGraph');

          if (isGraph || (!isTimeline && !isOtherDiagram)) {
              // It is likely a graph/flowchart, or we default to it
              
              // If it doesn't start with graph/flowchart, prepend graph TD
              if (!isGraph) {
                  cleanChart = 'graph TD\n' + cleanChart;
              }

              // Robust sanitization for LLM output (Flowchart specific):
              // 1. Temporarily protect structural syntax [" and "] using placeholders
              const P_START = '§§START§§';
              const P_END = '§§END§§';
              
              cleanChart = cleanChart
                .replace(/\["/g, P_START)
                .replace(/"\]/g, P_END);

              // 2. Escape/Replace any double quotes remaining INSIDE the labels (which break Mermaid)
              cleanChart = cleanChart.replace(/"/g, "'");

              // 3. Restore the structural syntax
              cleanChart = cleanChart
                .replace(new RegExp(P_START, 'g'), '["')
                .replace(new RegExp(P_END, 'g'), '"]');

              // 4. Fix missing newlines between nodes (e.g., ..."]A["...)
              cleanChart = cleanChart.replace(/"]\s*([A-Z][a-zA-Z0-9]*)/g, '"]\n$1');
          }
          
          // For timeline, we might need to ensure title is on a new line if it's not
          if (isTimeline) {
             // Basic cleanup for timeline if needed
             // Ensure 'title' is on its own line if it follows 'timeline' immediately without newline
             cleanChart = cleanChart.replace(/timeline\s+title/, 'timeline\n    title');
          }

          const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
          const { svg } = await mermaid.render(id, cleanChart);
          setSvg(svg);
        } catch (err) {
          console.error('Mermaid render error:', err);
          setError(true);
        }
      }
    };

    renderChart();
  }, [chart]);

  if (error) {
    return (
      <div className="my-6 bg-amber-50 p-4 rounded-lg border border-amber-200 shadow-sm text-right">
        <p className="text-amber-800 font-bold mb-2">לא ניתן היה לרנדר את התרשים הויזואלי, להלן המהלך הלוגי:</p>
        <pre className="whitespace-pre-wrap text-sm text-slate-600 bg-white p-2 rounded border border-amber-100 font-mono" dir="ltr">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div className="flex justify-center my-6 bg-white p-4 rounded-lg border border-slate-200 shadow-sm overflow-x-auto print:overflow-visible print:block print:shadow-none">
      <div 
        ref={ref}
        className="mermaid-container print:w-full print:flex print:justify-center"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
};

export default MermaidRenderer;
