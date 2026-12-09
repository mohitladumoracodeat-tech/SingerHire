import { Card, PageHeader } from '../../components/common';

export default function PlaceholderPage({
  title = 'Page',
  description = 'This module will be implemented in upcoming phases.',
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader title={title} description={description} />
      <Card title={title} subtitle="Layout verification placeholder">
        <p className="text-sm text-text-muted">
          The layout, navigation, header, and responsive structure for{' '}
          <span className="font-medium text-text-main">{title}</span> are
          active and ready for module implementation.
        </p>
      </Card>
    </div>
  );
}
