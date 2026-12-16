import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Button, EmptyState, SearchInput } from '../../components/common';
import { FAQS } from '../../data/publicContent';

const GROUPS = ['All', 'User', 'Singer', 'Hiring', 'Account'];

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');
  const [openId, setOpenId] = useState(FAQS[0]?.id || null);

  const filtered = FAQS.filter((item) => {
    if (group !== 'All' && item.group !== group) return false;
    const q = query.trim().toLowerCase();
    if (
      q &&
      !item.question.toLowerCase().includes(q) &&
      !item.answer.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-primary-container text-primary text-xs font-semibold">
          Help Center
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-main">
          Frequently Asked Questions
        </h1>
        <p className="text-base text-text-muted max-w-xl mx-auto">
          Find quick answers about booking singers, artist verification, pricing,
          and account management.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search questions..."
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                group === g
                  ? 'bg-primary text-white shadow-xs'
                  : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching questions"
          description="Try another search term or switch category."
          actionLabel="Reset"
          onAction={() => {
            setQuery('');
            setGroup('All');
          }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-[18px] border border-border bg-surface shadow-xs overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {item.group}
                    </span>
                    <p className="text-base font-semibold text-text-main mt-0.5">
                      {item.question}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-text-muted shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-3 text-sm text-text-muted leading-relaxed border-t border-border">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Still Have Questions CTA */}
      <div className="rounded-[20px] border border-border bg-surface p-7 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text-main">Still have questions?</h2>
          <p className="text-sm text-text-muted mt-0.5">
            Our team is happy to help with custom event requests or singer onboarding.
          </p>
        </div>
        <Link to="/contact" className="shrink-0">
          <Button variant="primary">Contact Support</Button>
        </Link>
      </div>
    </div>
  );
}
