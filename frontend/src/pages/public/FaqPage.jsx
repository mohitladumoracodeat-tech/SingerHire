import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { EmptyState, PageHeader, SearchInput } from '../../components/common';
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
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <PageHeader
        title="Frequently Asked Questions"
        description="Find quick answers about booking singers, artist profiles, and accounts."
      />

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search questions..."
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                group === g
                  ? 'bg-primary text-white'
                  : 'border border-border bg-surface text-text-muted hover:text-text-main'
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
                className="rounded-2xl border border-border bg-surface overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {item.group}
                    </span>
                    <p className="text-sm font-semibold text-text-main mt-0.5">
                      {item.question}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-text-muted shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-text-muted border-t border-border pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
