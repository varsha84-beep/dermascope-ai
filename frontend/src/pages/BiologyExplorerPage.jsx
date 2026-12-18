import React from 'react';
import { Layers, Microscope } from 'lucide-react';
import BiologyDiagram from '../components/BiologyDiagram';
import { getBiologyTopicById, SKIN_BIOLOGY_TOPICS } from '../data/skinBiologyData';

export default function BiologyExplorerPage({ selectedTopicId, onSelectTopic }) {
  const activeTopic = getBiologyTopicById(selectedTopicId || 'epidermis');

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div>
        <span className="badge badge-sage" style={{ marginBottom: 10 }}>
          <Microscope size={13} /> Cutaneous Anatomy &amp; Cellular Science
        </span>
        <h1 style={{ fontSize: '2.1rem', marginBottom: 8 }}>Skin Biology Explorer</h1>
        <p style={{ maxWidth: 720, margin: 0 }}>
          Inspect the layered architecture of human skin and learn how cellular structures, pigment
          biochemistry, lipid barriers, and immune signaling shape visible surface characteristics.
        </p>
      </div>

      {/* Interactive Anatomical Cross-Section */}
      <BiologyDiagram selectedTopicId={activeTopic.id} onSelectTopic={onSelectTopic} />

      {/* Topic Directory + Detailed Scientific Monograph */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 0.36fr) minmax(0, 1fr)',
          gap: 22,
          alignItems: 'start',
        }}
        className="biology-split"
      >
        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', padding: '6px 10px 10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Biological Topics
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {SKIN_BIOLOGY_TOPICS.map((topic) => {
              const selected = topic.id === activeTopic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onSelectTopic(topic.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    background: selected ? 'var(--primary-green)' : 'transparent',
                    color: selected ? '#FFFFFF' : 'var(--text-dark)',
                    fontWeight: selected ? 600 : 500,
                    fontSize: '0.9rem',
                    transition: 'background 0.2s ease',
                  }}
                >
                  <div>{topic.name}</div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      opacity: selected ? 0.86 : 0.65,
                    }}
                  >
                    {topic.layerTag}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Topic Details */}
        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
              <span className="badge badge-sage">
                <Layers size={13} /> {activeTopic.layerTag}
              </span>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {activeTopic.depthRange}
              </span>
            </div>
            <h2 style={{ fontSize: '1.85rem', marginBottom: 0 }}>{activeTopic.name}</h2>
          </div>

          <div className="grid-2" style={{ gap: 16 }}>
            <div className="soft-panel">
              <strong style={{ fontSize: '0.86rem', color: 'var(--primary-green)', display: 'block', marginBottom: 6 }}>
                1. Definition
              </strong>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>{activeTopic.definition}</p>
            </div>

            <div className="soft-panel">
              <strong style={{ fontSize: '0.86rem', color: 'var(--primary-green)', display: 'block', marginBottom: 6 }}>
                2. Biological Function
              </strong>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>{activeTopic.biologicalFunction}</p>
            </div>
          </div>

          <div>
            <strong style={{ fontSize: '0.94rem', display: 'block', marginBottom: 6 }}>
              3. How It Works
            </strong>
            <p style={{ fontSize: '0.93rem', margin: 0 }}>{activeTopic.howItWorks}</p>
          </div>

          <div>
            <strong style={{ fontSize: '0.94rem', display: 'block', marginBottom: 8 }}>
              4. Related Visible Skin Characteristics
            </strong>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.91rem', color: 'var(--text-body)' }}>
              {activeTopic.relatedCharacteristics.map((charItem, idx) => (
                <li key={idx}>{charItem}</li>
              ))}
            </ul>
          </div>

          <div
            style={{
              background: '#F4F7F4',
              borderLeft: '4px solid var(--primary-green)',
              borderRadius: '0 12px 12px 0',
              padding: '14px 18px',
            }}
          >
            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 5 }}>
              5. Scientific Explanation
            </strong>
            <p style={{ fontSize: '0.9rem', margin: 0 }}>{activeTopic.scientificExplanation}</p>
          </div>
        </article>
      </div>
    </div>
  );
}
