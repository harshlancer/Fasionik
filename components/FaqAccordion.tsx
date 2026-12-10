'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export type FaqItem = { q: string; a: string };

export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const toggle = (idx: number) => {
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <div>
      {items.map((item, idx) => {
        const isOpen = openIndices.includes(idx);
        return (
          <div className="fk-faq-item" key={item.q}>
            <button
              type="button"
              className="fk-faq-btn"
              aria-expanded={isOpen}
              onClick={() => toggle(idx)}
            >
              <span>{item.q}</span>
              {isOpen ? <Minus size={16} /> : <Plus size={16} />}
            </button>
            {isOpen && <div className="fk-faq-ans">{item.a}</div>}
          </div>
        );
      })}
    </div>
  );
}
