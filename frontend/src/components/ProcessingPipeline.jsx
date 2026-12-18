import React from 'react';
import { CheckCircle2, Cpu, FileCheck2, Layers, Sparkles } from 'lucide-react';

const STAGES = [
  {
    key: 'received',
    title: 'Image received',
    desc: 'Format check & EXIF metadata removal',
    icon: FileCheck2,
  },
  {
    key: 'preprocessing',
    title: 'Image preprocessing',
    desc: 'OpenCV blur/light check & 224×224 CLAHE',
    icon: Layers,
  },
  {
    key: 'pattern_analysis',
    title: 'Pattern analysis',
    desc: 'MobileNetV2 inference & Grad-CAM',
    icon: Cpu,
  },
  {
    key: 'generating_observations',
    title: 'Generating observations',
    desc: 'Biology context & next-step guidance',
    icon: Sparkles,
  },
];

export default function ProcessingPipeline({ currentStage, completedStages, stageMessage }) {
  return (
    <div className="card animate-in" style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="pulse-dot" />
          <strong style={{ fontSize: '0.96rem' }}>Live Backend Processing Stream</strong>
        </div>
        {stageMessage && (
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{stageMessage}</span>
        )}
      </div>

      <div className="pipeline-track">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isDone = completedStages.includes(stage.key);
          const isActive = currentStage === stage.key && !isDone;
          return (
            <div
              key={stage.key}
              className={`pipeline-step ${isDone ? 'done' : isActive ? 'active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  0{idx + 1}
                </span>
                {isDone ? (
                  <CheckCircle2 size={17} color="#2B6249" />
                ) : (
                  <Icon size={17} color={isActive ? '#527B69' : '#7C998B'} />
                )}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 3 }}>{stage.title}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                {stage.desc}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
